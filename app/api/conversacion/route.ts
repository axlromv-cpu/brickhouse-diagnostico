import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import {
  calcularEstimacionFinanciera,
  calcularValorNetoInmueble,
} from "@/lib/finanzas";
import {
  formatearPrecioMXN,
  getInventario,
  obtenerPresupuestoMinimoRecomendado,
} from "@/lib/inventario";
import { contarOpcionesViablesPorPresupuesto } from "@/lib/matching";
import type {
  ConversacionTurnoResponse,
  EstimacionFinanciera,
  FormaPago,
  RespuestasDNC,
} from "@/lib/types";

export const runtime = "nodejs";

interface ConversacionRequest {
  siguientePaso: number;
  ultimaRespuesta: string;
  respuestas: Partial<RespuestasDNC>;
}

const STEP_META: Record<
  number,
  {
    tema: string;
    objetivoPregunta: string;
    fallbackPregunta: (r: Partial<RespuestasDNC>) => string;
    fallbackSubtitulo: (r: Partial<RespuestasDNC>) => string;
    fallbackReaccion: (ultima: string, r: Partial<RespuestasDNC>) => string;
  }
> = {
  2: {
    tema: "Triángulo de Decisión Brickhouse (No negociable)",
    objetivoPregunta:
      "Descubrir qué factor NO está dispuesto a sacrificar: Ubicación, Espacio, Confort/Amenidades o Presupuesto.",
    fallbackReaccion: (ultima) =>
      `Excelente claridad financiera: enfocarnos en "${ultima.toLowerCase()}" define exactamente qué activos tienen sentido para tu capital.`,
    fallbackPregunta: (r) =>
      r.objetivo?.includes("Invertir")
        ? "Cuando evalúas una inversión inmobiliaria y no se puede maximizar todo al 100%, ¿qué factor NO estás dispuesto a sacrificar?"
        : "Si no pudieras maximizar todos los factores al mismo tiempo en tu próximo espacio, ¿cuál NO estarías dispuesto a sacrificar?",
    fallbackSubtitulo: () =>
      "Este pilar del Triángulo de Decisión Brickhouse nos permite filtrar sin sesgos.",
  },
  3: {
    tema: "Mayor reto o freno actual",
    objetivoPregunta:
      "Identificar el principal obstáculo o duda financiera/patrimonial que hoy le impide avanzar con seguridad.",
    fallbackReaccion: (ultima) =>
      `Perfecto: blindaremos "${ultima.toLowerCase()}" como tu prioridad número uno en el análisis.`,
    fallbackPregunta: () =>
      "Siendo totalmente honesto, ¿cuál es hoy tu mayor reto o duda para dar el paso con confianza?",
    fallbackSubtitulo: () =>
      "Así enfocaremos tu diagnóstico financiero exactamente en destrabar ese punto.",
  },
  4: {
    tema: "Modalidad (Preventa vs Entrega Inmediata)",
    objetivoPregunta:
      "Definir si prefiere Preventa (plusvalía/enganche diferido), Entrega Inmediata (habitar o rentar ya) o ambos.",
    fallbackReaccion: (ultima) =>
      `Es una inquietud muy válida ("${ultima.toLowerCase()}") y justo por eso vamos a respaldar cada decisión con números reales.`,
    fallbackPregunta: (r) =>
      r.objetivo?.includes("Dejar de rentar")
        ? "Para dejar de pagar renta sin presionar tus finanzas, ¿prefieres mudarte ya con entrega inmediata o construir el enganche en preventa?"
        : "¿Qué esquema encaja mejor con tu flujo de capital: preventa para capturar plusvalía o entrega inmediata para usar/rentar ya?",
    fallbackSubtitulo: () =>
      "Tenemos desarrollos verificados en ambas modalidades en Guadalajara y Zapopan.",
  },
  5: {
    tema: "Plazo / Urgencia",
    objetivoPregunta:
      "Saber en qué horizonte temporal planea tomar la decisión (este mes, 1-3 meses, 3-6 meses o explorando).",
    fallbackReaccion: (ultima) =>
      ultima === "Preventa"
        ? "Buena estrategia financiera: la preventa permite comprar a precio inicial y distribuir el enganche durante la obra."
        : ultima === "Entrega Inmediata"
          ? "Excelente: la entrega inmediata elimina el tiempo de espera y te permite generar flujo o habitar desde el día uno."
          : "Comparar ambas modalidades nos permitirá ver dónde rinde mejor cada peso de tu inversión.",
    fallbackPregunta: () =>
      "¿En qué plazo planeas ejecutar esta compra o inversión?",
    fallbackSubtitulo: () =>
      "Así alineamos disponibilidad actual y fechas de entrega con tu calendario financiero.",
  },
  6: {
    tema: "Zonas de Guadalajara / ZMG",
    objetivoPregunta:
      "Elegir una o varias zonas reales de Guadalajara/ZMG o quedar abierto a recomendaciones.",
    fallbackReaccion: (ultima) =>
      ultima === "Este mes"
        ? "Excelente horizonte para actuar con foco: priorizaremos opciones con inventario confirmado hoy."
        : `Perfecto, ese plazo (${ultima.toLowerCase()}) nos da margen para elegir la zona con mejor relación precio-plusvalía.`,
    fallbackPregunta: (r) =>
      r.noNegociable === "Ubicación y conectividad"
        ? "Como la ubicación es tu no negociable, ¿qué zonas de Guadalajara o Zapopan quieres priorizar?"
        : "¿Qué zonas de Guadalajara / ZMG te interesan, o prefieres que te recomendemos las más sólidas para tu presupuesto?",
    fallbackSubtitulo: () =>
      "Puedes seleccionar varias zonas o elegir 'Abierto a recomendaciones'.",
  },
  7: {
    tema: "Presupuesto total de inversión (en blanco, contemplando ~6% a 7.5% de gastos de cierre en Guadalajara/ZMG)",
    objetivoPregunta:
      "Pedirle al cliente que escriba la cantidad real que planea invertir en MXN, explicando como experto financiero en Guadalajara que conviene prever aprox. 6% (contado) a 7.5% (con crédito) sobre el costo del departamento para ITP Jalisco, notaría + IVA, Registro Público, avalúo y gastos de entrega.",
    fallbackReaccion: (ultima) =>
      ultima.includes("Abierto")
        ? "Excelente: cruzaremos las zonas más sólidas y con mejor plusvalía real de Guadalajara y Zapopan."
        : `Muy buena elección (${ultima}): ahora veamos qué tan potente es tu capital en esa zona.`,
    fallbackPregunta: () =>
      "¿Cuánto tienes contemplado invertir en total (en MXN), incluyendo gastos de escrituración y cierre?",
    fallbackSubtitulo: () =>
      "En Guadalajara/ZMG los gastos de cierre rondan ~6% en contado y ~7.5% con crédito sobre el valor del depto.",
  },
  8: {
    tema: "Forma de adquisición (Recurso propio / Esquema mixto / Crédito preaprobado / Crédito por estimación)",
    objetivoPregunta:
      "Analizar inmediatamente la viabilidad real del presupuesto capturado contra nuestra base de datos (contemplando gastos de cierre reales en Guadalajara ~7% base) y preguntar cómo financiará la compra: recurso propio, esquema mixto, crédito hipotecario ya preaprobado o crédito por estimación para calcular cuánto necesita ganar al mes.",
    fallbackReaccion: (ultima) =>
      `Con ${ultima} (considerando gastos reales de cierre en Guadalajara: ITP, notaría, RPPC y avalúo) ya identifiqué opciones viables reales en nuestra base de datos.`,
    fallbackPregunta: () =>
      "¿Cómo planeas cubrir esta inversión? Si es con crédito por estimación, te calculo ahora mismo el ingreso mensual aproximado necesario.",
    fallbackSubtitulo: () =>
      "Brickhouse trabaja con recurso propio, crédito bancario/Infonavit o esquema mixto (sin financiamiento directo).",
  },
  9: {
    tema: "Recámaras + Análisis financiero de ingreso mensual estimado",
    objetivoPregunta:
      "Dar feedback financiero experto inmediato sobre su forma de pago (si involucra crédito, mencionar el ingreso mensual aproximado necesario para solventar un crédito por la cantidad capturada y advertir explícitamente que es SIN contar su carga crediticia actual) y preguntar cuántas recámaras necesita.",
    fallbackReaccion: () =>
      "Con tu panorama financiero claro, ahora afinemos las características físicas del inmueble.",
    fallbackPregunta: (r) =>
      r.objetivo?.includes("rentas")
        ? "Para maximizar demanda y retorno de renta dentro de tu presupuesto, ¿cuántas recámaras prefieres evaluar?"
        : "Pensando en tu comodidad y proyección a futuro, ¿cuántas recámaras necesitas realmente?",
    fallbackSubtitulo: () =>
      "Cruzaremos tus criterios financieros con las tipologías reales disponibles.",
  },
  10: {
    tema: "Estacionamiento",
    objetivoPregunta: "Confirmar cuántos cajones de estacionamiento requiere.",
    fallbackReaccion: (ultima) =>
      `Perfecto (${ultima.toLowerCase()}): seguimos acotando hacia la propiedad más rentable y viable para ti.`,
    fallbackPregunta: () =>
      "¿Cuántos cajones de estacionamiento necesitas para tu uso o para facilitar la renta futura?",
    fallbackSubtitulo: () =>
      "Verificamos la asignación real de cajones en cada desarrollo.",
  },
  11: {
    tema: "Validación de datos: nombre completo y correo electrónico",
    objetivoPregunta:
      "Pedir su nombre completo y correo electrónico indispensable para leer todo su diagnóstico, destacar su Mejor Opción y enviarle las propuestas al instante.",
    fallbackReaccion: () =>
      "¡Excelente! Ya tengo todo tu diagnóstico financiero y patrimonial completo para evaluar el inventario real.",
    fallbackPregunta: () =>
      "Para presentarte tu Mejor Opción recomendada y enviarte el diagnóstico completo a tu correo, compárteme tu nombre completo y correo electrónico.",
    fallbackSubtitulo: () =>
      "Recibirás tus propuestas ordenadas de menor a mayor precio con análisis financiero incluido.",
  },
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ConversacionRequest;
    const step = Number(body?.siguientePaso);
    const meta = STEP_META[step];

    if (!meta) {
      return NextResponse.json(
        { error: "Paso de conversación inválido." },
        { status: 400 }
      );
    }

    const ultima = String(body.ultimaRespuesta ?? "").trim();
    const respuestas = body.respuestas ?? {};

    let opcionesViablesCount: number | undefined;
    let contextoExtraFinanciero = "";
    let estimacionFinanciera: EstimacionFinanciera | undefined;

    // Paso 8: El cliente ACABA de capturar su presupuesto en blanco -> análisis real contra inventario
    if (step === 8 && typeof respuestas.presupuestoTotal === "number" && respuestas.presupuestoTotal > 0) {
      const { propiedades } = await getInventario();
      const presupuestoMin = obtenerPresupuestoMinimoRecomendado(propiedades);
      const viabilidad = contarOpcionesViablesPorPresupuesto(
        propiedades,
        respuestas.presupuestoTotal,
        respuestas.zonas
      );
      opcionesViablesCount = viabilidad.totalViables;
      const valorInmuebleNeto = calcularValorNetoInmueble(
        respuestas.presupuestoTotal
      );
      const gastosAproxBase = Math.max(
        0,
        respuestas.presupuestoTotal - valorInmuebleNeto
      );
      contextoExtraFinanciero = `
ANÁLISIS REAL DEL PRESUPUESTO CONTRA BASE DE DATOS BRICKHOUSE (GUADALAJARA / ZMG):
- Presupuesto total capturado por el cliente: ${formatearPrecioMXN(respuestas.presupuestoTotal)}
- Gastos estimados de cierre en Guadalajara (~7% base; se ajusta a ~6% en contado o ~7.5% con crédito): ${formatearPrecioMXN(gastosAproxBase)} (ITP Jalisco, notaría + IVA, RPPC, avalúo y entrega)
- Presupuesto neto disponible para valor del departamento: ${formatearPrecioMXN(valorInmuebleNeto)}
- Presupuesto mínimo del inventario (con gastos reales GDL): ${formatearPrecioMXN(presupuestoMin)}
- Desarrollos viables totales en base de datos para ese presupuesto: ${viabilidad.totalViables}
- Desarrollos viables dentro de sus zonas elegidas: ${viabilidad.enZonasElegidas}
- Ejemplos viables (NO reveles nombres todavía, solo habla de viabilidad real): ${viabilidad.nombresEjemplo.length} opciones sólidas detectadas.
INSTRUCCIÓN PARA ESTE TURNO: Reacciona como experto financiero en Guadalajara confirmando cuántas opciones viables reales hay en nuestra base de datos contemplando los gastos reales de cierre en Jalisco (~6% contado / ~7.5% con crédito), y pregunta enseguida cómo planea adquirirlo (recurso propio, esquema mixto, crédito hipotecario preaprobado o por estimación).`;
    }

    // Paso 9: El cliente ACABA de elegir forma de pago -> calcular ingreso mensual requerido
    if (
      step === 9 &&
      typeof respuestas.presupuestoTotal === "number" &&
      respuestas.presupuestoTotal > 0 &&
      respuestas.formaPago
    ) {
      estimacionFinanciera = calcularEstimacionFinanciera(
        respuestas.presupuestoTotal,
        respuestas.formaPago as FormaPago
      );

      if (estimacionFinanciera.requiereCredito) {
        contextoExtraFinanciero = `
ESTIMACIÓN FINANCIERA CALCULADA PARA ESTE CLIENTE:
- Presupuesto capturado: ${formatearPrecioMXN(estimacionFinanciera.presupuestoTotal)}
- Forma de pago elegida: ${estimacionFinanciera.formaPago}
- Si solicita un crédito por el monto capturado (${formatearPrecioMXN(estimacionFinanciera.montoCreditoTotal)}): mensualidad aproximada de ${formatearPrecioMXN(estimacionFinanciera.mensualidadCreditoTotal)}/mes, por lo que necesitaría comprobar ingresos mensuales netos aproximados de ${formatearPrecioMXN(estimacionFinanciera.ingresoMensualCreditoTotal)}/mes (regla bancaria 3:1 en México).
- Dando 15% de enganche sobre el inmueble (crédito de ${formatearPrecioMXN(estimacionFinanciera.montoCreditoConEnganche)}): mensualidad aprox. ${formatearPrecioMXN(estimacionFinanciera.mensualidadConEnganche)}/mes e ingreso mensual neto aprox. de ${formatearPrecioMXN(estimacionFinanciera.ingresoMensualConEnganche)}/mes.
- ADVERTENCIA OBLIGATORIA: Aclara explícitamente que este cálculo es SIN contar su carga crediticia actual (tarjetas, auto, otros préstamos).
INSTRUCCIÓN PARA ESTE TURNO: En "reaccion" explica de forma breve, clara y experta cuánto necesitaría ganar mes con mes para solventar ese crédito y hazle saber que es SIN contar su carga crediticia actual (el detalle numérico también saldrá en una tarjeta abajo). Luego haz la pregunta de recámaras.`;
      } else {
        contextoExtraFinanciero = `
ESTIMACIÓN FINANCIERA (RECURSO PROPIO / CONTADO EN GUADALAJARA):
- Presupuesto total: ${formatearPrecioMXN(estimacionFinanciera.presupuestoTotal)} (contemplando ~6% de gastos de cierre en Jalisco = ${formatearPrecioMXN(estimacionFinanciera.gastosEstimados)}, quedan ${formatearPrecioMXN(estimacionFinanciera.valorMaximoInmueble)} netos para el departamento).
INSTRUCCIÓN PARA ESTE TURNO: Valida como experto financiero el poder de negociación y descuentos que da comprar con recurso propio contemplando el ~6% de gastos de cierre en Guadalajara (ITP, notaría, RPPC, avalúo), y pregunta por las recámaras.`;
      }
    }

    // Fallback inteligente enriquecido con cifras financieras reales
    let fallbackReaccion = meta.fallbackReaccion(ultima, respuestas);
    if (step === 8 && typeof opcionesViablesCount === "number" && respuestas.presupuestoTotal) {
      const neto = calcularValorNetoInmueble(respuestas.presupuestoTotal);
      const gastos = Math.max(0, respuestas.presupuestoTotal - neto);
      fallbackReaccion =
        opcionesViablesCount > 0
          ? `Con ${formatearPrecioMXN(respuestas.presupuestoTotal)} (contemplando gastos reales de cierre en Guadalajara ~7% ≈ ${formatearPrecioMXN(gastos)}, es decir ${formatearPrecioMXN(neto)} para el departamento) tenemos ${opcionesViablesCount} opciones viables en nuestra base de datos.`
          : `Con ${formatearPrecioMXN(respuestas.presupuestoTotal)} evaluaremos las alternativas más cercanas y accesibles de nuestro inventario contemplando gastos de cierre reales en Guadalajara.`;
    } else if (step === 9 && estimacionFinanciera) {
      fallbackReaccion = estimacionFinanciera.requiereCredito
        ? `Para solventar un crédito por ${formatearPrecioMXN(estimacionFinanciera.montoCreditoTotal)} se estima un ingreso mensual neto cercano a ${formatearPrecioMXN(estimacionFinanciera.ingresoMensualCreditoTotal)}/mes (sin contar tu carga crediticia actual como tarjetas o créditos vigentes).`
        : `Comprar con recurso propio de ${formatearPrecioMXN(estimacionFinanciera.presupuestoTotal)} (contemplando ~6% de gastos de cierre en Guadalajara ≈ ${formatearPrecioMXN(estimacionFinanciera.gastosEstimados)}) te da gran poder de negociación y descuentos comerciales.`;
    }

    const fallback: ConversacionTurnoResponse = {
      reaccion: fallbackReaccion,
      pregunta: meta.fallbackPregunta(respuestas),
      subtitulo: meta.fallbackSubtitulo(respuestas),
      ai_powered: false,
      ...(typeof opcionesViablesCount === "number"
        ? { opciones_viables_count: opcionesViablesCount }
        : {}),
      ...(estimacionFinanciera
        ? { estimacion_financiera: estimacionFinanciera }
        : {}),
    };

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(fallback, { status: 200 });
    }

    try {
      const ai = new GoogleGenAI({ apiKey });

      const prompt = `Eres un Experto Financiero Inmobiliario Senior de Brickhouse en Guadalajara, México. Estás conduciendo una consulta 1 a 1 de Detección de Necesidades del Cliente (DNC) para diagnosticar su situación real y viabilidad financiera antes de recomendar propiedades.

RESPUESTAS DEL CLIENTE HASTA ESTE MOMENTO:
${JSON.stringify(respuestas, null, 2)}

LO QUE ACABA DE RESPONDER EN ESTE INSTANTE:
"${ultima}"
${contextoExtraFinanciero}

SIGUIENTE TEMA QUE DEBES PREGUNTAR AHORA:
- Tema: ${meta.tema}
- Objetivo de la pregunta: ${meta.objetivoPregunta}

REGLAS ESTRICTAS:
1. "reaccion": Reacciona como un experto financiero inmobiliario real, claro y empático (1 a 2 frases, máx. 42 palabras; si estamos en el paso 8 o 9, incluye las cifras reales proporcionadas arriba y la advertencia de carga crediticia cuando haya crédito).
2. "pregunta": Formula la siguiente pregunta sobre "${meta.tema}" adaptando las palabras específicamente al perfil financiero y objetivo de este cliente (máx. 24 palabras).
3. "subtitulo": Micro-nota útil de 1 línea (máx. 16 palabras).
4. Brickhouse NO ofrece financiamiento directo propio; nunca lo menciones. NUNCA menciones nombres de desarrollos todavía ni inventes cifras que no estén arriba.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: {
          temperature: 0.55,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reaccion: { type: Type.STRING },
              pregunta: { type: Type.STRING },
              subtitulo: { type: Type.STRING },
            },
            required: ["reaccion", "pregunta", "subtitulo"],
          },
        },
      });

      const text = response.text?.trim();
      if (text) {
        const parsed = JSON.parse(text) as {
          reaccion?: string;
          pregunta?: string;
          subtitulo?: string;
        };
        if (parsed.reaccion && parsed.pregunta) {
          return NextResponse.json(
            {
              reaccion: parsed.reaccion.trim(),
              pregunta: parsed.pregunta.trim(),
              subtitulo: parsed.subtitulo?.trim() || fallback.subtitulo,
              ai_powered: true,
              ...(typeof opcionesViablesCount === "number"
                ? { opciones_viables_count: opcionesViablesCount }
                : {}),
              ...(estimacionFinanciera
                ? { estimacion_financiera: estimacionFinanciera }
                : {}),
            } satisfies ConversacionTurnoResponse,
            { status: 200 }
          );
        }
      }
    } catch (err) {
      console.error("[Brickhouse /api/conversacion] Fallback used:", err);
    }

    return NextResponse.json(fallback, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Error procesando el turno de conversación." },
      { status: 500 }
    );
  }
}
