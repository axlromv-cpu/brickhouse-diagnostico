import type { EstimacionFinanciera, FormaPago } from "@/lib/types";

/**
 * Porcentaje aproximado de gastos de escrituración, impuestos, derechos y avalúo
 * sobre el costo del departamento en Jalisco / México (~9%).
 */
export const PORCENTAJE_GASTOS_ESCRITURACION = 0.09;

/**
 * Factor mensual referencial de crédito hipotecario en México a 20 años
 * (tasa promedio ~10.5% anual + seguros de vida/daños ≈ $10,500 MXN por cada $1,000,000 de crédito).
 */
const FACTOR_MENSUAL_POR_PESO = 0.0105;

/**
 * Relación ingreso neto mensual comprobable vs. mensualidad estándar en banca mexicana (~3:1).
 */
const MULTIPLICADOR_INGRESO_BANCO = 3;

export function calcularPresupuestoConGastos(precioDepartamento: number): number {
  return Math.round(
    Math.max(0, precioDepartamento) * (1 + PORCENTAJE_GASTOS_ESCRITURACION)
  );
}

export function calcularValorNetoInmueble(presupuestoTotal: number): number {
  return Math.round(
    Math.max(0, presupuestoTotal) / (1 + PORCENTAJE_GASTOS_ESCRITURACION)
  );
}

export function calcularEstimacionFinanciera(
  presupuestoTotal: number,
  formaPago: FormaPago
): EstimacionFinanciera {
  const presupuestoLimpio = Math.max(0, Math.round(presupuestoTotal));
  const valorMaximoInmueble = calcularValorNetoInmueble(presupuestoLimpio);
  const gastosEstimados = Math.max(0, presupuestoLimpio - valorMaximoInmueble);

  const requiereCredito = formaPago !== "Recurso propio";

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
    gastosEstimados,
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
