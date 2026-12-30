"use client";

import {
  Award,
  BedDouble,
  CalendarClock,
  Car,
  CheckCircle2,
  Crown,
  FileText,
  MapPin,
  Sparkles,
} from "lucide-react";
import { useState } from "react";
import { formatearPrecioMXN } from "@/lib/inventario";
import { trackContact } from "@/lib/pixel";
import type { PropiedadRecomendada, RespuestasDNC } from "@/lib/types";
import {
  construirUrlWhatsApp,
  construirUrlWhatsAppBrochure,
} from "@/lib/whatsapp";

interface PropertyCardProps {
  item: PropiedadRecomendada;
  rank: number;
  respuestas: RespuestasDNC;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.48 0 .12 5.36.12 11.94c0 2.1.55 4.16 1.6 5.97L0 24l6.28-1.65a11.9 11.9 0 0 0 5.78 1.48h.01c6.58 0 11.94-5.36 11.94-11.94a11.86 11.86 0 0 0-3.49-8.41ZM12.06 21.8h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.73.98.99-3.63-.24-.37a9.86 9.86 0 0 1-1.52-5.25c0-5.46 4.44-9.9 9.91-9.9a9.84 9.84 0 0 1 7 2.9 9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.86Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.15.2 2.1 3.21 5.09 4.5.71.31 1.27.49 1.7.63.71.23 1.36.2 1.88.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35Z" />
    </svg>
  );
}

function formatSpec(val: string, suffix?: string): string {
  if (!val || val.toUpperCase() === "POR_CONFIRMAR") return "Por confirmar";
  return suffix ? `${val} ${suffix}` : val;
}

