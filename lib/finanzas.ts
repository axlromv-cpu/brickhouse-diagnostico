import type {
  DesgloseGastoCierre,
  EstimacionFinanciera,
  FormaPago,
} from "@/lib/types";

/**
 * Porcentajes reales de gastos de cierre y escrituración en Guadalajara / Zapopan, Jalisco
 * sobre el valor del departamento (para no quedarse corto):
 * - Contado (Recurso propio): ~6.0% (rango real 5.0% - 6.2%)
 * - Con Crédito / Esquema Mixto: ~7.5% (rango real 6.0% - 7.8%, incluye apertura e inscripción hipotecaria)
 * - Base antes de conocer forma de pago: ~7.0%
 */
export const PORCENTAJE_GASTOS_BASE_GDL = 0.07;
export const PORCENTAJE_GASTOS_CONTADO_GDL = 0.06;
export const PORCENTAJE_GASTOS_CREDITO_GDL = 0.075;

/**
 * Factor mensual referencial de crédito hipotecario en México a 20 años
 * (tasa promedio ~10.5% anual + seguros de vida/daños ≈ $10,500 MXN por cada $1,000,000 de crédito).
 */
const FACTOR_MENSUAL_POR_PESO = 0.0105;

/**
 * Relación ingreso neto mensual comprobable vs. mensualidad estándar en banca mexicana (~3:1).
 */
const MULTIPLICADOR_INGRESO_BANCO = 3;

export function obtenerPorcentajeGastos(formaPago?: FormaPago): number {
  if (!formaPago) return PORCENTAJE_GASTOS_BASE_GDL;
  return formaPago === "Recurso propio"
    ? PORCENTAJE_GASTOS_CONTADO_GDL
    : PORCENTAJE_GASTOS_CREDITO_GDL;
}

export function calcularPresupuestoConGastos(
  precioDepartamento: number,
  formaPago?: FormaPago
): number {
  const pct = obtenerPorcentajeGastos(formaPago);
  return Math.round(Math.max(0, precioDepartamento) * (1 + pct));
}

export function calcularValorNetoInmueble(
  presupuestoTotal: number,
  formaPago?: FormaPago
): number {
  const pct = obtenerPorcentajeGastos(formaPago);
  return Math.round(Math.max(0, presupuestoTotal) / (1 + pct));
}

export function calcularEstimacionFinanciera(
  presupuestoTotal: number,
  formaPago: FormaPago
): EstimacionFinanciera {
  const presupuestoLimpio = Math.max(0, Math.round(presupuestoTotal));
  const requiereCredito = formaPago !== "Recurso propio";
  const porcentajeGastos = obtenerPorcentajeGastos(formaPago);
  const valorMaximoInmueble = calcularValorNetoInmueble(
    presupuestoLimpio,
    formaPago
  );
  const gastosEstimados = Math.max(0, presupuestoLimpio - valorMaximoInmueble);

  // Desglose realista en Guadalajara / Zapopan, Jalisco (suma exacta = gastosEstimados)
  const itp = Math.round(valorMaximoInmueble * 0.029);
  const notaria = Math.round(valorMaximoInmueble * 0.015);
  const rppcYCertificados = Math.round(valorMaximoInmueble * 0.007);
  const avaluo = Math.round(valorMaximoInmueble * 0.003);
  const gastosCredito = requiereCredito
    ? Math.round(valorMaximoInmueble * 0.015)
    : 0;
  const sumaParcial =
    itp + notaria + rppcYCertificados + avaluo + gastosCredito;
  const entregaYServicios = Math.max(0, gastosEstimados - sumaParcial);

  const desgloseGastos: DesgloseGastoCierre[] = [
    {
      concepto: "Impuesto sobre Transmisiones Patrimoniales (ITP Jalisco)",
      porcentajeTexto: "~2.9%",
      montoEstimado: itp,
    },
    {
      concepto: "Honorarios notariales + 16% IVA (arancel Jalisco)",
      porcentajeTexto: "~1.5%",
      montoEstimado: notaria,
    },
    {
      concepto: "Registro Público (RPPC), libertad de gravamen y constancias",
      porcentajeTexto: "~0.7%",
      montoEstimado: rppcYCertificados,
    },
    {
      concepto: "Avalúo comercial / catastral" + (requiereCredito ? " y bancario" : ""),
      porcentajeTexto: "~0.3%",
      montoEstimado: avaluo,
    },
    ...(requiereCredito
      ? [
          {
            concepto:
              "Comisión por apertura bancaria, estudio e inscripción de hipoteca",
            porcentajeTexto: "~1.5%",
            montoEstimado: gastosCredito,
          },
        ]
      : []),
    {
      concepto: "Fondo inicial de condominio y contratos (CFE, SIAPA, gas)",
      porcentajeTexto: "~0.6%",
      montoEstimado: entregaYServicios,
    },
  ];

  // Escenario A: Crédito por el monto total capturado por el cliente
  const montoCreditoTotal = requiereCredito ? presupuestoLimpio : 0;
  const mensualidadCreditoTotal = Math.round(
    montoCreditoTotal * FACTOR_MENSUAL_POR_PESO
  );
  const ingresoMensualCreditoTotal = Math.round(
    mensualidadCreditoTotal * MULTIPLICADOR_INGRESO_BANCO
  );

  // Escenario B: Esquema habitual dando 15% de enganche sobre el valor del inmueble (85% financiado)
  const engancheSugerido15 = Math.round(valorMaximoInmueble * 0.15);
  const montoCreditoConEnganche = requiereCredito
    ? Math.max(0, valorMaximoInmueble - engancheSugerido15)
    : 0;
  const mensualidadConEnganche = Math.round(
    montoCreditoConEnganche * FACTOR_MENSUAL_POR_PESO
  );
  const ingresoMensualConEnganche = Math.round(
    mensualidadConEnganche * MULTIPLICADOR_INGRESO_BANCO
  );

  const notaCargaCrediticia =
    "Estimación referencial calculada a 20 años (~10.5% anual + seguros) SIN contar tu carga crediticia actual (tarjetas de crédito, crédito automotriz, préstamos personales u otras deudas vigentes), la cual reduce tu capacidad real de financiamiento ante el banco.";

  return {
    presupuestoTotal: presupuestoLimpio,
    porcentajeGastos,
    gastosEstimados,
    desgloseGastos,
    valorMaximoInmueble,
    formaPago,
    requiereCredito,
    montoCreditoTotal,
    mensualidadCreditoTotal,
    ingresoMensualCreditoTotal,
    engancheSugerido15,
    montoCreditoConEnganche,
    mensualidadConEnganche,
    ingresoMensualConEnganche,
    notaCargaCrediticia,
  };
}
