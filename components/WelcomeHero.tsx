"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Home,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

interface WelcomeHeroProps {
  totalDesarrollos: number;
  onStart: () => void;
}

export default function WelcomeHero({
  totalDesarrollos,
  onStart,
}: WelcomeHeroProps) {
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-2xl flex-col justify-center px-5 py-10 sm:px-6 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="space-y-7"
      >
        {/* Eyebrow pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-amber-300">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          Diagnóstico Patrimonial Brickhouse
        </div>

        {/* Problem -> Solution Editorial Headline */}
        <div className="space-y-4">
          <h1 className="font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-white sm:text-5xl">
            Deja de buscar a ciegas: descubre en{" "}
            <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-orange-500 bg-clip-text text-transparent">
              60 segundos
            </span>{" "}
            la propiedad que resuelve tu meta real.
          </h1>

          <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
            Ya sea que busques{" "}
            <span className="font-semibold text-slate-100">
              dejar de pagar renta, construir tu propio patrimonio o hacer una
              inversión rentable
            </span>
            , analizamos tu situación real y cruzamos solo desarrollos
            verificados en preventa o entrega inmediata.
          </p>
        </div>

        {/* 3 Problem-Solution Pillars */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-800/90 bg-slate-900/60 px-3.5 py-3 text-xs font-medium text-slate-200">
            <Home className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Dejar de rentar y tener lo tuyo</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-800/90 bg-slate-900/60 px-3.5 py-3 text-xs font-medium text-slate-200">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Generar patrimonio seguro</span>
          </div>
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-800/90 bg-slate-900/60 px-3.5 py-3 text-xs font-medium text-slate-200">
            <TrendingUp className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Invertir con plusvalía o renta</span>
          </div>
        </div>

        {/* Primary High-Contrast CTA */}
        <div className="pt-1">
          <button
            type="button"
            onClick={onStart}
            className="group relative flex w-full items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-7 py-5 text-base font-bold text-slate-950 shadow-glow transition-all hover:brightness-110 active:scale-[0.98] sm:w-auto sm:min-w-[320px] sm:text-lg"
          >
            <span>Iniciar mi diagnóstico gratuito</span>
            <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
          </button>
          <p className="mt-3 text-xs text-slate-400">
            100% gratuito · Análisis personalizado + opciones reales verificadas
          </p>
        </div>

        {/* Trust strip */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-6 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <Clock className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Toma menos de 1 minuto</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-400" />
            <span>+{totalDesarrollos} desarrollos activos</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-amber-400" />
            <span>Precios y fichas verificadas</span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
