import inventarioLocal from "@/data/inventario.json";
import type {
  ModalidadPropiedad,
  Propiedad,
  RangoPresupuesto,
} from "@/lib/types";

export interface InventarioResult {
  propiedades: Propiedad[];
  fuente: "google_sheets" | "local_json";
}

function normalizarTexto(val: unknown): string {
  if (val === null || val === undefined) return "POR_CONFIRMAR";
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : "POR_CONFIRMAR";
}

function normalizarModalidad(val: unknown): ModalidadPropiedad {
  const raw = normalizarTexto(val).toLowerCase();
  if (raw.includes("inmediata")) return "Entrega Inmediata";
  if (raw.includes("preventa")) return "Preventa";
  return "POR_CONFIRMAR";
}

function normalizarPrecio(val: unknown): number | "POR_CONFIRMAR" {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) {
    return Math.round(val);
  }
  const raw = String(val ?? "").trim();
  if (!raw || raw.toUpperCase() === "POR_CONFIRMAR") return "POR_CONFIRMAR";
  const digits = raw.replace(/[^0-9.]/g, "");
  const parsed = Number.parseFloat(digits);
  if (Number.isFinite(parsed) && parsed > 0) {
    return Math.round(parsed);
  }
  return "POR_CONFIRMAR";
}

function normalizarBooleano(val: unknown): boolean {
  if (typeof val === "boolean") return val;
  const raw = String(val ?? "")
    .trim()
    .toLowerCase();
  return raw === "true" || raw === "1" || raw === "si" || raw === "sí" || raw === "yes";
}

function normalizarPrioridad(val: unknown): "alta" | "normal" {
  const raw = String(val ?? "")
    .trim()
    .toLowerCase();
  return raw === "alta" || raw === "high" || raw === "1" || raw === "true"
    ? "alta"
    : "normal";
}

function normalizarPropiedad(raw: Record<string, unknown>, index: number): Propiedad {
  return {
    id: normalizarTexto(raw.id ?? `DEV-${String(index + 1).padStart(2, "0")}`),
    nombre: normalizarTexto(raw.nombre),
    zona: normalizarTexto(raw.zona),
    modalidad: normalizarModalidad(raw.modalidad),
    fecha_entrega: normalizarTexto(raw.fecha_entrega),
    precio_desde: normalizarPrecio(raw.precio_desde),
    recamaras: normalizarTexto(raw.recamaras),
    estacionamientos: normalizarTexto(raw.estacionamientos),
    imagen_url: normalizarTexto(raw.imagen_url),
    amenidades: normalizarTexto(raw.amenidades),
    ventajas_comerciales: normalizarTexto(raw.ventajas_comerciales),
    tiene_brochure: normalizarBooleano(raw.tiene_brochure),
    prioridad_comercial: normalizarPrioridad(raw.prioridad_comercial),
  };
}

/**
 * RFC-4180 compliant CSV parser supporting quoted commas, escaped quotes, and CRLF/LF.
 */
function parseCsv(csvText: string): Record<string, string>[] {
  const cleaned = csvText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const char = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        row.push(field.trim());
        field = "";
      } else if (char === "\r" && next === "\n") {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = "";
        i++;
      } else if (char === "\n") {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += char;
      }
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const records: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const current = rows[r];
    if (current.every((cell) => cell === "")) continue;
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = current[idx] ?? "";
    });
    records.push(obj);
  }

  return records;
}

export function getInventarioLocal(): Propiedad[] {
  return (inventarioLocal as Record<string, unknown>[]).map((item, idx) =>
    normalizarPropiedad(item, idx)
  );
}

/**
 * Loads inventory from NEXT_PUBLIC_SHEET_CSV_URL with short revalidation (5 min).
 * Automatically falls back to data/inventario.json if the env var is not configured or fetch fails.
 */
