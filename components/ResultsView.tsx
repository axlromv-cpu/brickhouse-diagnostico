"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowDownUp,
  Calculator,
  Compass,
  Crown,
  Landmark,
  MailCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { useEffect, useRef } from "react";
import PropertyCard from "@/components/PropertyCard";
import { formatearPrecioMXN } from "@/lib/inventario";
import { trackLead } from "@/lib/pixel";
import type { DiagnosticoResponse, RespuestasDNC } from "@/lib/types";

interface ResultsViewProps {
  diagnostico: DiagnosticoResponse;
  respuestas: RespuestasDNC;
  onReset: () => void;
}

export default function ResultsView({
  diagnostico,
  respuestas,
  onReset,
}: ResultsViewProps) {
  const leadTracked = useRef(false);

  useEffect(() => {
    if (!leadTracked.current) {
      leadTracked.current = true;
      trackLead({
        content_name: `Diagnostico Brickhouse - ${respuestas.objetivo}`,
        currency: "MXN",
        value:
          respuestas.presupuestoTotal > 0
            ? respuestas.presupuestoTotal
            : undefined,
      });
    }
  }, [respuestas.objetivo, respuestas.presupuestoTotal]);

  const zonasTexto =
    respuestas.zonas.length > 0
      ? respuestas.zonas.join(", ")
      : "Abierto a recomendaciones";

  const {
    analisis_necesidades,
    estimacion_financiera: fin,
    mejor_opcion,
    otras_opciones,
    recomendaciones,
  } = diagnostico;

  return (
    <section className="mx-auto max-w-3xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="space-y-8"
      >
        {/* Personalized Header */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Evaluamos {diagnostico.total_evaluadas} desarrollos reales para tu meta
            </div>
            {diagnostico.email_status === "sent" ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-200">
                <MailCheck className="h-3.5 w-3.5 text-amber-400" />
                Enviamos copia con tus propuestas a {respuestas.correo}
              </div>
            ) : null}
          </div>
          <h1 className="font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
            Hola{" "}
            <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent">
              {respuestas.nombre.split(/\s+/)[0] || respuestas.nombre}
            </span>
            , este es tu Diagnóstico Brickhouse
          </h1>
        </div>

        {/* Highlighted AI Executive Profile Summary + Deep Needs Analysis */}
        <div className="rounded-3xl p-[1px] gold-shimmer-border shadow-glow">
          <div className="space-y-5 rounded-[23px] bg-slate-950/95 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-400">
                <Sparkles className="h-4 w-4" />
                Diagnóstico Patrimonial y Financiero
              </span>
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-amber-500/40 hover:text-amber-300 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Rehacer
              </button>
            </div>

            <p className="text-sm leading-relaxed text-slate-100 sm:text-base">
              {diagnostico.resumen_perfil}
            </p>

            {/* 3 Exhaustive Consultative Pillars */}
            {analisis_necesidades ? (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    <Target className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    Qué priorizar
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {analisis_necesidades.que_necesitas_priorizar}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                    <Landmark className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    Estrategia financiera
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {analisis_necesidades.estrategia_financiera}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    <Compass className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    Tu siguiente paso
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {analisis_necesidades.siguiente_paso_recomendado}
                  </p>
                </div>
              </div>
            ) : null}

            {/* Real Budget & Income Estimation Box */}
            {fin ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
                    <Calculator className="h-4 w-4 text-amber-400" />
                    Radiografía Financiera de tu Presupuesto
                  </span>
                  <span className="rounded-full border border-slate-700 bg-slate-950 px-2.5 py-0.5 text-[11px] text-slate-300">
                    {fin.formaPago}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                      Presupuesto total
                    </span>
                    <strong className="text-base font-extrabold text-white">
                      {formatearPrecioMXN(fin.presupuestoTotal)}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                      Gastos de cierre GDL (~
                      {(fin.porcentajeGastos * 100).toFixed(1).replace(".0", "")}
                      %)
                    </span>
                    <strong className="text-base font-extrabold text-amber-300">
                      {formatearPrecioMXN(fin.gastosEstimados)}
                    </strong>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-400">
                      Neto sugerido depto
                    </span>
                    <strong className="text-base font-extrabold text-emerald-300">
                      {formatearPrecioMXN(fin.valorMaximoInmueble)}
                    </strong>
                  </div>
                </div>

                {/* Desglose real de gastos de cierre en Guadalajara/ZMG */}
                {fin.desgloseGastos && fin.desgloseGastos.length > 0 ? (
                  <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3.5 space-y-2">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Desglose estimado de gastos de cierre en Guadalajara / Zapopan
                    </span>
                    <div className="space-y-1.5">
                      {fin.desgloseGastos.map((g) => (
                        <div
                          key={g.concepto}
                          className="flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="text-slate-300">
                            {g.concepto}{" "}
                            <span className="text-slate-500">
                              ({g.porcentajeTexto})
                            </span>
                          </span>
                          <strong className="shrink-0 text-slate-100">
                            {formatearPrecioMXN(g.montoEstimado)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {fin.requiereCredito ? (
                  <>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="rounded-xl border border-amber-500/25 bg-slate-950/90 p-3 space-y-0.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          Crédito por {formatearPrecioMXN(fin.montoCreditoTotal)}
                        </span>
                        <span className="block text-xs text-slate-300">
                          Ingreso mensual neto est.:{" "}
                          <strong className="text-emerald-300">
                            {formatearPrecioMXN(fin.ingresoMensualCreditoTotal)}
                            /mes
                          </strong>
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          Mensualidad aprox.:{" "}
                          {formatearPrecioMXN(fin.mensualidadCreditoTotal)}/mes
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-0.5">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Con 15% enganche (crédito{" "}
                          {formatearPrecioMXN(fin.montoCreditoConEnganche)})
                        </span>
                        <span className="block text-xs text-slate-300">
                          Ingreso mensual neto est.:{" "}
                          <strong className="text-amber-300">
                            {formatearPrecioMXN(fin.ingresoMensualConEnganche)}
                            /mes
                          </strong>
                        </span>
                        <span className="block text-[11px] text-slate-400">
                          Mensualidad aprox.:{" "}
                          {formatearPrecioMXN(fin.mensualidadConEnganche)}/mes
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-100">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <span>
                        <strong>Importante:</strong> {fin.notaCargaCrediticia}
                      </span>
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}

            {/* Compact DNC Summary Pills */}
            <div className="flex flex-wrap gap-2 border-t border-slate-800/80 pt-3 text-[11px] text-slate-300">
              <span className="rounded-full bg-slate-900 px-2.5 py-1 border border-slate-800">
                Meta: <strong className="text-white">{respuestas.objetivo}</strong>
              </span>
              <span className="rounded-full bg-slate-900 px-2.5 py-1 border border-slate-800">
                No negociable:{" "}
                <strong className="text-amber-300">
                  {respuestas.noNegociable}
                </strong>
              </span>
              <span className="rounded-full bg-slate-900 px-2.5 py-1 border border-slate-800">
                Modalidad:{" "}
                <strong className="text-white">{respuestas.modalidad}</strong>
              </span>
              <span className="rounded-full bg-slate-900 px-2.5 py-1 border border-slate-800">
                Zona: <strong className="text-white">{zonasTexto}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Quick Comparative Price Strip (Ordered Lowest -> Highest Price) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200">
              <ArrowDownUp className="h-3.5 w-3.5 text-amber-400" />
              Comparativa rápida (de menor a mayor precio)
            </span>
            <span className="text-[11px] text-slate-400">
              Toca para ir a la ficha
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {recomendaciones.map((item) => (
              <a
                key={`strip-${item.propiedad.id}`}
                href={`#prop-${item.propiedad.id}`}
                className={`flex flex-col justify-between rounded-xl border p-3 transition-all hover:border-amber-400/60 ${
                  item.es_mejor_opcion
                    ? "border-amber-400/70 bg-amber-500/10"
                    : "border-slate-800 bg-slate-950/70"
                }`}
              >
                <div className="space-y-1">
                  {item.es_mejor_opcion ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-950">
                      <Crown className="h-3 w-3" />
                      Mejor opción
                    </span>
                  ) : (
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Alternativa
                    </span>
                  )}
                  <span className="block truncate text-sm font-bold text-white">
                    {item.propiedad.nombre}
                  </span>
                </div>
                <span className="mt-2 block text-sm font-extrabold text-amber-400">
                  {formatearPrecioMXN(item.propiedad.precio_desde)}
                </span>
              </a>
            ))}
          </div>
        </div>

        {/* #1 SPOTLIGHT: LA MEJOR OPCIÓN RECOMENDADA */}
        <div className="space-y-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-amber-400">
              <Crown className="h-4 w-4" />
              Recomendación Principal
            </div>
            <h2 className="text-lg font-bold text-white sm:text-xl">
              Tu Mejor Opción según todo tu diagnóstico
            </h2>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <PropertyCard
              item={mejor_opcion}
              rank={1}
              respuestas={respuestas}
            />
          </motion.div>
        </div>

        {/* COMPLEMENTARY OPTIONS (ORDERED LOWEST TO HIGHEST PRICE) */}
        {otras_opciones.length > 0 ? (
          <div className="space-y-4 pt-2">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white sm:text-xl">
                Otras opciones compatibles (de menor a mayor precio)
              </h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                También se adaptan a tu perfil financiero y zona; ordenadas del
                precio más accesible al más alto para que compares con claridad.
              </p>
            </div>

            <div className="space-y-6">
              {otras_opciones.map((item, idx) => (
                <motion.div
                  key={item.propiedad.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: (idx + 1) * 0.1 }}
                >
                  <PropertyCard
                    item={item}
                    rank={idx + 2}
                    respuestas={respuestas}
                  />
                </motion.div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Footer note & restart */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 text-center space-y-3">
          <p className="text-xs leading-relaxed text-slate-400">
            Precios, disponibilidad, simulaciones hipotecarias y promociones
            sujetos a validación directa en cita con tu asesor patrimonial
            Brickhouse.
          </p>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400 hover:text-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Probar con otro presupuesto o zona
          </button>
        </div>
      </motion.div>
    </section>
  );
}