export default function PropertyCard({
  item,
  rank,
  respuestas,
}: PropertyCardProps) {
  const {
    propiedad,
    matchScore,
    matchBadges,
    es_mejor_opcion,
    razon_mejor_opcion,
    por_que_encaja,
    beneficios_clave,
  } = item;

  const hasCustomImage =
    Boolean(propiedad.imagen_url) &&
    propiedad.imagen_url !== "POR_CONFIRMAR" &&
    (propiedad.imagen_url.startsWith("/") ||
      propiedad.imagen_url.startsWith("http"));

  const [imageError, setImageError] = useState(false);
  const showPlaceholder = !hasCustomImage || imageError;
  const imgSrc = showPlaceholder
    ? "/desarrollos/placeholder.svg"
    : propiedad.imagen_url;

  const amenidadesList =
    propiedad.amenidades &&
    propiedad.amenidades.toUpperCase() !== "POR_CONFIRMAR"
      ? propiedad.amenidades
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean)
      : [];

  const showVentajas =
    propiedad.ventajas_comerciales &&
    propiedad.ventajas_comerciales.toUpperCase() !== "POR_CONFIRMAR";

  const whatsappUrl = construirUrlWhatsApp(propiedad, respuestas);
  const whatsappBrochureUrl = propiedad.tiene_brochure
    ? construirUrlWhatsAppBrochure(propiedad, respuestas)
    : null;

  const esInmediata = propiedad.modalidad === "Entrega Inmediata";
  const modalidadLabel =
    propiedad.modalidad === "POR_CONFIRMAR"
      ? "Modalidad por confirmar"
      : propiedad.modalidad;
  const fechaLabel =
    propiedad.fecha_entrega === "POR_CONFIRMAR"
      ? "Entrega por confirmar"
      : propiedad.fecha_entrega;

  const handleWhatsAppClick = (accion: "cita" | "brochure") => {
    trackContact({
      content_name:
        accion === "brochure"
          ? `${propiedad.nombre} - Brochure`
          : propiedad.nombre,
      content_category: modalidadLabel,
      value:
        typeof propiedad.precio_desde === "number"
          ? propiedad.precio_desde
          : undefined,
    });
  };

  return (
    <article
      id={`prop-${propiedad.id}`}
      className={`overflow-hidden rounded-3xl backdrop-blur-md transition-colors ${
        es_mejor_opcion
          ? "border-2 border-amber-400/80 bg-slate-900/90 shadow-glow"
          : "border border-slate-800/90 bg-slate-900/75 shadow-card hover:border-amber-500/35"
      }`}
    >
      {/* Top Spotlight Banner for Best Option */}
      {es_mejor_opcion ? (
        <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-5 py-2.5 text-slate-950">
          <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em]">
            <Crown className="h-4 w-4 shrink-0" />
            La Mejor Opción · Más Recomendable para Ti
          </span>
          <span className="hidden rounded-full bg-slate-950/15 px-2.5 py-0.5 text-[11px] font-bold sm:inline-block">
            Elección Principal IA
          </span>
        </div>
      ) : null}

      {/* Top Image with Overlaid Badges */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imgSrc}
          alt={`${propiedad.nombre} en ${propiedad.zona}`}
          onError={() => setImageError(true)}
          className="h-full w-full object-cover"
          loading={es_mejor_opcion || rank === 1 ? "eager" : "lazy"}
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/25 to-slate-950/50" />

        <div className="absolute inset-x-4 top-4 flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-lg backdrop-blur-md ${
                esInmediata
                  ? "bg-emerald-500/90 text-slate-950"
                  : "bg-amber-400/95 text-slate-950"
              }`}
            >
              {modalidadLabel}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/75 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur-md">
              <CalendarClock className="h-3.5 w-3.5 text-amber-400" />
              <span className="line-clamp-1 max-w-[200px] sm:max-w-[260px]">
                {fechaLabel}
              </span>
            </span>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-slate-950/85 px-3 py-1 text-xs font-bold text-amber-300 backdrop-blur-md">
            <Award className="h-3.5 w-3.5 text-amber-400" />
            {matchScore}% Match
          </span>
        </div>

        <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-2">
          <span
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold uppercase tracking-widest backdrop-blur-sm ${
              es_mejor_opcion
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-950/80 text-slate-200"
            }`}
          >
            {es_mejor_opcion
              ? "★ Recomendación Principal"
              : `Alternativa Compatible #${rank}`}
          </span>
          {showPlaceholder ? (
            <span className="rounded-lg bg-slate-950/80 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-sm">
              Galería oficial disponible en cita
            </span>
          ) : null}
        </div>
      </div>

      {/* Card Body */}
      <div className="space-y-5 p-5 sm:p-6">
        {/* Title, Zone & Price */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <h3 className="font-serif text-2xl font-semibold text-white sm:text-3xl">
              {propiedad.nombre}
            </h3>
            <p className="flex items-center gap-1.5 text-sm text-slate-300">
              <MapPin className="h-4 w-4 shrink-0 text-amber-400" />
              <span>{propiedad.zona}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-slate-950/80 px-4 py-2.5 sm:text-right">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">
              Precio desde
            </span>
            <span className="text-xl font-extrabold tracking-tight text-amber-400 sm:text-2xl">
              {formatearPrecioMXN(propiedad.precio_desde)}
            </span>
          </div>
        </div>

        {/* Dedicated "Why it's the #1 Best Option" Box */}
        {es_mejor_opcion && razon_mejor_opcion ? (
          <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent p-4">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-amber-300">
              <Crown className="h-3.5 w-3.5 text-amber-400" />
              Por qué es nuestra mejor recomendación para ti
            </div>
            <p className="text-xs leading-relaxed text-amber-50 sm:text-sm">
              {razon_mejor_opcion}
            </p>
          </div>
        ) : null}

        {/* Match Badges */}
        {matchBadges.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {matchBadges.map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300"
              >
                {badge}
              </span>
            ))}
          </div>
        ) : null}

        {/* Specs Row */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
              <BedDouble className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                Recámaras
              </span>
              <span className="block truncate text-sm font-semibold text-slate-100">
                {formatSpec(propiedad.recamaras, "rec.")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400">
              <Car className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                Estacionamientos
              </span>
              <span className="block truncate text-sm font-semibold text-slate-100">
                {formatSpec(propiedad.estacionamientos, "cajón(es)")}
              </span>
            </div>
          </div>
        </div>

        {/* Amenidades Chips */}
        {amenidadesList.length > 0 ? (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
              Amenidades destacadas
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {amenidadesList.slice(0, 10).map((amenidad) => (
                <span
                  key={amenidad}
                  className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-xs text-slate-300"
                >
                  {amenidad}
                </span>
              ))}
              {amenidadesList.length > 10 ? (
                <span className="rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-xs text-amber-300">
                  +{amenidadesList.length - 10} más
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Ventajas Comerciales */}
        {showVentajas ? (
          <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent p-4">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-amber-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Ventajas comerciales
            </div>
            <p className="text-xs leading-relaxed text-slate-200 sm:text-sm">
              {propiedad.ventajas_comerciales}
            </p>
          </div>
        ) : null}

        {/* Gemini Personalized Analysis */}
        <div className="space-y-3 rounded-2xl border border-slate-800/90 bg-slate-950/70 p-4 sm:p-5">
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-amber-400">
            Análisis personalizado para tu perfil
          </h4>
          <p className="text-sm leading-relaxed text-slate-200">
            {por_que_encaja}
          </p>

          <ul className="space-y-2 pt-1">
            {beneficios_clave.map((beneficio, idx) => (
              <li
                key={`${propiedad.id}-ben-${idx}`}
                className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300 sm:text-sm"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <span>{beneficio}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* WhatsApp CTAs */}
        <div className="space-y-2.5 pt-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleWhatsAppClick("cita")}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-4 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-950/40 transition-all hover:brightness-110 active:scale-[0.98] sm:text-base"
          >
            <WhatsAppIcon className="h-5 w-5 shrink-0" />
            <span>Checar disponibilidad y agendar cita</span>
          </a>

          {whatsappBrochureUrl ? (
            <a
              href={whatsappBrochureUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleWhatsAppClick("brochure")}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-amber-400/45 bg-amber-500/10 px-5 py-3.5 text-sm font-bold text-amber-200 transition-all hover:border-amber-400 hover:bg-amber-500/20 active:scale-[0.98] sm:text-base"
            >
              <FileText className="h-4 w-4 shrink-0 text-amber-400" />
              <span>Obtener brochure</span>
              <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                WhatsApp
              </span>
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
