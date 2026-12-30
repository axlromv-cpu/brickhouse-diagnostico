import { formatearPrecioMXN } from "@/lib/inventario";
import type {
  AnalisisNecesidadesIA,
  EstimacionFinanciera,
  PropiedadRecomendada,
  RespuestasDNC,
} from "@/lib/types";
import {
  construirUrlWhatsApp,
  construirUrlWhatsAppBrochure,
} from "@/lib/whatsapp";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderCardHtml(
  item: PropiedadRecomendada,
  respuestas: RespuestasDNC,
  labelBadge: string
): string {
  const p = item.propiedad;
  const precio = formatearPrecioMXN(p.precio_desde);
  const modalidad =
    p.modalidad === "POR_CONFIRMAR" ? "Por confirmar" : p.modalidad;
  const entrega =
    p.fecha_entrega === "POR_CONFIRMAR" ? "Por confirmar" : p.fecha_entrega;
  const recamaras =
    p.recamaras === "POR_CONFIRMAR" ? "Por confirmar" : `${p.recamaras} rec.`;
  const estacionamientos =
    p.estacionamientos === "POR_CONFIRMAR"
      ? "Por confirmar"
      : `${p.estacionamientos} cajón(es)`;

  const waCita = construirUrlWhatsApp(p, respuestas);
  const waBrochure = p.tiene_brochure
    ? construirUrlWhatsAppBrochure(p, respuestas)
    : null;

  const isTop = item.es_mejor_opcion;
  const borderStyle = isTop
    ? "2px solid #f59e0b"
    : "1px solid #1e293b";

  const badgesHtml = item.matchBadges
    .map(
      (b) =>
        `<span style="display:inline-block;margin:0 6px 6px 0;padding:4px 10px;border-radius:999px;background-color:#064e3b;border:1px solid #10b981;color:#a7f3d0;font-size:11px;font-weight:600;">${escapeHtml(b)}</span>`
    )
    .join("");

  const beneficiosHtml = item.beneficios_clave
    .map(
      (ben) =>
        `<li style="margin:0 0 6px 0;color:#cbd5e1;font-size:13px;line-height:1.5;">${escapeHtml(ben)}</li>`
    )
    .join("");

  return `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 20px 0;background-color:#0f172a;border:${borderStyle};border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:22px 24px;">
          <div style="margin:0 0 10px 0;">
            <span style="display:inline-block;padding:4px 11px;border-radius:999px;background-color:${isTop ? "#f59e0b" : "#334155"};color:${isTop ? "#020617" : "#f8fafc"};font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(labelBadge)} · ${item.matchScore}% Match</span>
            <span style="display:inline-block;margin-left:6px;padding:4px 10px;border-radius:999px;background-color:#1e293b;color:#f8fafc;font-size:11px;font-weight:600;">${escapeHtml(modalidad)} · ${escapeHtml(entrega)}</span>
          </div>

          <h2 style="margin:0 0 4px 0;color:#ffffff;font-size:22px;line-height:1.25;font-family:Georgia,'Times New Roman',serif;">${escapeHtml(p.nombre)}</h2>
          <p style="margin:0 0 12px 0;color:#94a3b8;font-size:13px;">📍 ${escapeHtml(p.zona)}</p>

          ${
            isTop && item.razon_mejor_opcion
              ? `<div style="margin:0 0 14px 0;padding:12px 14px;background-color:#1c1917;border-left:3px solid #f59e0b;border-radius:8px;">
                  <strong style="display:block;color:#fbbf24;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">★ Por qué es tu opción más recomendable</strong>
                  <span style="color:#fef3c7;font-size:13px;line-height:1.5;">${escapeHtml(item.razon_mejor_opcion)}</span>
                </div>`
              : ""
          }

          <div style="margin:0 0 14px 0;padding:12px 14px;background-color:#020617;border:1px solid #334155;border-radius:12px;">
            <span style="display:block;color:#94a3b8;font-size:10px;text-transform:uppercase;letter-spacing:0.12em;">Precio desde</span>
            <span style="display:block;color:#fbbf24;font-size:20px;font-weight:800;">${escapeHtml(precio)}</span>
            <span style="display:block;margin-top:6px;color:#cbd5e1;font-size:12px;">Recámaras: <strong>${escapeHtml(recamaras)}</strong> &nbsp;|&nbsp; Estacionamiento: <strong>${escapeHtml(estacionamientos)}</strong></span>
          </div>

          ${badgesHtml ? `<div style="margin:0 0 14px 0;">${badgesHtml}</div>` : ""}

          <p style="margin:0 0 10px 0;color:#e2e8f0;font-size:14px;line-height:1.6;">${escapeHtml(item.por_que_encaja)}</p>

          <ul style="margin:0 0 18px 0;padding-left:18px;">
            ${beneficiosHtml}
          </ul>

          <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
            <tr>
              <td align="center" style="border-radius:12px;background-color:#10b981;">
                <a href="${waCita}" target="_blank" rel="noopener noreferrer" style="display:block;padding:14px 18px;color:#020617;font-size:14px;font-weight:700;text-decoration:none;text-align:center;">
                  Agendar cita y checar disponibilidad por WhatsApp
                </a>
              </td>
            </tr>
            ${
              waBrochure
                ? `<tr><td height="10"></td></tr>
            <tr>
              <td align="center" style="border-radius:12px;border:1px solid #f59e0b;background-color:#1c1917;">
                <a href="${waBrochure}" target="_blank" rel="noopener noreferrer" style="display:block;padding:12px 18px;color:#fde68a;font-size:13px;font-weight:700;text-decoration:none;text-align:center;">
                  Obtener brochure oficial por WhatsApp
                </a>
              </td>
            </tr>`
                : ""
            }
          </table>
        </td>
      </tr>
    </table>
  `;
}

