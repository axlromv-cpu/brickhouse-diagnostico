import type { Propiedad, RespuestasDNC } from "@/lib/types";

function construirResumenDNC(respuestas: RespuestasDNC): string[] {
  const zonasResumen =
    respuestas.zonas.length > 0
      ? respuestas.zonas.join(", ")
      : "Abierto a recomendaciones";

  return [
    "📋 *Resumen de mi perfil patrimonial (DNC):*",
    `• Nombre completo: ${respuestas.nombre}`,
    `• Correo: ${respuestas.correo}`,
    `• Objetivo principal: ${respuestas.objetivo}`,
    `• No negociable (Triángulo DNC): ${respuestas.noNegociable}`,
    `• Reto / prioridad hoy: ${respuestas.retoPrincipal}`,
    `• Modalidad preferida: ${respuestas.modalidad}`,
    `• Urgencia: ${respuestas.urgencia}`,
    `• Zona de interés: ${zonasResumen}`,
    `• Presupuesto total (incl. gastos): ${respuestas.presupuestoLabel}`,
    `• Forma de pago: ${respuestas.formaPago}`,
    `• Recámaras: ${respuestas.recamaras}`,
    `• Estacionamientos: ${respuestas.estacionamientos}`,
  ];
}

function normalizarNumeroWhatsApp(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, "");
  if (!digits) return "";
  // Si el número viene a 10 dígitos (formato local de México, ej. 33XXXXXXXX), antepone lada 52
  if (digits.length === 10) {
    return `52${digits}`;
  }
  return digits;
}

function crearEnlaceWhatsApp(lines: string[]): string {
  const cleanNumber = normalizarNumeroWhatsApp(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? ""
  );
  const encodedMessage = encodeURIComponent(lines.join("\n"));

  if (cleanNumber) {
    return `https://wa.me/${cleanNumber}?text=${encodedMessage}`;
  }
  return `https://wa.me/?text=${encodedMessage}`;
}

export function construirUrlWhatsApp(
  propiedad: Propiedad,
  respuestas: RespuestasDNC
): string {
  const modalidadTexto =
    propiedad.modalidad === "POR_CONFIRMAR"
      ? "Por confirmar"
      : propiedad.modalidad;

  const lines = [
    `Hola, acabo de hacer mi diagnóstico en Brickhouse. Me interesa checar disponibilidad y agendar cita para: *${propiedad.nombre}* (${modalidadTexto} - ${propiedad.zona}).`,
    "",
    ...construirResumenDNC(respuestas),
  ];

  return crearEnlaceWhatsApp(lines);
}

export function construirUrlWhatsAppBrochure(
  propiedad: Propiedad,
  respuestas: RespuestasDNC
): string {
  const modalidadTexto =
    propiedad.modalidad === "POR_CONFIRMAR"
      ? "Por confirmar"
      : propiedad.modalidad;

  const lines = [
    `Hola, acabo de hacer mi diagnóstico en Brickhouse. Me llamó mucho la atención *${propiedad.nombre}* (${modalidadTexto} - ${propiedad.zona}) y me gustaría obtener el brochure completo.`,
    "",
    ...construirResumenDNC(respuestas),
  ];

  return crearEnlaceWhatsApp(lines);
}
