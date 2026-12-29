"use client";

import { ArrowLeft, Building2 } from "lucide-react";

interface BrandHeaderProps {
  showProgress?: boolean;
  currentStep?: number;
  totalSteps?: number;
  onBack?: () => void;
  canGoBack?: boolean;
}

export default function BrandHeader({
  showProgress = false,
  currentStep = 0,
  totalSteps = 9,
  onBack,
  canGoBack = false,
}: BrandHeaderProps) {
  const progressPercent =
    totalSteps > 0 ? Math.min(100, Math.round((currentStep / totalSteps) * 100)) : 0;

  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/70">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {canGoBack && onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Volver al paso anterior"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:border-amber-500/50 hover:text-amber-300 active:scale-95 transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Atrás</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 text-slate-950 shadow-glow">
                <Building2 className="h-5 w-5 stroke-[2.2]" />
              </span>
              <div className="leading-tight">
                <span className="block text-sm font-bold tracking-[0.22em] text-slate-50">
                  BRICKHOUSE
                </span>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-amber-400/90">
                  Patrimonio Inmobiliario
                </span>
              </div>
            </div>
          )}
        </div>

        {showProgress ? (
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold tracking-wider text-slate-400">
              Paso{" "}
              <span className="text-amber-400">
                {currentStep}/{totalSteps}
              </span>
            </span>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[11px] font-medium text-amber-300">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
            Guadalajara · Inventario Verificado
          </div>
        )}
      </div>

      {showProgress ? (
        <div className="w-full h-1 bg-slate-900 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 transition-all duration-300 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      ) : null}
    </header>
  );
}