function buildDiagnosticoEmailHtml(params: {
  respuestas: RespuestasDNC;
  resumen_perfil: string;
  analisis_necesidades: AnalisisNecesidadesIA;
  estimacion_financiera: EstimacionFinanciera;
  mejor_opcion: PropiedadRecomendada;
  otras_opciones: PropiedadRecomendada[];
}): string {
  const {
    respuestas,
    resumen_perfil,
    analisis_necesidades,
    estimacion_financiera,
    mejor_opcion,
    otras_opciones,
  } = params;

  const primerNombre = respuestas.nombre.split(/\s+/)[0] || respuestas.nombre;
  const totalOpciones = 1 + otras_opciones.length;

  const fin = estimacion_financiera;
  const pctLabel = `${(fin.porcentajeGastos * 100).toFixed(1).replace(".0", "")}%`;
  const desgloseHtml = fin.desgloseGastos
    .map(
      (g) =>
        `<li style="margin:0 0 4px 0;color:#cbd5e1;font-size:12px;line-height:1.45;">${escapeHtml(g.concepto)} (${escapeHtml(g.porcentajeTexto)}): <strong style="color:#f8fafc;">${escapeHtml(formatearPrecioMXN(g.montoEstimado))}</strong></li>`
    )
    .join("");

  const financialHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin:0 0 22px 0;background-color:#0b1224;border:1px solid #334155;border-radius:16px;">
      <tr>
        <td style="padding:20px 22px;">
          <p style="margin:0 0 10px 0;color:#fbbf24;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">Análisis Financiero y Gastos de Cierre en Guadalajara / ZMG</p>
          <p style="margin:0 0 8px 0;color:#e2e8f0;font-size:13px;line-height:1.5;">
            Presupuesto total capturado: <strong style="color:#ffffff;">${escapeHtml(formatearPrecioMXN(fin.presupuestoTotal))}</strong><br/>
            Gastos totales de cierre estimados (~${pctLabel} sobre valor del depto): <strong style="color:#fbbf24;">${escapeHtml(formatearPrecioMXN(fin.gastosEstimados))}</strong><br/>
            Valor neto sugerido para departamento: <strong style="color:#34d399;">${escapeHtml(formatearPrecioMXN(fin.valorMaximoInmueble))}</strong><br/>
            Esquema seleccionado: <strong style="color:#ffffff;">${escapeHtml(fin.formaPago)}</strong>
          </p>
          <ul style="margin:8px 0 0 0;padding-left:18px;">
            ${desgloseHtml}
          </ul>
          ${
            fin.requiereCredito
              ? `<div style="margin:12px 0 0 0;padding:12px 14px;background-color:#020617;border:1px solid #475569;border-radius:12px;">
                  <strong style="display:block;color:#fbbf24;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;">Estimación de capacidad hipotecaria (referencia bancaria en México)</strong>
                  <p style="margin:0 0 6px 0;color:#e2e8f0;font-size:13px;line-height:1.5;">
                    • Para un crédito por <strong>${escapeHtml(formatearPrecioMXN(fin.montoCreditoTotal))}</strong>: mensualidad aprox. <strong>${escapeHtml(formatearPrecioMXN(fin.mensualidadCreditoTotal))}/mes</strong> → ingreso mensual neto estimado: <strong style="color:#34d399;">${escapeHtml(formatearPrecioMXN(fin.ingresoMensualCreditoTotal))}/mes</strong>.<br/>
                    • Dando 15% de enganche (crédito de <strong>${escapeHtml(formatearPrecioMXN(fin.montoCreditoConEnganche))}</strong>): mensualidad aprox. <strong>${escapeHtml(formatearPrecioMXN(fin.mensualidadConEnganche))}/mes</strong> → ingreso mensual estimado: <strong style="color:#34d399;">${escapeHtml(formatearPrecioMXN(fin.ingresoMensualConEnganche))}/mes</strong>.
                  </p>
                  <p style="margin:0;color:#fbbf24;font-size:11px;line-height:1.5;">⚠️ ${escapeHtml(fin.notaCargaCrediticia)}</p>
                </div>`
              : ""
          }
        </td>
      </tr>
    </table>
  `;

  const mejorCardHtml = renderCardHtml(
    mejor_opcion,
    respuestas,
    "★ LA MEJOR OPCIÓN PARA TI"
  );

  const otrasCardsHtml = otras_opciones
    .map((item, idx) =>
      renderCardHtml(item, respuestas, `Opción compatible #${idx + 2}`)
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="es-MX">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tu Diagnóstico Patrimonial Brickhouse</title>
</head>
<body style="margin:0;padding:0;background-color:#020617;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f8fafc;">
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#020617;padding:24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:620px;">
          <tr>
            <td style="padding:0 0 20px 0;text-align:left;">
              <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:#1e293b;border:1px solid #f59e0b;color:#fbbf24;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">
                BRICKHOUSE · DIAGNÓSTICO PATRIMONIAL Y FINANCIERO
              </span>
              <h1 style="margin:14px 0 8px 0;color:#ffffff;font-size:28px;line-height:1.2;font-family:Georgia,'Times New Roman',serif;">
                Hola ${escapeHtml(primerNombre)}, aquí tienes tus ${totalOpciones} propuestas personalizadas
              </h1>
              <p style="margin:0;color:#94a3b8;font-size:14px;line-height:1.5;">
                Preparado especialmente para <strong style="color:#f8fafc;">${escapeHtml(respuestas.nombre)}</strong> con inventario verificado en Guadalajara / ZMG.
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:0 0 20px 0;">
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background-color:#0b1224;border:1px solid #f59e0b;border-radius:16px;">
                <tr>
                  <td style="padding:20px 22px;">
                    <p style="margin:0 0 8px 0;color:#fbbf24;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">Tu Estrategia Patrimonial</p>
                    <p style="margin:0 0 14px 0;color:#f1f5f9;font-size:14px;line-height:1.65;">${escapeHtml(resumen_perfil)}</p>

                    <div style="margin:0 0 10px 0;padding:12px;background-color:#020617;border-radius:10px;border:1px solid #1e293b;">
                      <strong style="display:block;color:#fbbf24;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">Qué priorizar</strong>
                      <span style="color:#cbd5e1;font-size:13px;line-height:1.5;">${escapeHtml(analisis_necesidades.que_necesitas_priorizar)}</span>
                    </div>

                    <div style="margin:0 0 10px 0;padding:12px;background-color:#020617;border-radius:10px;border:1px solid #1e293b;">
                      <strong style="display:block;color:#fbbf24;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">Estrategia financiera</strong>
                      <span style="color:#cbd5e1;font-size:13px;line-height:1.5;">${escapeHtml(analisis_necesidades.estrategia_financiera)}</span>
                    </div>

                    <div style="padding:12px;background-color:#020617;border-radius:10px;border:1px solid #1e293b;">
                      <strong style="display:block;color:#34d399;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:4px;">Tu siguiente paso</strong>
                      <span style="color:#cbd5e1;font-size:13px;line-height:1.5;">${escapeHtml(analisis_necesidades.siguiente_paso_recomendado)}</span>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr><td>${financialHtml}</td></tr>

          <tr>
            <td style="padding:0 0 8px 0;">
              <p style="margin:0 0 10px 0;color:#fbbf24;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">★ Nuestra recomendación principal</p>
              ${mejorCardHtml}
            </td>
          </tr>

          ${
            otrasCardsHtml
              ? `<tr>
                  <td style="padding:6px 0 0 0;">
                    <p style="margin:0 0 10px 0;color:#94a3b8;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Otras opciones compatibles (ordenadas de menor a mayor precio)</p>
                    ${otrasCardsHtml}
                  </td>
                </tr>`
              : ""
          }

          <tr>
            <td style="padding:12px 4px 0 4px;text-align:center;color:#64748b;font-size:11px;line-height:1.6;">
              Precios, disponibilidad, simulaciones hipotecarias y promociones sujetos a validación directa en cita con tu asesor Brickhouse.<br/>
              Recibiste este correo porque solicitaste tu Diagnóstico Patrimonial en Brickhouse.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function enviarDiagnosticoPorCorreo(params: {
  respuestas: RespuestasDNC;
  resumen_perfil: string;
  analisis_necesidades: AnalisisNecesidadesIA;
  estimacion_financiera: EstimacionFinanciera;
  mejor_opcion: PropiedadRecomendada;
  otras_opciones: PropiedadRecomendada[];
}): Promise<"sent" | "not_configured" | "failed"> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    console.info(
      "[Brickhouse Email] RESEND_API_KEY no configurada; omitiendo envío de correo."
    );
    return "not_configured";
  }

  const from =
    process.env.EMAIL_FROM?.trim() ||
    "Brickhouse Diagnóstico <onboarding@resend.dev>";

  const primerNombre =
    params.respuestas.nombre.split(/\s+/)[0] || params.respuestas.nombre;
  const html = buildDiagnosticoEmailHtml(params);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.respuestas.correo],
        subject: `${primerNombre}, aquí está tu Diagnóstico Financiero y Patrimonial Brickhouse`,
        html,
      }),
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      console.error(
        `[Brickhouse Email] Error Resend (${res.status}):`,
        errText
      );
      return "failed";
    }

    return "sent";
  } catch (err) {
    console.error("[Brickhouse Email] Error al enviar correo:", err);
    return "failed";
  }
}
