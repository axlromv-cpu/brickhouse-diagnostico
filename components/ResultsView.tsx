"use client";

import { motion } from "framer-motion";
import {
  Compass,
  Landmark,
  MailCheck,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import { useEffect, useRef } from "react";
import PropertyCard from "@/components/PropertyCard";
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
        value: respuestas.presupuestoMin > 0 ? respuestas.presupuestoMin : undefined,
      });
    }
  }, [respuestas.objetivo, respuestas.presupuestoMin]);

  const zonasTexto =
    respuestas.zonas.length > 0
      ? respuestas.zonas.join(", ")
      : "Abierto a recomendaciones";

  const { analisis_necesidades } = diagnostico;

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
                Enviamos copia con tus 3 propuestas a {respuestas.correo}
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
                Análisis Patrimonial Personalizado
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
                Presupuesto:{" "}
                <strong className="text-amber-300">
                  {respuestas.presupuestoLabel}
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

        {/* Recommended Properties List */}
        <div className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="text-lg font-bold text-white sm:text-xl">
                Tus {diagnostico.recomendaciones.length} mejores soluciones reales
              </h2>
              <p className="text-xs text-slate-400 sm:text-sm">
                Puedes agendar cita o solicitar el brochure oficial directo por
                WhatsApp en los desarrollos que cuenten con ficha descargable.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {diagnostico.recomendaciones.map((item, idx) => (
              <motion.div
                key={item.propiedad.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
              >
                <PropertyCard
                  item={item}
                  rank={idx + 1}
                  respuestas={respuestas}
                />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Footer note & restart */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 text-center space-y-3">
          <p className="text-xs leading-relaxed text-slate-400">
            Precios, disponibilidad y promociones sujetos a validación directa
            en sala de ventas o cita con tu asesor patrimonial Brickhouse.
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
