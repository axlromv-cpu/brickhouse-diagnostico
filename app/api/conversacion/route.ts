import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import type { ConversacionTurnoResponse, RespuestasDNC } from "@/lib/types";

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
      `Excelente claridad: enfocarnos en "${ultima.toLowerCase()}" cambia por completo qué desarrollos tienen verdadero sentido para ti.`,
    fallbackPregunta: (r) =>
      r.objetivo?.includes("Invertir")
        ? "Cuando evalúas una inversión inmobiliaria y no se puede maximizar todo al 100%, ¿qué factor NO estás dispuesto a sacrificar?"
        : "Si no pudieras maximizar todos los factores al mismo tiempo en tu próximo espacio, ¿cuál NO estarías dispuesto a sacrificar?",
    fallbackSubtitulo: () =>
      "Este es el pilar del Triángulo de Decisión Brickhouse para filtrar sin errores.",
  },
  3: {
    tema: "Mayor reto o freno actual",
    objetivoPregunta:
      "Identificar el principal obstáculo o duda que hoy le impide avanzar con confianza.",
    fallbackReaccion: (ultima) =>
      `Tomado en cuenta: protegeremos "${ultima.toLowerCase()}" como tu prioridad número uno.`,
    fallbackPregunta: () =>
      "Siendo totalmente honesto, ¿cuál es hoy tu mayor duda o freno para dar el siguiente paso?",
    fallbackSubtitulo: () =>
      "Así enfocaremos tu diagnóstico exactamente en destrabar lo que más te importa.",
  },
  4: {
    tema: "Modalidad (Preventa vs Entrega Inmediata)",
    objetivoPregunta:
      "Definir si prefiere Preventa (plusvalía/enganche diferido), Entrega Inmediata (habitar o rentar ya) o ambos.",
    fallbackReaccion: (ultima) =>
      `Es una inquietud súper común ("${ultima.toLowerCase()}") y justo para eso hacemos este diagnóstico con cifras reales.`,
    fallbackPregunta: (r) =>
      r.objetivo?.includes("Dejar de rentar")
        ? "Para dar ese salto y dejar de rentar, ¿prefieres mudarte ya con entrega inmediata o aprovechar una preventa con enganche diferido?"
        : "¿Qué esquema se alinea mejor con tu plan: preventa para capturar plusvalía o entrega inmediata para usar/rentar ya?",
    fallbackSubtitulo: () =>
      "Tenemos desarrollos verificados en ambas modalidades.",
  },
  5: {
    tema: "Plazo / Urgencia",
    objetivoPregunta:
      "Saber en qué horizonte temporal planea tomar la decisión (este mes, 1-3 meses, 3-6 meses o explorando).",
    fallbackReaccion: (ultima) =>
      ultima === "Preventa"
        ? "Muy buena jugada: en preventa puedes elegir mejor ubicación dentro de la torre y diferir el enganche."
        : ultima === "Entrega Inmediata"
          ? "Perfecto: con entrega inmediata puedes recorrer el espacio real y aprovecharlo sin esperas."
          : "Mantenerte abierto a ambos esquemas nos deja comparar qué te da mayor valor por tu dinero.",
    fallbackPregunta: () =>
      "¿En qué plazo te gustaría tomar esta decisión o dar el primer paso?",
    fallbackSubtitulo: () =>
      "Nos ayuda a priorizar desarrollos con tiempos de entrega y disponibilidad reales.",
  },
  6: {
    tema: "Zonas de Guadalajara / ZMG",
    objetivoPregunta:
      "Elegir una o varias zonas reales de Guadalajara/ZMG o quedar abierto a recomendaciones.",
    fallbackReaccion: (ultima) =>
      ultima === "Este mes"
        ? "Excelente momento para actuar con foco: priorizaremos opciones con disponibilidad confirmada hoy."
        : `Perfecto, ese horizonte (${ultima.toLowerCase()}) nos permite comparar opciones con calma y criterio.`,
    fallbackPregunta: (r) =>
      r.noNegociable === "Ubicación y conectividad"
        ? "Como la ubicación es tu no negociable, ¿qué zonas de Guadalajara o Zapopan tienes en la mira?"
        : "¿Qué zonas de Guadalajara / ZMG te llaman más la atención, o prefieres que te recomendemos las más rentables?",
    fallbackSubtitulo: () =>
      "Puedes seleccionar varias zonas o elegir 'Abierto a recomendaciones'.",
  },
  7: {
    tema: "Presupuesto de inversión",
    objetivoPregunta:
      "Confirmar su rango real de presupuesto ajustado al inventario de Brickhouse.",
    fallbackReaccion: (ultima) =>
      ultima.includes("Abierto")
        ? "Genial: cruzaremos las zonas con mejor equilibrio entre precio, conectividad y plusvalía."
        : `Muy buena elección de zona (${ultima}): tenemos desarrollos activos ahí que vale la pena analizar.`,
    fallbackPregunta: () =>
      "Para mostrarte únicamente opciones alcanzables y reales, ¿en qué rango de presupuesto te sientes cómodo?",
    fallbackSubtitulo: () =>
      "Rangos calibrados directamente a los precios vigentes de nuestro inventario.",
  },
  8: {
    tema: "Recámaras",
    objetivoPregunta:
      "Definir el número de recámaras ideal según si va a vivir ahí o invertir.",
    fallbackReaccion: (ultima) =>
      `Con un presupuesto de ${ultima} ya tenemos un filtro muy sólido de opciones reales.`,
    fallbackPregunta: (r) =>
      r.objetivo?.includes("rentas")
        ? "Pensando en máxima ocupación y liquidez de renta, ¿cuántas recámaras prefieres evaluar?"
        : "Pensando en tu estilo de vida y proyección a futuro, ¿cuántas recámaras necesitas realmente?",
    fallbackSubtitulo: () =>
      "Filtraremos solo los desarrollos que ofrecen esa distribución.",
  },
  9: {
    tema: "Estacionamiento",
    objetivoPregunta:
      "Confirmar cuántos cajones de estacionamiento requiere.",
    fallbackReaccion: (ultima) =>
      `Anotado (${ultima.toLowerCase()}): afinamos aún más las tipologías disponibles.`,
    fallbackPregunta: () =>
      "¿Cuántos cajones de estacionamiento necesitas para tu comodidad o la de tus futuros inquilinos?",
    fallbackSubtitulo: () =>
      "Verificamos la asignación real de cajones de cada desarrollo.",
  },
  10: {
    tema: "Forma de pago / Precalificación financiera",
    objetivoPregunta:
      "Conocer si comprará con recurso propio (contado), crédito hipotecario preaprobado, crédito con asesoría o esquema mixto (recurso propio y crédito). Brickhouse NO ofrece financiamiento directo.",
    fallbackReaccion: () =>
      "Ya casi terminamos tu radiografía patrimonial; solo nos falta alinear la parte financiera.",
    fallbackPregunta: () =>
      "¿Cómo planeas estructurar la compra para recomendarte esquemas de pago compatibles?",
    fallbackSubtitulo: () =>
      "Te indicaremos si conviene recurso propio, crédito bancario/Infonavit o un esquema mixto.",
  },
  11: {
    tema: "Validación de datos: nombre completo y correo electrónico",
    objetivoPregunta:
      "Pedir su nombre completo y correo electrónico indispensable para enviarle de inmediato su diagnóstico personalizado con sus 3 propuestas.",
    fallbackReaccion: (ultima) =>
      `Perfecto: consideraré "${ultima.toLowerCase()}" en tu estrategia financiera y en tus 3 propiedades seleccionadas.`,
    fallbackPregunta: () =>
      "¡Listo! Para enviarte de inmediato tu Diagnóstico Brickhouse con las 3 propuestas, compárteme tu nombre completo y tu correo.",
    fallbackSubtitulo: () =>
      "Verás el resultado aquí mismo y recibirás una copia completa en tu correo al instante.",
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

    const fallback: ConversacionTurnoResponse = {
      reaccion: meta.fallbackReaccion(ultima, respuestas),
      pregunta: meta.fallbackPregunta(respuestas),
      subtitulo: meta.fallbackSubtitulo(respuestas),
      ai_powered: false,
    };

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(fallback, { status: 200 });
    }

    try {
      const ai = new GoogleGenAI({ apiKey });

      const prompt = `Eres el Asesor Patrimonial IA de Brickhouse (Guadalajara, México). Estás teniendo una conversación consultiva 1 a 1 con un cliente para diagnosticar sus necesidades reales (metodología DNC: descubrir qué quiere proteger, mejorar o resolver antes de recomendar propiedades).

RESPUESTAS DEL CLIENTE HASTA ESTE MOMENTO:
${JSON.stringify(respuestas, null, 2)}

LO QUE ACABA DE RESPONDER EN ESTE INSTANTE:
"${ultima}"

SIGUIENTE TEMA QUE DEBES PREGUNTAR AHORA:
- Tema: ${meta.tema}
- Objetivo de la pregunta: ${meta.objetivoPregunta}

INSTRUCCIONES:
1. "reaccion": Reacciona de forma natural, cálida, inteligente y breve (1 a 2 frases, máx. 26 palabras) a LO QUE ACABA DE RESPONDER, conectándolo con su meta anterior si ya respondió más de una pregunta. Que se sienta 100% personalizado y humano, nunca robótico ni repetitivo.
2. "pregunta": Formula la siguiente pregunta sobre "${meta.tema}" adaptando las palabras específicamente al contexto y objetivo de este cliente (máx. 22 palabras, clara y directa).
3. "subtitulo": Una micro-nota útil de 1 línea (máx. 14 palabras) explicando para qué sirve esta respuesta.
4. Español de México, tono consultivo premium. NUNCA menciones nombres de desarrollos ni inventes precios todavía.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: {
          temperature: 0.65,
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
