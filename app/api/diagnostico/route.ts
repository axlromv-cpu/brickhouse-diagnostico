import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import { enviarDiagnosticoPorCorreo } from "@/lib/email";
import {
  esPropiedadDisponible,
  formatearPrecioMXN,
  getInventario,
} from "@/lib/inventario";
import { seleccionarMejoresPropiedades } from "@/lib/matching";
import type {
  AnalisisNecesidadesIA,
  DiagnosticoResponse,
  PropiedadMatch,
  PropiedadRecomendada,
  RecomendacionIA,
  RespuestasDNC,
} from "@/lib/types";

export const runtime = "nodejs";

interface GeminiDiagnosticoPayload {
  resumen_perfil: string;
  analisis_necesidades: AnalisisNecesidadesIA;
  recomendaciones: RecomendacionIA[];
}

function construirFallbackPersonalizado(
  respuestas: RespuestasDNC,
  matches: PropiedadMatch[]
): GeminiDiagnosticoPayload {
  const enfoqueModalidad =
    respuestas.modalidad === "Preventa"
      ? "capturar precio preferencial de preventa y construir plusvalía con enganche escalonado"
      : respuestas.modalidad === "Entrega Inmediata"
        ? "resolver tu meta desde hoy con entrega inmediata para habitar o generar flujo sin esperas"
        : "equilibrar oportunidad patrimonial inmediata con el mejor potencial de crecimiento en tu rango";

  const resumen_perfil = `${respuestas.nombre}, tu objetivo de "${respuestas.objetivo.toLowerCase()}" protegiendo "${respuestas.noNegociable.toLowerCase()}" como tu no negociable, con presupuesto de ${respuestas.presupuestoLabel} y esquema de ${respuestas.formaPago.toLowerCase()}, tiene una ruta clara: ${enfoqueModalidad}. Filtramos nuestro inventario verificado para resolver tu prioridad actual ("${respuestas.retoPrincipal.toLowerCase()}") y mostrarte solo opciones reales de alta afinidad.`;

  const analisis_necesidades: AnalisisNecesidadesIA = {
    que_necesitas_priorizar:
      respuestas.objetivo.includes("rentas")
        ? "Prioriza ubicación con alta demanda comprobada, amenidades atractivas para inquilinos y tipologías líquidas de 1 o 2 recámaras que minimicen vacancia."
        : respuestas.objetivo.includes("plusvalía")
          ? "Prioriza desarrollos en etapas tempranas o zonas en consolidación con esquemas de enganche cómodos que amplifiquen el rendimiento sobre tu capital inicial."
          : respuestas.objetivo.includes("Dejar de rentar")
            ? "Prioriza desarrollos que acepten tu esquema de crédito o enganche accesible en una zona bien conectada, para que tu pago mensual construya patrimonio propio."
            : "Prioriza zonas consolidadas, respaldo del desarrollador y amenidades que preserven el valor de reventa de tu patrimonio a largo plazo.",
    estrategia_financiera:
      respuestas.formaPago === "Crédito hipotecario - necesito asesoría"
        ? `Con tu presupuesto de ${respuestas.presupuestoLabel}, el paso clave es hacer una precalificación rápida para definir tu enganche real y comparar bancos o Infonavit antes de apartar.`
        : respuestas.formaPago === "Esquema mixto (recurso propio y crédito)"
          ? `Tu esquema mixto (recurso propio + crédito) te permite cubrir cómodamente el enganche con tu capital y apalancarte con crédito hipotecario o Infonavit dentro de ${respuestas.presupuestoLabel}.`
          : `Contar con ${respuestas.formaPago.toLowerCase()} dentro de ${respuestas.presupuestoLabel} te posiciona con poder de negociación para acceder a mejores ubicaciones y condiciones comerciales.`,
    siguiente_paso_recomendado: `Para resolver "${respuestas.retoPrincipal.toLowerCase()}", revisa las ${matches.length} opciones verificadas abajo, solicita el brochure o tabla de pagos de tu favorita por WhatsApp y valida disponibilidad vigente en una cita breve sin compromiso.`,
  };

  const recomendaciones: RecomendacionIA[] = matches.map((match) => {
    const p = match.propiedad;
    const precioTxt = formatearPrecioMXN(p.precio_desde);
    const esPreventa = p.modalidad === "Preventa";
    const esInmediata = p.modalidad === "Entrega Inmediata";

    const por_que_encaja = `${p.nombre} en ${p.zona} (${precioTxt}) responde directamente a tu meta de "${respuestas.objetivo.toLowerCase()}" y ayuda a resolver tu reto actual combinando valor real en la zona con coincidencias clave de tu perfil (${match.matchBadges.join(", ").replace(/✓\s*/g, "") || "inventario verificado"}).`;

    const beneficios_clave: string[] = [];

    if (esPreventa) {
      beneficios_clave.push(
        p.fecha_entrega !== "POR_CONFIRMAR"
          ? `Preventa con entrega proyectada (${p.fecha_entrega}): permite diferir enganche y capturar plusvalía antes de escriturar.`
          : "Esquema de preventa diseñado para aprovechar precio de entrada y diferir el enganche durante obra."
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
        `Excelente relación ubicación-precio en ${p.zona} dentro de tu rango objetivo (${respuestas.presupuestoLabel}).`
      );
    }

    if (
      p.ventajas_comerciales !== "POR_CONFIRMAR" &&
      !p.ventajas_comerciales.startsWith("Catálogo CRM")
    ) {
      const primeraVentaja = p.ventajas_comerciales.split(";")[0]?.trim();
      beneficios_clave.push(
        primeraVentaja ||
          "Acompañamiento consultivo de Brickhouse para validar disponibilidad actual y corrida financiera."
      );
    } else {
      beneficios_clave.push(
        `Alineado a tu horizonte (${respuestas.urgencia.toLowerCase()}) y asesoría a la medida para ${respuestas.formaPago.toLowerCase()}.`
      );
    }

    return {
      id_propiedad: p.id,
      por_que_encaja,
      beneficios_clave: beneficios_clave.slice(0, 3),
    };
  });

  return { resumen_perfil, analisis_necesidades, recomendaciones };
}

