import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import { enviarDiagnosticoPorCorreo } from "@/lib/email";
import { calcularEstimacionFinanciera } from "@/lib/finanzas";
import {
  esPropiedadDisponible,
  formatearPrecioMXN,
  getInventario,
  obtenerPresupuestoMinimoRecomendado,
} from "@/lib/inventario";
import {
  evaluarEstacionamientos,
  evaluarRecamaras,
  seleccionarCandidatasParaIA,
} from "@/lib/matching";
import type {
  AnalisisNecesidadesIA,
  DiagnosticoResponse,
  EstimacionFinanciera,
  PropiedadMatch,
  PropiedadRecomendada,
  RecomendacionIA,
  RespuestasDNC,
} from "@/lib/types";

export const runtime = "nodejs";

interface GeminiDiagnosticoPayload {
  resumen_perfil: string;
  analisis_necesidades: AnalisisNecesidadesIA;
  id_mejor_opcion: string;
  razon_mejor_opcion: string;
  recomendaciones: RecomendacionIA[];
}

function construirFallbackPersonalizado(
  respuestas: RespuestasDNC,
  candidatas: PropiedadMatch[],
  finanzas: EstimacionFinanciera
): GeminiDiagnosticoPayload {
  const top3 = candidatas.slice(0, 3);
  const mejor = top3[0];

  const enfoqueModalidad =
    respuestas.modalidad === "Preventa"
      ? "capturar precio preferencial de preventa y construir plusvalía con enganche escalonado"
      : respuestas.modalidad === "Entrega Inmediata"
        ? "resolver tu meta desde hoy con entrega inmediata para habitar o generar flujo sin esperas"
        : "equilibrar oportunidad patrimonial inmediata con el mejor potencial de crecimiento en tu rango";

  const pctGastosTxt = `${(finanzas.porcentajeGastos * 100).toFixed(1).replace(".0", "")}%`;
  const resumen_perfil = `${respuestas.nombre}, analizamos tu presupuesto total de ${formatearPrecioMXN(finanzas.presupuestoTotal)} (contemplando ~${pctGastosTxt} de gastos reales de cierre en Guadalajara ≈ ${formatearPrecioMXN(finanzas.gastosEstimados)}, con ${formatearPrecioMXN(finanzas.valorMaximoInmueble)} netos para el departamento) orientado a "${respuestas.objetivo.toLowerCase()}" y protegiendo "${respuestas.noNegociable.toLowerCase()}". Tu ruta óptima es ${enfoqueModalidad}.`;

  const analisis_necesidades: AnalisisNecesidadesIA = {
    que_necesitas_priorizar:
      respuestas.objetivo.includes("rentas")
        ? "Prioriza ubicaciones con alta absorción de renta, amenidades valoradas por inquilinos y tipologías líquidas de 1 o 2 recámaras que protejan tu flujo mensual."
        : respuestas.objetivo.includes("plusvalía")
          ? "Prioriza desarrollos en preventa en zonas de alto atractivo como Ciudad Granja, Americana o Zona Country para maximizar plusvalía antes de escriturar."
          : respuestas.objetivo.includes("Dejar de rentar")
            ? "Prioriza que la mensualidad o el enganche se mantengan sanos dentro de tus ingresos reales, eligiendo una zona bien conectada que sustituya tu renta actual."
            : "Prioriza desarrolladores consolidados, plusvalía sostenida y amenidades que protejan el valor de reventa de tu patrimonio a largo plazo.",
    estrategia_financiera: finanzas.requiereCredito
      ? `Con ${respuestas.formaPago.toLowerCase()} para un presupuesto de ${formatearPrecioMXN(finanzas.presupuestoTotal)}, solventar un crédito por ese monto requiere un ingreso mensual neto estimado de ${formatearPrecioMXN(finanzas.ingresoMensualCreditoTotal)}/mes (o ~${formatearPrecioMXN(finanzas.ingresoMensualConEnganche)}/mes dando 15% de enganche), sin contar tu carga crediticia actual.`
      : `Comprar con recurso propio (${formatearPrecioMXN(finanzas.presupuestoTotal)}, reservando ${formatearPrecioMXN(finanzas.gastosEstimados)} para escrituración) te posiciona para negociar descuentos directos y elegir las mejores ubicaciones disponibles.`,
    siguiente_paso_recomendado: `Compara primero nuestra Mejor Opción recomendada (${mejor?.propiedad.nombre ?? "tu opción principal"}) frente a las alternativas compatibles, valida tu capacidad real considerando tus créditos vigentes y agenda cita para revisar disponibilidad actualizada.`,
  };

  const razon_mejor_opcion = mejor
    ? `${mejor.propiedad.nombre} en ${mejor.propiedad.zona} (${formatearPrecioMXN(mejor.propiedad.precio_desde)}) logra el balance más sólido entre tu presupuesto neto de ${formatearPrecioMXN(finanzas.valorMaximoInmueble)}, tu meta de "${respuestas.objetivo.toLowerCase()}" y tu no negociable ("${respuestas.noNegociable.toLowerCase()}").`
    : "Opción con mayor afinidad global a tus respuestas financieras y patrimoniales.";

  const recomendaciones: RecomendacionIA[] = top3.map((match, idx) => {
    const p = match.propiedad;
    const precioTxt = formatearPrecioMXN(p.precio_desde);
    const esPreventa = p.modalidad === "Preventa";
    const esInmediata = p.modalidad === "Entrega Inmediata";

    const por_que_encaja =
      idx === 0
        ? `${p.nombre} en ${p.zona} (${precioTxt}) es nuestra recomendación principal porque responde de forma directa a tu meta de "${respuestas.objetivo.toLowerCase()}" y se ajusta con holgura financiera a tu presupuesto contemplando gastos de escrituración.`
        : `${p.nombre} en ${p.zona} (${precioTxt}) es una alternativa compatible que también se adapta a tu perfil (${match.matchBadges.join(", ").replace(/✓\s*/g, "") || "inventario verificado"}) para que compares valor y ubicación frente a la opción principal.`;

    const beneficios_clave: string[] = [];

    if (esPreventa) {
      beneficios_clave.push(
        p.fecha_entrega !== "POR_CONFIRMAR"
          ? `Preventa con entrega proyectada (${p.fecha_entrega}): permite diferir enganche y capturar plusvalía antes de escriturar.`
          : "Esquema de preventa diseñado para aprovechar precio inicial y diferir enganche durante obra."
      );
    } else if (esInmediata) {
      beneficios_clave.push(
        "Entrega inmediata: recorres el espacio físico real, escrituras sin esperas y puedes habitar o rentar de inmediato."
      );
    } else {
      beneficios_clave.push(
        `Ubicación estratégica en ${p.zona} con ticket de entrada desde ${precioTxt}.`
      );
    }

    if (p.amenidades !== "POR_CONFIRMAR") {
      const topAmenidades = p.amenidades
        .split(",")
        .slice(0, 3)
        .map((a) => a.trim())
        .join(", ");
      beneficios_clave.push(
        `Amenidades que elevan calidad de vida y demanda: ${topAmenidades}.`
      );
    } else {
      beneficios_clave.push(
        `Excelente relación ubicación-precio en ${p.zona} dentro de tu capacidad financiera.`
      );
    }

    if (
      p.ventajas_comerciales !== "POR_CONFIRMAR" &&
      !p.ventajas_comerciales.startsWith("Catálogo CRM")
    ) {
      const primeraVentaja = p.ventajas_comerciales.split(";")[0]?.trim();
      beneficios_clave.push(
        primeraVentaja ||
          "Acompañamiento financiero y comercial de Brickhouse para validar disponibilidad y corrida."
      );
    } else {
      beneficios_clave.push(
        `Alineado a tu horizonte (${respuestas.urgencia.toLowerCase()}) y asesoría para ${respuestas.formaPago.toLowerCase()}.`
      );
    }

    return {
      id_propiedad: p.id,
      por_que_encaja,
      beneficios_clave: beneficios_clave.slice(0, 3),
    };
  });

  return {
    resumen_perfil,
    analisis_necesidades,
    id_mejor_opcion: mejor?.propiedad.id ?? "",
    razon_mejor_opcion,
    recomendaciones,
  };
}