export async function getInventario(): Promise<InventarioResult> {
  const sheetUrl = process.env.NEXT_PUBLIC_SHEET_CSV_URL?.trim();

  if (sheetUrl && /^https?:\/\//i.test(sheetUrl)) {
    try {
      const response = await fetch(sheetUrl, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(4500),
      });

      if (response.ok) {
        const csvText = await response.text();
        const parsed = parseCsv(csvText);
        const propiedades = parsed
          .map((row, idx) => normalizarPropiedad(row, idx))
          .filter((p) => p.nombre !== "POR_CONFIRMAR");

        if (propiedades.length > 0) {
          return { propiedades, fuente: "google_sheets" };
        }
      }
    } catch {
      // Fallback silently to local verified inventory JSON
    }
  }

  return {
    propiedades: getInventarioLocal(),
    fuente: "local_json",
  };
}

export function esPropiedadDisponible(prop: Propiedad): boolean {
  if (prop.precio_desde === "POR_CONFIRMAR") return false;
  const ventajasLower = prop.ventajas_comerciales.toLowerCase();
  if (
    ventajasLower.includes("unidades disponibles: 0") ||
    ventajasLower.includes("sin disponibles")
  ) {
    return false;
  }
  return true;
}

export function normalizarNombreZonaDisplay(zonaRaw: string): string {
  const cleaned = zonaRaw
    .replace(/^Col\.\s+/i, "")
    .replace(/,\s*(Guadalajara|Zapopan|Tonalá)$/i, "")
    .trim();

  const lower = cleaned.toLowerCase();
  if (lower.includes("mezquitán country") || lower.includes("lomas del country")) {
    return "Mezquitán / Zona Country";
  }
  if (lower.includes("ciudad granja") || lower.includes("calzada central")) {
    return "Ciudad Granja";
  }
  if (lower.includes("vistas del nilo") || lower.includes("jalisco")) {
    return "Tonalá / Parque Solidaridad";
  }
  if (lower.includes("libertad") || lower.includes("oblatos")) {
    return "Sector Libertad / Oblatos";
  }
  if (lower === "centro") {
    return "Centro, Guadalajara";
  }
  return cleaned;
}

export function obtenerZonasDisponibles(propiedades: Propiedad[]): string[] {
  const disponibles = propiedades.filter(esPropiedadDisponible);
  const seen = new Map<string, string>();

  for (const prop of disponibles) {
    if (prop.zona === "POR_CONFIRMAR") continue;
    const display = normalizarNombreZonaDisplay(prop.zona);
    const key = display
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    if (!seen.has(key)) {
      seen.set(key, display);
    }
  }

  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, "es"));
}

export function obtenerRangosPresupuesto(
  propiedades: Propiedad[]
): RangoPresupuesto[] {
  const precios = propiedades
    .filter(esPropiedadDisponible)
    .map((p) => p.precio_desde)
    .filter((p): p is number => typeof p === "number" && p > 0);

  const minPrecio = precios.length > 0 ? Math.min(...precios) : 1400000;
  const minLabel = `$${(minPrecio / 1_000_000).toFixed(1)}M`;

  return [
    {
      id: "hasta-2.5m",
      label: "Hasta $2.5M MXN",
      sublabel: `Opciones reales desde ${minLabel} MXN`,
      min: 0,
      max: 2_500_000,
    },
    {
      id: "2.5m-3.2m",
      label: "$2.5M a $3.2M MXN",
      sublabel: "Mayor variedad en preventa y entrega inmediata",
      min: 2_500_000,
      max: 3_200_000,
    },
    {
      id: "3.2m-4.5m",
      label: "$3.2M a $4.5M MXN",
      sublabel: "Zonas consolidadas y amenidades premium",
      min: 3_200_000,
      max: 4_500_000,
    },
    {
      id: "4.5m-7m",
      label: "$4.5M a $7.0M MXN",
      sublabel: "Espacios amplios, 2 a 3 recámaras y alta plusvalía",
      min: 4_500_000,
      max: 7_000_000,
    },
    {
      id: "mas-7m",
      label: "Más de $7.0M MXN",
      sublabel: "Segmento residencial de lujo (Andares / Virreyes)",
      min: 7_000_000,
      max: null,
    },
  ];
}

export function formatearPrecioMXN(precio: number | "POR_CONFIRMAR"): string {
  if (precio === "POR_CONFIRMAR" || !Number.isFinite(precio)) {
    return "Precio por confirmar";
  }
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(precio);
}