async function generarCopyConGemini(
  respuestas: RespuestasDNC,
  matches: PropiedadMatch[]
): Promise<GeminiDiagnosticoPayload | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const ai = new GoogleGenAI({ apiKey });

  const propiedadesContexto = matches.map((m) => ({
    id_propiedad: m.propiedad.id,
    nombre: m.propiedad.nombre,
    zona: m.propiedad.zona,
    modalidad: m.propiedad.modalidad,
    fecha_entrega: m.propiedad.fecha_entrega,
    precio_desde_mxn: m.propiedad.precio_desde,
    recamaras: m.propiedad.recamaras,
    estacionamientos: m.propiedad.estacionamientos,
    amenidades: m.propiedad.amenidades,
    ventajas_comerciales: m.propiedad.ventajas_comerciales,
    tiene_brochure: m.propiedad.tiene_brochure,
    coincidencias_detectadas: m.matchBadges,
  }));

  const prompt = `Eres un Director de Asesoría Patrimonial Inmobiliaria Senior en Brickhouse (Guadalajara, México).
Tu trabajo NO es solo listar departamentos: debes hacer un ANÁLISIS CONSULTIVO EXHAUSTIVO orientado a RESOLVER EL PROBLEMA REAL del cliente (dejar de rentar, generar patrimonio propio, obtener rentas constantes o multiplicar capital con plusvalía) a partir de su perfil DNC.
Tono: español de México, consultivo, claro, empático, directo, premium y sin clichés de vendedor.

PERFIL COMPLETO DEL CLIENTE (DNC BRICKHOUSE):
- Nombre: ${respuestas.nombre}
- Problema / Objetivo principal a resolver: ${respuestas.objetivo}
- Factor NO NEGOCIABLE (Triángulo de Decisión): ${respuestas.noNegociable}
- Mayor reto o freno hoy: ${respuestas.retoPrincipal}
- Modalidad preferida: ${respuestas.modalidad}
- Plazo de decisión (urgencia): ${respuestas.urgencia}
- Zonas de interés: ${respuestas.zonas.length > 0 ? respuestas.zonas.join(", ") : "Abierto a recomendaciones"}
- Presupuesto: ${respuestas.presupuestoLabel}
- Recámaras buscadas: ${respuestas.recamaras}
- Estacionamientos: ${respuestas.estacionamientos}
- Forma de pago / precalificación: ${respuestas.formaPago}

REGLA DE ORO DE BRICKHOUSE:
"No presentes características aisladas; conecta cada atributo real del inmueble con la necesidad, el no-negociable y el reto que el cliente declaró. Demuestra primero por qué esta opción protege o consigue lo que busca."

PROPIEDADES REALES SELECCIONADAS DEL INVENTARIO (USA EXCLUSIVAMENTE ESTAS):
${JSON.stringify(propiedadesContexto, null, 2)}

REGLAS ESTRICTAS DE VERACIDAD Y CALIDAD:
1. JAMÁS inventes precios, tasas de interés exactas, rendimientos garantizados en porcentaje, fechas de entrega, recámaras, estacionamientos ni amenidades que no aparezcan en los datos anteriores.
2. IMPORTANTE: Brickhouse NO cuenta con financiamiento directo propio. Habla únicamente de recurso propio (contado), crédito hipotecario/Infonavit o esquema mixto (recurso propio y crédito).
3. Si un campo dice "POR_CONFIRMAR", NO inventes el dato; enfócate en los atributos reales confirmados.
3. "resumen_perfil": Diagnóstico ejecutivo directo (2-3 líneas) validando la situación de ${respuestas.nombre} y conectando su objetivo ("${respuestas.objetivo}") con su reto ("${respuestas.retoPrincipal}"), presupuesto y forma de pago.
4. "analisis_necesidades": Análisis exhaustivo en 3 pilares concretos (2-3 líneas cada uno):
   - "que_necesitas_priorizar": Qué criterios reales debe cuidar para resolver su problema sin equivocarse.
   - "estrategia_financiera": Cómo estructurar inteligentemente su forma de pago (${respuestas.formaPago}) y presupuesto (${respuestas.presupuestoLabel}) entre preventa o entrega inmediata.
   - "siguiente_paso_recomendado": Qué validar concretamente en su cita o al revisar el brochure para destrabar su reto ("${respuestas.retoPrincipal}").
5. "recomendaciones": Exactamente un objeto por cada propiedad recibida, respetando su "id_propiedad":
   - "por_que_encaja": 2-3 frases consultivas explicando cómo ESTA propiedad resuelve el problema y reto específico de ${respuestas.nombre}.
   - "beneficios_clave": Exactamente 3 bullets concretos y cortos (máx. 18 palabras cada uno), enfocados en ventajas reales de Preventa o Entrega Inmediata según la modalidad real de cada desarrollo.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        temperature: 0.45,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            resumen_perfil: {
              type: Type.STRING,
              description:
                "Diagnóstico ejecutivo (2-3 líneas) conectando problema/meta, reto, presupuesto y forma de pago.",
            },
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
      !Array.isArray(parsed.recomendaciones)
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

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RespuestasDNC>;

    const cleanNombre = String(body?.nombre ?? "").trim().replace(/\s+/g, " ");
    const cleanCorreo = String(body?.correo ?? "").trim().toLowerCase();

    if (!body || !body.objetivo || !body.modalidad) {
      return NextResponse.json(
        { error: "Faltan respuestas obligatorias para generar el diagnóstico." },
        { status: 400 }
      );
    }

    if (cleanNombre.split(" ").filter(Boolean).length < 2 || cleanNombre.length < 5) {
      return NextResponse.json(
        { error: "Por favor ingresa tu nombre completo (nombre y apellido)." },
        { status: 400 }
      );
    }

    if (!EMAIL_REGEX.test(cleanCorreo)) {
      return NextResponse.json(
        { error: "Por favor ingresa un correo electrónico válido para enviarte tu diagnóstico." },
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
      presupuestoId: body.presupuestoId ?? "2.5m-3.2m",
      presupuestoLabel: body.presupuestoLabel ?? "$2.5M a $3.2M MXN",
      presupuestoMin:
        typeof body.presupuestoMin === "number" ? body.presupuestoMin : 0,
      presupuestoMax:
        typeof body.presupuestoMax === "number" ? body.presupuestoMax : null,
      recamaras: body.recamaras ?? "Indistinto",
      estacionamientos: body.estacionamientos ?? "Indistinto",
      formaPago: body.formaPago ?? "Crédito hipotecario - necesito asesoría",
      nombre: cleanNombre.slice(0, 100),
      correo: cleanCorreo.slice(0, 120),
    };

    // Paso A: Inventario real + Filtro Determinista y Match
    const { propiedades, fuente } = await getInventario();
    const totalDisponibles = propiedades.filter(esPropiedadDisponible).length;
    const matches = seleccionarMejoresPropiedades(propiedades, respuestas);

    // Paso B: Análisis exhaustivo y personalización con Gemini
    const fallback = construirFallbackPersonalizado(respuestas, matches);
    const geminiResult = await generarCopyConGemini(respuestas, matches);

    const aiMap = new Map<string, RecomendacionIA>();
    if (geminiResult) {
      for (const rec of geminiResult.recomendaciones) {
        if (rec && typeof rec.id_propiedad === "string") {
          aiMap.set(rec.id_propiedad, rec);
        }
      }
    }

    const fallbackMap = new Map<string, RecomendacionIA>(
      fallback.recomendaciones.map((r) => [r.id_propiedad, r])
    );

    const recomendacionesFinales: PropiedadRecomendada[] = matches.map(
      (match) => {
        const aiRec = aiMap.get(match.propiedad.id);
        const fbRec = fallbackMap.get(match.propiedad.id)!;

        const beneficios =
          aiRec &&
          Array.isArray(aiRec.beneficios_clave) &&
          aiRec.beneficios_clave.length > 0
            ? aiRec.beneficios_clave
                .map((b) => String(b).trim())
                .filter(Boolean)
                .slice(0, 3)
            : fbRec.beneficios_clave;

        return {
          ...match,
          por_que_encaja:
            aiRec?.por_que_encaja?.trim() || fbRec.por_que_encaja,
          beneficios_clave:
            beneficios.length > 0 ? beneficios : fbRec.beneficios_clave,
        };
      }
    );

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

    const resumenFinal =
      geminiResult?.resumen_perfil?.trim() || fallback.resumen_perfil;

    // Paso C: Envío inmediato por correo con las 3 propuestas y botón CTA de WhatsApp
    const email_status = await enviarDiagnosticoPorCorreo({
      respuestas,
      resumen_perfil: resumenFinal,
      analisis_necesidades: analisisFinal,
      recomendaciones: recomendacionesFinales,
    });

    const payload: DiagnosticoResponse = {
      resumen_perfil: resumenFinal,
      analisis_necesidades: analisisFinal,
      recomendaciones: recomendacionesFinales,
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