async function generarDiagnosticoExpertoConGemini(
  respuestas: RespuestasDNC,
  candidatas: PropiedadMatch[],
  finanzas: EstimacionFinanciera
): Promise<GeminiDiagnosticoPayload | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });

  const propiedadesContexto = candidatas.map((m) => ({
    id_propiedad: m.propiedad.id,
    nombre: m.propiedad.nombre,
    zona: m.propiedad.zona,
    modalidad: m.propiedad.modalidad,
    fecha_entrega: m.propiedad.fecha_entrega,
    precio_desde_mxn: m.propiedad.precio_desde,
    recamaras: m.propiedad.recamaras,
    cumple_recamaras_solicitadas: evaluarRecamaras(
      m.propiedad.recamaras,
      respuestas.recamaras
    ).state,
    estacionamientos: m.propiedad.estacionamientos,
    cumple_estacionamientos_solicitados: evaluarEstacionamientos(
      m.propiedad.estacionamientos,
      respuestas.estacionamientos
    ).state,
    amenidades: m.propiedad.amenidades,
    ventajas_comerciales: m.propiedad.ventajas_comerciales,
    tiene_brochure: m.propiedad.tiene_brochure,
    prioridad_comercial: m.propiedad.prioridad_comercial,
    puntaje_match: m.matchScore,
    coincidencias_detectadas: m.matchBadges,
  }));

  const pctGastosTxt = `${(finanzas.porcentajeGastos * 100).toFixed(1).replace(".0", "")}%`;

  const prompt = `Eres un Director Experto en Finanzas Inmobiliarias y Asesoría Patrimonial de Brickhouse en Guadalajara, México.
TU MISIÓN: Leer EXHAUSTIVAMENTE todo el diagnóstico completo del cliente (sus objetivos, no negociable, reto, presupuesto real, análisis financiero de ingreso mensual, zona, modalidad, recámaras y estacionamientos) y, con base en ese análisis real, seleccionar las **3 mejores propiedades** de la lista verificada, designando **EXACTAMENTE UNA como LA MEJOR OPCIÓN (la más recomendable)** y explicando claramente por qué supera a las otras 2 alternativas compatibles.

DIAGNÓSTICO COMPLETO DEL CLIENTE (DNC):
- Nombre completo: ${respuestas.nombre}
- Meta / problema a resolver: ${respuestas.objetivo}
- Factor NO NEGOCIABLE (Triángulo de Decisión): ${respuestas.noNegociable}
- Mayor reto o freno hoy: ${respuestas.retoPrincipal}
- Modalidad preferida: ${respuestas.modalidad}
- Urgencia / horizonte: ${respuestas.urgencia}
- Zonas de interés: ${respuestas.zonas.length > 0 ? respuestas.zonas.join(", ") : "Abierto a recomendaciones"}
- Presupuesto total capturado: ${formatearPrecioMXN(finanzas.presupuestoTotal)}
- Gastos totales de cierre estimados en Guadalajara/ZMG (~${pctGastosTxt} sobre valor del departamento: ITP Jalisco, notaría + IVA, RPPC, certificados, avalúo${finanzas.requiereCredito ? ", apertura/hipoteca" : ""} y entrega): ${formatearPrecioMXN(finanzas.gastosEstimados)}
- Valor neto objetivo para departamento: ${formatearPrecioMXN(finanzas.valorMaximoInmueble)}
- Forma de pago: ${respuestas.formaPago}
- Recámaras buscadas: ${respuestas.recamaras}
- Estacionamientos buscados: ${respuestas.estacionamientos}

ESTIMACIÓN FINANCIERA CALCULADA:
${
  finanzas.requiereCredito
    ? `- Crédito por el monto capturado (${formatearPrecioMXN(finanzas.montoCreditoTotal)}): mensualidad aprox. ${formatearPrecioMXN(finanzas.mensualidadCreditoTotal)}/mes → ingreso mensual neto estimado: ${formatearPrecioMXN(finanzas.ingresoMensualCreditoTotal)}/mes.
