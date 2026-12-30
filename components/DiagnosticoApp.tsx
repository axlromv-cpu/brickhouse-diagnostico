"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BedDouble,
  Building,
  Building2,
  Calculator,
  CalendarClock,
  Car,
  Check,
  Compass,
  HelpCircle,
  Home,
  KeyRound,
  Landmark,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import AnalyzingScreen from "@/components/AnalyzingScreen";
import BrandHeader from "@/components/BrandHeader";
import ResultsView from "@/components/ResultsView";
import WelcomeHero from "@/components/WelcomeHero";
import { calcularValorNetoInmueble } from "@/lib/finanzas";
import { formatearPrecioMXN } from "@/lib/inventario";
import type {
  ConversacionTurnoResponse,
  DiagnosticoResponse,
  EstimacionFinanciera,
  RespuestasDNC,
} from "@/lib/types";

type ScreenPhase = "welcome" | "quiz" | "analyzing" | "results";

interface DiagnosticoAppProps {
  zonasDisponibles: string[];
  precioMinimoBase: number;
  presupuestoMinimoRecomendado: number;
  totalDesarrollos: number;
}

interface StepPrompt {
  reaccion: string;
  pregunta: string;
  subtitulo: string;
  respuestaAnterior?: string;
  opcionesViablesCount?: number;
  estimacionFinanciera?: EstimacionFinanciera;
}

const TOTAL_STEPS = 11;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const INITIAL_FORM: Partial<RespuestasDNC> = {
  zonas: [],
  nombre: "",
  correo: "",
};

const INITIAL_PROMPT: StepPrompt = {
  reaccion:
    "Hola, soy tu Experto Financiero e Inmobiliario IA de Brickhouse. Antes de mostrarte desarrollos o precios, analizaremos tu meta real y tu capacidad financiera para recomendarte solo opciones viables.",
  pregunta:
    "¿Cuál es la situación principal que te gustaría resolver con esta propiedad?",
  subtitulo:
    "Cada respuesta adapta mi análisis y mi siguiente pregunta a tu caso real.",
};

const slideVariants = {
  enter: (direction: number) => ({
    y: direction >= 0 ? 22 : -22,
    opacity: 0,
  }),
  center: {
    y: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    y: direction >= 0 ? -18 : 18,
    opacity: 0,
  }),
};

function formatDigitsWithCommas(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  return Number.parseInt(digits, 10).toLocaleString("es-MX");
}

function parseCurrencyDigits(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return 0;
  return Number.parseInt(digits, 10) || 0;
}

