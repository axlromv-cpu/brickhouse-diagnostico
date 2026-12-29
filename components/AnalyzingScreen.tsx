"use client";

import { motion } from "framer-motion";
import { Building2, Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";

const PHASES = [
  "Evaluando tu objetivo patrimonial y horizonte de decisión...",
  "Cruzando tu presupuesto y zona contra inventario real disponible...",
  "Calculando puntaje de compatibilidad y beneficios clave...",
  "Preparando tu diagnóstico personalizado Brickhouse...",
];

interface AnalyzingScreenProps {
  nombre: string;
}

export default function AnalyzingScreen({ nombre }: AnalyzingScreenProps) {
  const [activePhase, setActivePhase] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActivePhase((prev) => (prev < PHASES.length - 1 ? prev + 1 : prev));
    }, 950);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-xl flex-col items-center justify-center px-5 py-12 text-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.35 }}
        className="w-full space-y-8"
      >
        {/* Animated radar icon */}
        <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-amber-500/30 animate-ping" />
          <span className="absolute inset-2 rounded-full border border-amber-400/50 animate-pulse" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 shadow-glow">
            <Building2 className="h-8 w-8" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            Procesando diagnóstico
          </div>
          <h2 className="font-serif text-2xl font-semibold text-white sm:text-3xl">
            Analizando tu perfil y cruzando inventario, {nombre}...
          </h2>
        </div>

        {/* Step checklist */}
        <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-slate-800/90 bg-slate-900/60 p-5 text-left backdrop-blur-md">
          {PHASES.map((label, idx) => {
            const done = idx < activePhase;
            const current = idx === activePhase;
            return (
              <div
                key={label}
                className={`flex items-start gap-3 text-sm transition-opacity duration-300 ${
                  idx > activePhase ? "opacity-35" : "opacity-100"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${
                    done
                      ? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
                      : current
                        ? "border-amber-400 bg-amber-500/20 text-amber-300 animate-pulse"
                        : "border-slate-700 bg-slate-800 text-slate-500"
                  }`}
                >
                  {done ? (
                    <Check className="h-3 w-3 stroke-[3]" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                </span>
                <span
                  className={
                    current
                      ? "font-medium text-slate-100"
                      : done
                        ? "text-slate-300"
                        : "text-slate-500"
                  }
                >
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