- Escenario con 15% de enganche (crédito de ${formatearPrecioMXN(finanzas.montoCreditoConEnganche)}): mensualidad aprox. ${formatearPrecioMXN(finanzas.mensualidadConEnganche)}/mes → ingreso mensual neto estimado: ${formatearPrecioMXN(finanzas.ingresoMensualConEnganche)}/mes.
- NOTA OBLIGATORIA: Este cálculo es SIN contar su carga crediticia actual (tarjetas, auto, préstamos vigentes).`
    : `- Compra con recurso propio (contado): alta capacidad de negociación contemplando ~${pctGastosTxt} (${formatearPrecioMXN(finanzas.gastosEstimados)}) de gastos reales de cierre en Guadalajara.`
}

PROPIEDADES REALES CANDIDATAS VERIFICADAS (ELIGE EXACTAMENTE 3 DE ESTA LISTA; PRIORIZA LAS DE prioridad_comercial "alta" Y RESPETA SIEMPRE recámaras y estacionamientos solicitados):
${JSON.stringify(propiedadesContexto, null, 2)}

REGLAS ESTRICTAS:
1. JAMÁS inventes propiedades, precios, fechas de entrega, recámaras, estacionamientos, amenidades ni rendimientos garantizados. USA SOLO LOS IDs DE LA LISTA ANTERIOR.
2. IMPORTANTE: Brickhouse NO cuenta con financiamiento directo propio. Habla únicamente de recurso propio, crédito hipotecario/Infonavit o esquema mixto (recurso propio y crédito).
3. CRITERIO DE ESPACIO OBLIGATORIO: Toma en cuenta estrictamente las recámaras (${respuestas.recamaras}) y estacionamientos (${respuestas.estacionamientos}) solicitados. Evita elegir opciones con "conflict" si existen opciones con "match" o "unknown"; la Mejor Opción debe cumplir con recámaras y estacionamientos siempre que haya candidatas compatibles.
4. "resumen_perfil": Diagnóstico financiero-patrimonial experto (3 líneas) leyendo todas las respuestas de ${respuestas.nombre} y validando la viabilidad real de su presupuesto (contemplando ~${pctGastosTxt} de gastos reales de cierre en Guadalajara/ZMG).
4. "analisis_necesidades":
   - "que_necesitas_priorizar": Qué criterios clave debe proteger para lograr "${respuestas.objetivo}" y cuidar "${respuestas.noNegociable}".
   - "estrategia_financiera": Consejos financieros concretos para su forma de pago (${respuestas.formaPago}) y presupuesto; si involucra crédito, menciona la referencia de ingreso mensual estimado y recuerda explícitamente que es SIN contar su carga crediticia actual.
   - "siguiente_paso_recomendado": Acción concreta inmediata para destrabar "${respuestas.retoPrincipal}".
5. "id_mejor_opcion": El id_propiedad exacto (de las 3 que elijas) que sea la OPCIÓN MÁS RECOMENDABLE para este cliente según TODOS sus criterios.
6. "razon_mejor_opcion": Explicación contundente (2-3 líneas) de por qué esa propiedad es la ganadora #1 sobre las otras dos.
7. "recomendaciones": Exactamente 3 objetos (incluyendo el id_mejor_opcion y 2 alternativas compatibles). Para la ganadora explica por qué encaja a la perfección; para las otras 2 explica honestamente por qué también se adaptan bien como alternativas complementarias. Cada una con 3 "beneficios_clave" concretos (máx. 18 palabras cada uno).`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        temperature: 0.4,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resumen_perfil: { type: Type.STRING },
            analisis_necesidades: {
              type: Type.OBJECT,
              properties: {
                que_necesitas_priorizar: { type: Type.STRING },
                estrategia_financiera: { type: Type.STRING },
                siguiente_paso_recomendado: { type: Type.STRING },
              },
              required: [
                "que_necesitas_priorizar",
                "estrategia_financiera",
                "siguiente_paso_recomendado",
              ],
            },
            id_mejor_opcion: { type: Type.STRING },
            razon_mejor_opcion: { type: Type.STRING },
            recomendaciones: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id_propiedad: { type: Type.STRING },
                  por_que_encaja: { type: Type.STRING },
                  beneficios_clave: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: [
                  "id_propiedad",
                  "por_que_encaja",
                  "beneficios_clave",
                ],
              },
            },
          },
          required: [
            "resumen_perfil",
            "analisis_necesidades",
            "id_mejor_opcion",
            "razon_mejor_opcion",
            "recomendaciones",
          ],
        },
      },
    });

    const text = response.text?.trim();
    if (!text) return null;

    const parsed = JSON.parse(text) as GeminiDiagnosticoPayload;
    if (
      !parsed ||
      typeof parsed.resumen_perfil !== "string" ||
      !parsed.analisis_necesidades ||
      !Array.isArray(parsed.recomendaciones) ||
      parsed.recomendaciones.length === 0
    ) {
      return null;
    }

    return parsed;
  } catch (err) {
    console.error("[Brickhouse /api/diagnostico] Gemini fallback triggered:", err);
    return null;
  }
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sortByPriceAsc(items: PropiedadRecomendada[]): PropiedadRecomendada[] {
  return [...items].sort((a, b) => {
    const pA =
      typeof a.propiedad.precio_desde === "number"
        ? a.propiedad.precio_desde
        : Infinity;
    const pB =
      typeof b.propiedad.precio_desde === "number"
        ? b.propiedad.precio_desde
        : Infinity;
    return pA - pB;
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RespuestasDNC>;

    const cleanNombre = String(body?.nombre ?? "").trim().replace(/\s+/g, " ");
    const cleanCorreo = String(body?.correo ?? "").trim().toLowerCase();
    const presupuestoTotal = Number(body?.presupuestoTotal);

    if (!body || !body.objetivo || !body.modalidad) {
      return NextResponse.json(
        { error: "Faltan respuestas obligatorias para generar el diagnóstico." },
        { status: 400 }
      );
    }

    const { propiedades, fuente } = await getInventario();
    const presupuestoMinimo = obtenerPresupuestoMinimoRecomendado(propiedades);

    if (
      !Number.isFinite(presupuestoTotal) ||
      presupuestoTotal < presupuestoMinimo
    ) {
      return NextResponse.json(
        {
          error: `El presupuesto mínimo recomendado es de ${formatearPrecioMXN(presupuestoMinimo)} (incluye aprox. 7% de gastos reales de cierre en Guadalajara sobre el departamento base).`,
        },
        { status: 400 }
      );
    }

    if (
      cleanNombre.split(" ").filter(Boolean).length < 2 ||
      cleanNombre.length < 5
    ) {
      return NextResponse.json(
        { error: "Por favor ingresa tu nombre completo (nombre y apellido)." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(cleanCorreo)) {
      return NextResponse.json(
        {
          error:
            "Por favor ingresa un correo electrónico válido para enviarte tu diagnóstico.",
        },
        { status: 400 }
      );
    }

    const respuestas: RespuestasDNC = {
      objetivo: body.objetivo,
      noNegociable: body.noNegociable ?? "Ubicación y conectividad",
      retoPrincipal:
        body.retoPrincipal ?? "No sé qué zonas o desarrollos realmente convienen",
      modalidad: body.modalidad,
      urgencia: body.urgencia ?? "En 1 a 3 meses",
      zonas: Array.isArray(body.zonas) ? body.zonas : [],
      presupuestoTotal: Math.round(presupuestoTotal),
      presupuestoLabel:
        body.presupuestoLabel?.trim() || formatearPrecioMXN(presupuestoTotal),
      formaPago: body.formaPago ?? "Crédito hipotecario por estimación",
      recamaras: body.recamaras ?? "Indistinto",
      estacionamientos: body.estacionamientos ?? "Indistinto",
      nombre: cleanNombre.slice(0, 100),
      correo: cleanCorreo.slice(0, 120),
    };

    const estimacion_financiera = calcularEstimacionFinanciera(
      respuestas.presupuestoTotal,
      respuestas.formaPago
    );

    // Paso A: Pool de 6 candidatas reales verificadas del inventario
    const totalDisponibles = propiedades.filter(esPropiedadDisponible).length;
    const candidatas = seleccionarCandidatasParaIA(propiedades, respuestas, 6);
    const candidateMap = new Map<string, PropiedadMatch>(
      candidatas.map((c) => [c.propiedad.id, c])
    );

    // Paso B: Lectura exhaustiva de todo el diagnóstico con Gemini + designación de la Mejor Opción
    const fallback = construirFallbackPersonalizado(
      respuestas,
      candidatas,
      estimacion_financiera
    );
    const geminiResult = await generarDiagnosticoExpertoConGemini(
      respuestas,
      candidatas,
      estimacion_financiera
    );

    const fallbackMap = new Map<string, RecomendacionIA>(
      fallback.recomendaciones.map((r) => [r.id_propiedad, r])
    );

    // Validar estrictamente las 3 propiedades seleccionadas contra el pool real
    const chosenIds: string[] = [];
    const aiRecMap = new Map<string, RecomendacionIA>();

    if (geminiResult) {
      for (const rec of geminiResult.recomendaciones) {
        if (
          rec &&
          typeof rec.id_propiedad === "string" &&
          candidateMap.has(rec.id_propiedad) &&
          !chosenIds.includes(rec.id_propiedad)
        ) {
          chosenIds.push(rec.id_propiedad);
          aiRecMap.set(rec.id_propiedad, rec);
        }
        if (chosenIds.length === 3) break;
      }
    }

    // Completar hasta 3 con las mejores candidatas deterministas si faltara alguna
    for (const cand of candidatas) {
      if (chosenIds.length >= 3) break;
      if (!chosenIds.includes(cand.propiedad.id)) {
        chosenIds.push(cand.propiedad.id);
      }
    }

    const bestId =
      geminiResult && chosenIds.includes(geminiResult.id_mejor_opcion)
        ? geminiResult.id_mejor_opcion
        : chosenIds[0];

    const razonMejor =
      geminiResult?.razon_mejor_opcion?.trim() || fallback.razon_mejor_opcion;

    const todasRecomendadas: PropiedadRecomendada[] = chosenIds.map((id) => {
      const match = candidateMap.get(id)!;
      const aiRec = aiRecMap.get(id);
      const fbRec = fallbackMap.get(id);
      const isBest = id === bestId;

      const defaultBeneficios = [
        match.propiedad.modalidad === "Preventa"
          ? "Esquema de preventa ideal para aprovechar precio inicial y diferir enganche."
          : "Entrega inmediata lista para conocer físicamente, habitar o generar renta.",
        `Ubicación verificada en ${match.propiedad.zona} desde ${formatearPrecioMXN(match.propiedad.precio_desde)}.`,
        `Compatible con tu esquema de ${respuestas.formaPago.toLowerCase()} y asesoría patrimonial Brickhouse.`,
      ];

      const beneficios =
        aiRec &&
        Array.isArray(aiRec.beneficios_clave) &&
        aiRec.beneficios_clave.length > 0
          ? aiRec.beneficios_clave
              .map((b) => String(b).trim())
              .filter(Boolean)
              .slice(0, 3)
          : fbRec?.beneficios_clave ?? defaultBeneficios;

      return {
        ...match,
        es_mejor_opcion: isBest,
        ...(isBest ? { razon_mejor_opcion: razonMejor } : {}),
        por_que_encaja:
          aiRec?.por_que_encaja?.trim() ||
          fbRec?.por_que_encaja ||
          `${match.propiedad.nombre} en ${match.propiedad.zona} se adapta a tu presupuesto y criterios de búsqueda.`,
        beneficios_clave:
          beneficios.length > 0 ? beneficios : defaultBeneficios,
      };
    });

    // Ordenar todas las recomendaciones de MENOR a MAYOR precio (y separar la Mejor Opción destacada)
    const ordenadasPorPrecio = sortByPriceAsc(todasRecomendadas);
    const mejor_opcion =
      ordenadasPorPrecio.find((r) => r.es_mejor_opcion) ?? ordenadasPorPrecio[0];
    const otras_opciones = sortByPriceAsc(
      ordenadasPorPrecio.filter((r) => r.propiedad.id !== mejor_opcion.propiedad.id)
    );

    const resumenFinal =
      geminiResult?.resumen_perfil?.trim() || fallback.resumen_perfil;

    const analisisFinal: AnalisisNecesidadesIA = {
      que_necesitas_priorizar:
        geminiResult?.analisis_necesidades?.que_necesitas_priorizar?.trim() ||
        fallback.analisis_necesidades.que_necesitas_priorizar,
      estrategia_financiera:
        geminiResult?.analisis_necesidades?.estrategia_financiera?.trim() ||
        fallback.analisis_necesidades.estrategia_financiera,
      siguiente_paso_recomendado:
        geminiResult?.analisis_necesidades?.siguiente_paso_recomendado?.trim() ||
        fallback.analisis_necesidades.siguiente_paso_recomendado,
    };

    // Paso C: Envío inmediato por correo con análisis financiero, Mejor Opción destacada, alternativas ordenadas de menor a mayor precio y CTAs WhatsApp
    const email_status = await enviarDiagnosticoPorCorreo({
      respuestas,
      resumen_perfil: resumenFinal,
      analisis_necesidades: analisisFinal,
      estimacion_financiera,
      mejor_opcion,
      otras_opciones,
    });

    const payload: DiagnosticoResponse = {
      resumen_perfil: resumenFinal,
      analisis_necesidades: analisisFinal,
      estimacion_financiera,
      mejor_opcion,
      otras_opciones,
      recomendaciones: ordenadasPorPrecio,
      total_evaluadas: totalDisponibles || propiedades.length,
      fuente_inventario: fuente,
      ai_powered: Boolean(geminiResult),
      email_status,
    };

    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error("[Brickhouse /api/diagnostico] Error inesperado:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al procesar tu diagnóstico. Intenta de nuevo." },
      { status: 500 }
    );
  }
}