export default function DiagnosticoApp({
  zonasDisponibles,
  precioMinimoBase,
  presupuestoMinimoRecomendado,
  totalDesarrollos,
}: DiagnosticoAppProps) {
  const [phase, setPhase] = useState<ScreenPhase>("welcome");
  const [step, setStep] = useState(1);
  const [direction, setDirection] = useState(1);
  const [form, setForm] = useState<Partial<RespuestasDNC>>(INITIAL_FORM);
  const [budgetInput, setBudgetInput] = useState<string>("");
  const [stepPrompts, setStepPrompts] = useState<Record<number, StepPrompt>>({
    1: INITIAL_PROMPT,
  });
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [pendingAnswerText, setPendingAnswerText] = useState<string>("");
  const [diagnostico, setDiagnostico] = useState<DiagnosticoResponse | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const scrollTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleStart = () => {
    setForm(INITIAL_FORM);
    setBudgetInput("");
    setStepPrompts({ 1: INITIAL_PROMPT });
    setStep(1);
    setDirection(1);
    setIsAiThinking(false);
    setErrorMsg(null);
    setPhase("quiz");
    scrollTop();
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setBudgetInput("");
    setStepPrompts({ 1: INITIAL_PROMPT });
    setDiagnostico(null);
    setErrorMsg(null);
    setIsAiThinking(false);
    setStep(1);
    setDirection(1);
    setPhase("welcome");
    scrollTop();
  };

  const handleBack = () => {
    if (phase !== "quiz" || isAiThinking) return;
    if (step === 1) {
      setPhase("welcome");
      return;
    }
    setDirection(-1);
    setStep(step - 1);
    setErrorMsg(null);
    scrollTop();
  };

  const responderYAvanzar = async (
    displayAnswer: string,
    updates: Partial<RespuestasDNC>
  ) => {
    if (isAiThinking) return;

    const nextStep = step + 1;
    const nextForm: Partial<RespuestasDNC> = { ...form, ...updates };
    setForm(nextForm);
    setErrorMsg(null);
    setDirection(1);
    setPendingAnswerText(displayAnswer);
    setIsAiThinking(true);
    scrollTop();

    try {
      const res = await fetch("/api/conversacion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siguientePaso: nextStep,
          ultimaRespuesta: displayAnswer,
          respuestas: nextForm,
        }),
      });

      if (!res.ok) {
        throw new Error("Conversacion fallback");
      }

      const turno = (await res.json()) as ConversacionTurnoResponse;
      setStepPrompts((prev) => ({
        ...prev,
        [nextStep]: {
          reaccion: turno.reaccion,
          pregunta: turno.pregunta,
          subtitulo: turno.subtitulo,
          respuestaAnterior: displayAnswer,
          opcionesViablesCount: turno.opciones_viables_count,
          estimacionFinanciera: turno.estimacion_financiera,
        },
      }));
      setStep(nextStep);
    } catch {
      setStepPrompts((prev) => ({
        ...prev,
        [nextStep]: {
          reaccion: `Perfecto, tomo nota de "${displayAnswer}" para afinar tu diagnóstico financiero.`,
          pregunta: "Sigamos personalizando tu análisis patrimonial:",
          subtitulo: "Elige la opción que mejor refleje tu situación actual.",
          respuestaAnterior: displayAnswer,
        },
      }));
      setStep(nextStep);
    } finally {
      setIsAiThinking(false);
      setPendingAnswerText("");
      scrollTop();
    }
  };

  const handleBudgetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericBudget = parseCurrencyDigits(budgetInput);

    if (!numericBudget) {
      setErrorMsg(
        "Escribe el presupuesto total en MXN que tienes contemplado invertir."
      );
      return;
    }

    if (numericBudget < presupuestoMinimoRecomendado) {
      setErrorMsg(
        `Nuestro desarrollo más accesible inicia en ${formatearPrecioMXN(precioMinimoBase)} más gastos reales de cierre en Guadalajara (~7% ≈ ${formatearPrecioMXN(presupuestoMinimoRecomendado - precioMinimoBase)}), por lo que te sugerimos un presupuesto mínimo de ${formatearPrecioMXN(presupuestoMinimoRecomendado)} para opciones viables.`
      );
      return;
    }

    const label = `${formatearPrecioMXN(numericBudget)} MXN`;
    responderYAvanzar(label, {
      presupuestoTotal: numericBudget,
      presupuestoLabel: label,
    });
  };

  const toggleZona = (zona: string) => {
    setForm((prev) => {
      const current = prev.zonas ?? [];
      if (zona === "Abierto a recomendaciones") {
        const already = current.includes(zona);
        return { ...prev, zonas: already ? [] : [zona] };
      }
      const withoutOpen = current.filter(
        (z) => z !== "Abierto a recomendaciones"
      );
      if (withoutOpen.includes(zona)) {
        return { ...prev, zonas: withoutOpen.filter((z) => z !== zona) };
      }
      return { ...prev, zonas: [...withoutOpen, zona] };
    });
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = (form.nombre ?? "").trim().replace(/\s+/g, " ");
    const cleanEmail = (form.correo ?? "").trim().toLowerCase();

    if (
      cleanName.split(" ").filter(Boolean).length < 2 ||
      cleanName.length < 5
    ) {
      setErrorMsg(
        "Por favor ingresa tu nombre completo (nombre y apellido) para validar tu diagnóstico."
      );
      return;
    }

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg(
        "Por favor ingresa un correo electrónico válido para enviarte tus 3 propuestas."
      );
      return;
    }

    const finalBudget =
      form.presupuestoTotal && form.presupuestoTotal >= presupuestoMinimoRecomendado
        ? form.presupuestoTotal
        : presupuestoMinimoRecomendado;

    const payload: RespuestasDNC = {
      objetivo: form.objetivo ?? "Dejar de rentar y tener hogar propio",
      noNegociable: form.noNegociable ?? "Ubicación y conectividad",
      retoPrincipal:
        form.retoPrincipal ?? "No sé qué zonas o desarrollos realmente convienen",
      modalidad: form.modalidad ?? "Abierto a ambas opciones",
      urgencia: form.urgencia ?? "En 1 a 3 meses",
      zonas:
        form.zonas && form.zonas.length > 0
          ? form.zonas
          : ["Abierto a recomendaciones"],
      presupuestoTotal: finalBudget,
      presupuestoLabel:
        form.presupuestoLabel ?? `${formatearPrecioMXN(finalBudget)} MXN`,
      formaPago: form.formaPago ?? "Crédito hipotecario por estimación",
      recamaras: form.recamaras ?? "Indistinto",
      estacionamientos: form.estacionamientos ?? "Indistinto",
      nombre: cleanName,
      correo: cleanEmail,
    };

    setForm(payload);
    setErrorMsg(null);
    setPhase("analyzing");
    scrollTop();

    try {
      const [res] = await Promise.all([
        fetch("/api/diagnostico", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }),
        new Promise((resolve) => setTimeout(resolve, 1300)),
      ]);

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(
          errData.error || "No pudimos generar tu diagnóstico en este momento."
        );
      }

      const data = (await res.json()) as DiagnosticoResponse;
      setDiagnostico(data);
      setPhase("results");
      scrollTop();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Ocurrió un problema de conexión. Intenta nuevamente."
      );
      setPhase("quiz");
      setStep(TOTAL_STEPS);
    }
  };

  const currentPrompt = stepPrompts[step] ?? INITIAL_PROMPT;
  const parsedLiveBudget = parseCurrencyDigits(budgetInput);
  const firstNameForLoading =
    (form.nombre ?? "").trim().split(/\s+/)[0] || "Cliente";

  return (
    <div className="min-h-screen flex flex-col">
      <BrandHeader
        showProgress={phase === "quiz"}
        currentStep={step}
        totalSteps={TOTAL_STEPS}
        canGoBack={phase === "quiz" && !isAiThinking}
        onBack={handleBack}
      />

      {phase === "welcome" ? (
        <WelcomeHero totalDesarrollos={totalDesarrollos} onStart={handleStart} />
      ) : null}

      {phase === "analyzing" ? (
        <AnalyzingScreen nombre={firstNameForLoading} />
      ) : null}

      {phase === "results" && diagnostico ? (
        <ResultsView
          diagnostico={diagnostico}
          respuestas={form as RespuestasDNC}
          onReset={handleReset}
        />
      ) : null}

      {phase === "quiz" ? (
        <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-6 sm:px-6 sm:py-10">
          <AnimatePresence mode="wait" custom={direction}>
            {isAiThinking ? (
              <motion.div
                key="ai-thinking"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.2 }}
                className="mx-auto flex w-full max-w-lg flex-col items-center justify-center space-y-5 py-12 text-center"
              >
                {pendingAnswerText ? (
                  <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold text-amber-200">
                    <Check className="h-3.5 w-3.5 text-amber-400" />
                    <span className="max-w-[260px] truncate sm:max-w-sm">
                      {pendingAnswerText}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 px-5 py-4 shadow-card">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950">
                    <Sparkles className="h-4 w-4 animate-spin" />
                  </span>
                  <div className="text-left">
                    <span className="block text-xs font-bold text-white">
                      Experto Financiero IA · Brickhouse
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-slate-300">
                      <span>
                        {step === 7
                          ? "Evaluando viabilidad contra inventario real"
                          : step === 8
                            ? "Calculando capacidad de ingreso mensual"
                            : "Analizando tu respuesta"}
                      </span>
                      <span className="inline-flex gap-0.5">
                        <span className="h-1 w-1 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.25s]" />
                        <span className="h-1 w-1 rounded-full bg-amber-400 animate-bounce [animation-delay:-0.12s]" />
                        <span className="h-1 w-1 rounded-full bg-amber-400 animate-bounce" />
                      </span>
                    </span>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`single-step-${step}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.26, ease: "easeOut" }}
                className="w-full space-y-6"
              >
                {/* AI Financial Advisor Reaction Card */}
                <div className="space-y-4">
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-slate-900/80 p-4 shadow-card backdrop-blur-md">
                    <span className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950">
                      <Building2 className="h-4 w-4" />
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-950 bg-emerald-400" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-400">
                          Experto Financiero Brickhouse IA
                        </span>
                        {currentPrompt.respuestaAnterior ? (
                          <span className="max-w-[200px] truncate rounded-full border border-slate-700 bg-slate-950/80 px-2.5 py-0.5 text-[10px] text-slate-300 sm:max-w-[260px]">
                            Sobre: {currentPrompt.respuestaAnterior}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-sm leading-relaxed text-amber-100/95">
                        {currentPrompt.reaccion}
                      </p>
                    </div>
                  </div>

                  {/* Live Financial Capacity Card right after Step 8 (Payment Scheme) */}
                  {step === 9 && currentPrompt.estimacionFinanciera ? (
                    <FinancialCapacityInlineCard
                      finanzas={currentPrompt.estimacionFinanciera}
                    />
                  ) : null}

                  {/* Dynamically Adapted Question */}
                  <div className="space-y-1.5 pt-1">
                    <h2 className="font-serif text-2xl font-semibold leading-snug text-white sm:text-3xl">
                      {currentPrompt.pregunta}
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
                      {currentPrompt.subtitulo}
                    </p>
                  </div>
                </div>

                {/* Active Step Options */}
                <div className="space-y-2.5">
                  {/* PASO 1: META / PROBLEMA */}
                  {step === 1
                    ? [
                        {
                          value: "Dejar de rentar y tener hogar propio" as const,
                          title: "Dejar de rentar y tener hogar propio",
                          desc: "Que lo que pago cada mes empiece a construir mi patrimonio.",
                          icon: Home,
                        },
                        {
                          value:
                            "Generar patrimonio familiar a largo plazo" as const,
                          title: "Generar patrimonio propio a largo plazo",
                          desc: "Proteger mi capital en ladrillos en una zona sólida y segura.",
                          icon: ShieldCheck,
                        },
                        {
                          value:
                            "Invertir para generar rentas constantes" as const,
                          title: "Invertir para generar rentas",
                          desc: "Poner mi dinero a producir flujo mensual (tradicional o corta estancia).",
                          icon: KeyRound,
                        },
                        {
                          value:
                            "Invertir por plusvalía y multiplicar capital" as const,
                          title: "Invertir por plusvalía y reventa",
                          desc: "Entrar en etapas de alto crecimiento para ganar valor.",
                          icon: TrendingUp,
                        },
                      ].map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.objetivo === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={opt.icon}
                          onClick={() =>
                            responderYAvanzar(opt.title, { objetivo: opt.value })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 2: NO NEGOCIABLE (TRIÁNGULO DNC BRICKHOUSE) */}
                  {step === 2
                    ? [
                        {
                          value: "Ubicación y conectividad" as const,
                          title: "Ubicación y conectividad",
                          desc: "Zona estratégica, cercanía a puntos clave y fácil movilidad.",
                          icon: MapPin,
                        },
                        {
                          value: "Espacio (recámaras y amplitud)" as const,
                          title: "Espacio (recámaras y amplitud)",
                          desc: "Buena distribución, recámaras suficientes y comodidad interior.",
                          icon: BedDouble,
                        },
                        {
                          value: "Confort y amenidades" as const,
                          title: "Confort y amenidades",
                          desc: "Alberca, gimnasio, coworking, seguridad y estilo de vida.",
                          icon: Sparkles,
                        },
                        {
                          value: "Presupuesto y pagos cómodos" as const,
                          title: "Presupuesto y pagos cómodos",
                          desc: "Mantener un enganche y mensualidad que no presionen mis finanzas.",
                          icon: Wallet,
                        },
                      ].map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.noNegociable === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={opt.icon}
                          onClick={() =>
                            responderYAvanzar(opt.title, {
                              noNegociable: opt.value,
                            })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 3: RETO PRINCIPAL / FRENO */}
                  {step === 3
                    ? [
                        {
                          value:
                            "No sé qué zonas o desarrollos realmente convienen" as const,
                          title: "No sé qué zonas o desarrollos realmente convienen",
                          desc: "Hay demasiadas opciones y quiero claridad objetiva sin presión.",
                          icon: HelpCircle,
                        },
                        {
                          value:
                            "Aprovechar al máximo mi enganche o mensualidad" as const,
                          title: "Aprovechar al máximo mi enganche o mensualidad",
                          desc: "Busco un esquema financiero cómodo que no me descapitalice.",
                          icon: Wallet,
                        },
                        {
                          value:
                            "Evitar riesgos y comprar con respaldo real" as const,
                          title: "Evitar riesgos y comprar con respaldo real",
                          desc: "Quiero certeza, desarrolladores serios y precios verificados.",
                          icon: ShieldCheck,
                        },
                        {
                          value:
                            "Encontrar alta rentabilidad y demanda comprobada" as const,
                          title: "Encontrar alta rentabilidad y demanda comprobada",
                          desc: "Asegurarme de que el inmueble se rente o revenda fácil.",
                          icon: Target,
                        },
                      ].map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.retoPrincipal === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={opt.icon}
                          onClick={() =>
                            responderYAvanzar(opt.title, {
                              retoPrincipal: opt.value,
                            })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 4: MODALIDAD */}
                  {step === 4
                    ? [
                        {
                          value: "Preventa" as const,
                          title: "Preventa",
                          desc: "Aprovechar plusvalía desde hoy y diferir enganche durante obra.",
                          icon: Building,
                        },
                        {
                          value: "Entrega Inmediata" as const,
                          title: "Entrega inmediata",
                          desc: "Conocer el espacio real para habitar o rentar de inmediato.",
                          icon: KeyRound,
                        },
                        {
                          value: "Abierto a ambas opciones" as const,
                          title: "Abierto a ambas opciones",
                          desc: "Muéstrame la mejor oportunidad patrimonial según mi perfil.",
                          icon: Compass,
                        },
                      ].map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.modalidad === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={opt.icon}
                          onClick={() =>
                            responderYAvanzar(opt.value, { modalidad: opt.value })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 5: URGENCIA */}
                  {step === 5
                    ? (
                        [
                          {
                            value: "Este mes",
                            title: "Este mes",
                            desc: "Listo para revisar opciones concretas y agendar citas.",
                          },
                          {
                            value: "En 1 a 3 meses",
                            title: "En 1 a 3 meses",
                            desc: "Comparando desarrollos para tomar la mejor decisión.",
                          },
                          {
                            value: "En 3 a 6 meses",
                            title: "En 3 a 6 meses",
                            desc: "Consolidando mi enganche o crédito en próximos meses.",
                          },
                          {
                            value: "Solo estoy explorando el mercado",
                            title: "Solo estoy explorando el mercado",
                            desc: "Quiero conocer precios reales y oportunidades sin compromiso.",
                          },
                        ] as const
                      ).map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.urgencia === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={CalendarClock}
                          onClick={() =>
                            responderYAvanzar(opt.title, { urgencia: opt.value })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 6: ZONAS DINÁMICAS (MULTI-SELECT) */}
                  {step === 6 ? (
                    <div className="space-y-3.5">
                      <button
                        type="button"
                        onClick={() => toggleZona("Abierto a recomendaciones")}
                        className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition-all active:scale-[0.99] ${
                          form.zonas?.includes("Abierto a recomendaciones")
                            ? "border-amber-400 bg-amber-500/15 text-amber-200 shadow-glow"
                            : "border-slate-800 bg-slate-900/75 text-slate-200 hover:border-amber-500/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Sparkles className="h-5 w-5 text-amber-400 shrink-0" />
                          <div>
                            <span className="block text-sm font-bold">
                              Abierto a recomendaciones
                            </span>
                            <span className="block text-xs text-slate-400">
                              Prioriza las zonas de mayor valor y plusvalía para mi meta
                            </span>
                          </div>
                        </div>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                            form.zonas?.includes("Abierto a recomendaciones")
                              ? "border-amber-400 bg-amber-400 text-slate-950"
                              : "border-slate-700"
                          }`}
                        >
                          {form.zonas?.includes("Abierto a recomendaciones") ? (
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          ) : null}
                        </span>
                      </button>

                      <div className="flex flex-wrap gap-2">
                        {zonasDisponibles.map((zona) => {
                          const isSelected = Boolean(form.zonas?.includes(zona));
                          return (
                            <button
                              key={zona}
                              type="button"
                              onClick={() => toggleZona(zona)}
                              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-all active:scale-95 sm:text-sm ${
                                isSelected
                                  ? "border-amber-400 bg-amber-500/20 text-amber-200"
                                  : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-600 hover:text-white"
                              }`}
                            >
                              <MapPin
                                className={`h-3.5 w-3.5 ${
                                  isSelected ? "text-amber-400" : "text-slate-500"
                                }`}
                              />
                              <span>{zona}</span>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const chosen =
                            form.zonas && form.zonas.length > 0
                              ? form.zonas
                              : ["Abierto a recomendaciones"];
                          responderYAvanzar(chosen.join(", "), { zonas: chosen });
                        }}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-6 py-4 text-sm font-bold text-slate-950 shadow-glow transition-all hover:brightness-110 active:scale-[0.98] sm:text-base"
                      >
                        <span>
                          {form.zonas && form.zonas.length > 0
                            ? `Continuar (${form.zonas.length} ${
                                form.zonas.length === 1
                                  ? "zona elegida"
                                  : "zonas elegidas"
                              })`
                            : "Continuar abierto a recomendaciones"}
                        </span>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </div>
                  ) : null}

                  {/* PASO 7: PRESUPUESTO EN BLANCO (CON MÍNIMO +$200,000 GASTOS) */}
                  {step === 7 ? (
                    <form
                      onSubmit={handleBudgetSubmit}
                      noValidate
                      className="space-y-4"
                    >
                      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
                        <label
                          htmlFor="brickhouse-presupuesto"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                        >
                          Presupuesto total a invertir (MXN)
                        </label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-amber-400">
                            $
                          </span>
                          <input
                            id="brickhouse-presupuesto"
                            type="text"
                            inputMode="numeric"
                            autoFocus
                            placeholder="Ej. 3,400,000"
                            value={budgetInput}
                            onChange={(e) => {
                              setBudgetInput(
                                formatDigitsWithCommas(e.target.value)
                              );
                              if (errorMsg) setErrorMsg(null);
                            }}
                            className="w-full rounded-2xl border border-slate-700 bg-slate-950/90 py-4 pl-10 pr-16 text-xl font-bold tracking-wide text-white placeholder:text-slate-600 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                          />
                          <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold uppercase tracking-wider text-slate-400">
                            MXN
                          </span>
                        </div>

                        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
                          <span className="font-semibold text-amber-300">
                            Mínimo recomendado:{" "}
                            {formatearPrecioMXN(presupuestoMinimoRecomendado)}
                          </span>{" "}
                          — en Guadalajara/ZMG los gastos de cierre reales rondan{" "}
                          <strong className="text-white">
                            ~6% en contado y ~7.5% con crédito
                          </strong>{" "}
                          (ITP Jalisco, notaría + IVA, Registro Público, avalúo y
                          apertura) sobre el depto base de{" "}
                          {formatearPrecioMXN(precioMinimoBase)}.
                        </div>

                        {parsedLiveBudget >= presupuestoMinimoRecomendado ? (
                          <div className="space-y-1 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                            <div className="flex items-center justify-between gap-2">
                              <span>Valor neto estimado para departamento:</span>
                              <strong className="text-sm text-emerald-300">
                                {formatearPrecioMXN(
                                  calcularValorNetoInmueble(parsedLiveBudget)
                                )}
                              </strong>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-emerald-100/80">
                              <span>Gastos de cierre estimados en GDL (~7% base):</span>
                              <strong>
                                {formatearPrecioMXN(
                                  parsedLiveBudget -
                                    calcularValorNetoInmueble(parsedLiveBudget)
                                )}
                              </strong>
                            </div>
                          </div>
                        ) : null}
                      </div>

                      {errorMsg ? (
                        <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200 sm:text-sm">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                          <span>{errorMsg}</span>
                        </div>
                      ) : null}

                      <button
                        type="submit"
                        className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-6 py-4 text-base font-bold text-slate-950 shadow-glow transition-all hover:brightness-110 active:scale-[0.98]"
                      >
                        <span>Analizar viabilidad de mi presupuesto</span>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </form>
                  ) : null}

                  {/* PASO 8: FORMA DE PAGO (INMEDIATAMENTE DESPUÉS DEL PRESUPUESTO) */}
                  {step === 8
                    ? (
                        [
                          {
                            value: "Recurso propio",
                            title: "Recurso propio (Contado)",
                            desc: "Acceso a mejores descuentos comerciales y cierre rápido sin intereses.",
                            icon: Wallet,
                          },
                          {
                            value: "Esquema mixto (recurso propio y crédito)",
                            title: "Esquema mixto (recurso propio y crédito)",
                            desc: "Combina tu capital/enganche con crédito hipotecario o Infonavit.",
                            icon: Landmark,
                          },
                          {
                            value: "Crédito hipotecario ya preaprobado",
                            title: "Crédito hipotecario ya preaprobado",
                            desc: "Ya cuentas con monto autorizado; te mostramos tu escenario mensual.",
                            icon: ShieldCheck,
                          },
                          {
                            value: "Crédito hipotecario por estimación",
                            title: "Crédito por estimación (calcular ingreso mensual)",
                            desc: "Calculamos ahora cuánto necesitas ganar al mes para este presupuesto.",
                            icon: Calculator,
                          },
                        ] as const
                      ).map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.formaPago === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={opt.icon}
                          onClick={() =>
                            responderYAvanzar(opt.title, {
                              formaPago: opt.value,
                            })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 9: RECÁMARAS */}
                  {step === 9
                    ? (
                        [
                          {
                            value: "1 recámara",
                            title: "1 recámara",
                            desc: "Compacto, funcional y de alta demanda en renta ejecutiva o Airbnb.",
                          },
                          {
                            value: "2 recámaras",
                            title: "2 recámaras",
                            desc: "El formato más versátil y líquido para vivir o rentar.",
                          },
                          {
                            value: "3 o más recámaras",
                            title: "3 o más recámaras",
                            desc: "Amplitud familiar o patrimonio residencial de mayor metraje.",
                          },
                          {
                            value: "Indistinto",
                            title: "Indistinto",
                            desc: "Priorizo ubicación y retorno sobre el número de recámaras.",
                          },
                        ] as const
                      ).map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.recamaras === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={BedDouble}
                          onClick={() =>
                            responderYAvanzar(opt.title, { recamaras: opt.value })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 10: ESTACIONAMIENTO */}
                  {step === 10
                    ? (
                        [
                          {
                            value: "1 cajón",
                            title: "1 cajón de estacionamiento",
                            desc: "Estándar práctico para departamentos de 1 o 2 recámaras.",
                          },
                          {
                            value: "2 o más cajones",
                            title: "2 o más cajones",
                            desc: "Ideal para familias o vehículos adicionales.",
                          },
                          {
                            value: "Indistinto",
                            title: "Indistinto",
                            desc: "No es un factor decisivo para mi compra o inversión.",
                          },
                        ] as const
                      ).map((opt) => (
                        <OptionButton
                          key={opt.value}
                          selected={form.estacionamientos === opt.value}
                          title={opt.title}
                          description={opt.desc}
                          icon={Car}
                          onClick={() =>
                            responderYAvanzar(opt.title, {
                              estacionamientos: opt.value,
                            })
                          }
                        />
                      ))
                    : null}

                  {/* PASO 11: VALIDACIÓN DE NOMBRE COMPLETO Y CORREO */}
                  {step === 11 ? (
                    <form
                      onSubmit={handleSubmit}
                      noValidate
                      className="space-y-4"
                    >
                      <div className="space-y-1.5">
                        <label
                          htmlFor="brickhouse-nombre"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                        >
                          Nombre completo *
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-amber-400" />
                          <input
                            id="brickhouse-nombre"
                            type="text"
                            required
                            autoFocus
                            autoComplete="name"
                            placeholder="Ej. Carlos Ramírez López"
                            value={form.nombre ?? ""}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                nombre: e.target.value,
                              }));
                              if (errorMsg) setErrorMsg(null);
                            }}
                            className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 py-4 pl-12 pr-4 text-base font-medium text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="brickhouse-correo"
                          className="block text-xs font-semibold uppercase tracking-wider text-slate-300"
                        >
                          Correo electrónico *
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-amber-400" />
                          <input
                            id="brickhouse-correo"
                            type="email"
                            required
                            autoComplete="email"
                            placeholder="tu@correo.com"
                            value={form.correo ?? ""}
                            onChange={(e) => {
                              setForm((prev) => ({
                                ...prev,
                                correo: e.target.value,
                              }));
                              if (errorMsg) setErrorMsg(null);
                            }}
                            className="w-full rounded-2xl border border-slate-700 bg-slate-900/90 py-4 pl-12 pr-4 text-base font-medium text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-400/25"
                          />
                        </div>
                        <p className="text-[11px] text-slate-400">
                          Te enviaremos tu diagnóstico financiero completo con tu
                          Mejor Opción y alternativas ordenadas de menor a mayor
                          precio.
                        </p>
                      </div>

                      {errorMsg ? (
                        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 sm:text-sm">
                          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                          <span>{errorMsg}</span>
                        </div>
                      ) : null}

                      <button
                        type="submit"
                        className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-6 py-4 text-base font-bold text-slate-950 shadow-glow transition-all hover:brightness-110 active:scale-[0.98]"
                      >
                        <span>Ver y recibir mi Diagnóstico Brickhouse</span>
                        <ArrowRight className="h-5 w-5" />
                      </button>
                    </form>
                  ) : null}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      ) : null}
    </div>
  );
}

function FinancialCapacityInlineCard({
  finanzas,
}: {
  finanzas: EstimacionFinanciera;
}) {
  if (!finanzas.requiereCredito) {
    return (
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
          <Wallet className="h-4 w-4" />
          Radiografía de tu Capital (Contado)
        </div>
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-slate-950/70 p-3 border border-slate-800">
            <span className="block text-slate-400">Presupuesto total</span>
            <strong className="text-sm text-white">
              {formatearPrecioMXN(finanzas.presupuestoTotal)}
            </strong>
          </div>
          <div className="rounded-xl bg-slate-950/70 p-3 border border-slate-800">
            <span className="block text-slate-400">Neto para inmueble</span>
            <strong className="text-sm text-emerald-300">
              {formatearPrecioMXN(finanzas.valorMaximoInmueble)}
            </strong>
          </div>
        </div>
        <p className="text-[11px] text-slate-300">
          Contemplamos aprox.{" "}
          <strong>
            {(finanzas.porcentajeGastos * 100).toFixed(1).replace(".0", "")}%
          </strong>{" "}
          (<strong>{formatearPrecioMXN(finanzas.gastosEstimados)}</strong>) de
          gastos reales de cierre en Guadalajara (ITP Jalisco, notaría + IVA,
          RPPC, avalúo y entrega).
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-amber-400/40 bg-slate-950/90 p-4 space-y-3 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
          <Calculator className="h-4 w-4 text-amber-400" />
          Estimación de Ingreso Mensual Requerido
        </span>
        <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
          Banca MX · 20 años
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-500/30 bg-slate-900/90 p-3 space-y-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-amber-300">
            Crédito por monto capturado (
            {formatearPrecioMXN(finanzas.montoCreditoTotal)})
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-slate-400">Ingreso mensual est.:</span>
            <strong className="text-base font-extrabold text-emerald-300">
              {formatearPrecioMXN(finanzas.ingresoMensualCreditoTotal)}/mes
            </strong>
          </div>
          <span className="block text-[11px] text-slate-400">
            Mensualidad aprox.:{" "}
            <strong className="text-slate-200">
              {formatearPrecioMXN(finanzas.mensualidadCreditoTotal)}/mes
            </strong>
          </span>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-1">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Con 15% enganche (crédito{" "}
            {formatearPrecioMXN(finanzas.montoCreditoConEnganche)})
          </span>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-slate-400">Ingreso mensual est.:</span>
            <strong className="text-base font-extrabold text-amber-300">
              {formatearPrecioMXN(finanzas.ingresoMensualConEnganche)}/mes
            </strong>
          </div>
          <span className="block text-[11px] text-slate-400">
            Mensualidad aprox.:{" "}
            <strong className="text-slate-200">
              {formatearPrecioMXN(finanzas.mensualidadConEnganche)}/mes
            </strong>
          </span>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-100">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
        <span>
          <strong>Importante:</strong> {finanzas.notaCargaCrediticia}
        </span>
      </div>
    </div>
  );
}

interface OptionButtonProps {
  title: string;
  description: string;
  selected: boolean;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}

function OptionButton({
  title,
  description,
  selected,
  icon: Icon,
  onClick,
}: OptionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex w-full items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all active:scale-[0.99] sm:p-4 ${
        selected
          ? "border-amber-400 bg-amber-500/15 shadow-glow"
          : "border-slate-800/90 bg-slate-900/75 hover:border-amber-500/50 hover:bg-slate-900"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
          selected
            ? "border-amber-400/50 bg-amber-400 text-slate-950"
            : "border-slate-800 bg-slate-950 text-amber-400 group-hover:border-amber-500/40"
        }`}
      >
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-white sm:text-[15px]">
          {title}
        </span>
        <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
          {description}
        </span>
      </div>
      <ArrowRight
        className={`h-4 w-4 shrink-0 transition-transform ${
          selected
            ? "translate-x-0.5 text-amber-300"
            : "text-slate-600 group-hover:translate-x-1 group-hover:text-amber-400"
        }`}
      />
    </button>
  );
}
