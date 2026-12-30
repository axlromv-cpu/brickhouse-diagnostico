import { GASTOS_ESCRITURACION_MINIMOS } from "@/lib/finanzas";
import {
  esPropiedadDisponible,
  normalizarNombreZonaDisplay,
} from "@/lib/inventario";
import type { Propiedad, PropiedadMatch, RespuestasDNC } from "@/lib/types";

function stripAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function parseNumericTokens(value: string): number[] {
  if (!value || value.toUpperCase() === "POR_CONFIRMAR") return [];
  const matches = value.match(/\d+/g);
  if (!matches) return [];
  return matches.map((n) => Number.parseInt(n, 10)).filter(Number.isFinite);
}

/**
 * Mapa real de cercanía geográfica en Guadalajara / ZMG (claves normalizadas sin acentos).
 */
const ZONAS_CERCANAS_GDL: Record<string, string[]> = {
  americana: [
    "lafayette",
    "moderna",
    "centro, guadalajara",
    "providencia",
    "colomos providencia",
  ],
  lafayette: [
    "americana",
    "moderna",
    "centro, guadalajara",
    "providencia",
    "colomos providencia",
  ],
  moderna: ["americana", "lafayette", "centro, guadalajara", "plaza del sol"],
  "ciudad granja": [
    "ciudad judicial",
    "plaza del sol",
    "andares",
    "virreyes",
    "providencia",
  ],
  "ciudad judicial": ["ciudad granja", "plaza del sol"],
  "plaza del sol": ["ciudad granja", "moderna", "americana"],
  providencia: [
    "colomos providencia",
    "americana",
    "lafayette",
    "andares",
    "mezquitan / zona country",
    "jardines del country",
  ],
  "colomos providencia": [
    "providencia",
    "andares",
    "virreyes",
    "jardines del country",
    "mezquitan / zona country",
  ],
  andares: ["virreyes", "colomos providencia", "providencia", "ciudad granja"],
  virreyes: ["andares", "colomos providencia", "ciudad granja", "providencia"],
  "mezquitan / zona country": [
    "jardines del country",
    "providencia",
    "colomos providencia",
    "centro, guadalajara",
    "lomas de independencia",
  ],
  "jardines del country": [
    "mezquitan / zona country",
    "providencia",
    "colomos providencia",
    "valdepenas",
  ],
  "centro, guadalajara": [
    "americana",
    "moderna",
    "lafayette",
    "mezquitan / zona country",
    "republica",
  ],
  republica: [
    "centro, guadalajara",
    "sector libertad / oblatos",
    "5 de mayo",
    "lomas de independencia",
  ],
  "5 de mayo": [
    "moderna",
    "centro, guadalajara",
    "republica",
    "sector libertad / oblatos",
  ],
  "lomas de independencia": [
    "arena guadalajara",
    "mezquitan / zona country",
    "jardines del country",
    "sector libertad / oblatos",
  ],
  "arena guadalajara": ["lomas de independencia", "valdepenas", "republica"],
  "sector libertad / oblatos": [
    "republica",
    "tonala / parque solidaridad",
    "lomas de independencia",
    "centro, guadalajara",
  ],
  "tonala / parque solidaridad": ["sector libertad / oblatos", "republica"],
  valdepenas: ["jardines del country", "arena guadalajara", "andares"],
};

export function matchesZonaExacta(
  propZona: string,
  selectedZonas: string[]
): boolean {
  const propCanonical = stripAccents(normalizarNombreZonaDisplay(propZona));
  const propRaw = stripAccents(propZona);

  return selectedZonas.some((selected) => {
    const target = stripAccents(selected);
    if (propCanonical === target) return true;
    const cleanTarget = target
      .replace(/,\s*(guadalajara|zapopan|tonala)$/g, "")
      .trim();
    if (cleanTarget.length >= 4 && propCanonical === cleanTarget) return true;
    if (cleanTarget.length >= 5 && propRaw.includes(cleanTarget)) return true;
    return false;
  });
}

function matchesZonaCercana(propZona: string, selectedZonas: string[]): boolean {
  const propCanonical = stripAccents(normalizarNombreZonaDisplay(propZona));

  return selectedZonas.some((selected) => {
    const target = stripAccents(selected);
    const vecinas = ZONAS_CERCANAS_GDL[target] ?? [];
    return vecinas.includes(propCanonical);
  });
}

type BudgetMatchLevel = "exact" | "near" | "far";

/**
 * Evalúa el precio del desarrollo contra el presupuesto total capturado por el cliente,
 * reservando $200,000 MXN para gastos de escrituración y avalúo.
 */
function evaluarPresupuestoReal(
  precio: number | null,
  presupuestoTotal: number
): { level: BudgetMatchLevel; distanceRatio: number; fitsWithClosingCosts: boolean } {
  if (precio === null || presupuestoTotal <= 0) {
    return { level: "far", distanceRatio: 1, fitsWithClosingCosts: false };
  }

  const valorInmuebleObjetivo = Math.max(
    0,
    presupuestoTotal - GASTOS_ESCRITURACION_MINIMOS
  );

  // Cabe cómodamente incluyendo $200,000 de gastos y no es desproporcionadamente bajo respecto al segmento buscado
  const fitsWithClosingCosts = precio <= valorInmuebleObjetivo * 1.02;
  const segmentoCoherente = precio >= valorInmuebleObjetivo * 0.52;

  if (fitsWithClosingCosts && segmentoCoherente) {
    return { level: "exact", distanceRatio: 0, fitsWithClosingCosts: true };
  }

  // Opciones que sí caben en presupuesto aunque sean de segmento más económico
  if (fitsWithClosingCosts) {
    return {
      level: "near",
      distanceRatio:
        valorInmuebleObjetivo > 0
          ? (valorInmuebleObjetivo - precio) / valorInmuebleObjetivo
          : 0.4,
      fitsWithClosingCosts: true,
    };
  }

  // Ligeramente arriba del presupuesto descontando gastos (hasta +12% sobre valor objetivo)
  if (precio <= valorInmuebleObjetivo * 1.12) {
    return {
      level: "near",
      distanceRatio:
        valorInmuebleObjetivo > 0
          ? (precio - valorInmuebleObjetivo) / valorInmuebleObjetivo
          : 0.1,
      fitsWithClosingCosts: false,
    };
  }

  const distanceRatio =
    valorInmuebleObjetivo > 0
      ? Math.abs(precio - valorInmuebleObjetivo) / valorInmuebleObjetivo
      : 1;

  return { level: "far", distanceRatio, fitsWithClosingCosts: false };
}

export function contarOpcionesViablesPorPresupuesto(
  inventario: Propiedad[],
  presupuestoTotal: number,
  zonas?: string[]
): { totalViables: number; enZonasElegidas: number; nombresEjemplo: string[] } {
  const disponibles = inventario.filter(esPropiedadDisponible);
  const valorMaxInmueble = Math.max(
    0,
    presupuestoTotal - GASTOS_ESCRITURACION_MINIMOS
  );

  const viables = disponibles.filter(
    (p) =>
      typeof p.precio_desde === "number" &&
      p.precio_desde <= valorMaxInmueble * 1.08
  );

  const abiertoZonas =
    !zonas ||
    zonas.length === 0 ||
    zonas.includes("Abierto a recomendaciones");

  const enZona = abiertoZonas
    ? viables
    : viables.filter((p) => matchesZonaExacta(p.zona, zonas));

  const muestra = (enZona.length > 0 ? enZona : viables)
    .sort((a, b) => {
      if (a.prioridad_comercial !== b.prioridad_comercial) {
        return a.prioridad_comercial === "alta" ? -1 : 1;
      }
      return (
        (typeof a.precio_desde === "number" ? a.precio_desde : Infinity) -
        (typeof b.precio_desde === "number" ? b.precio_desde : Infinity)
      );
    })
    .slice(0, 3)
    .map((p) => p.nombre);

  return {
    totalViables: viables.length,
    enZonasElegidas: enZona.length,
    nombresEjemplo: muestra,
  };
}

interface EvaluatedProp {
  prop: Propiedad;
  tier: number;
  score: number;
  badges: string[];
}

function evaluarPropiedad(
  prop: Propiedad,
  respuestas: RespuestasDNC,
  abiertoZonas: boolean
): EvaluatedProp {
  let score = 0;
  const badges: string[] = [];

  const precio =
    typeof prop.precio_desde === "number" ? prop.precio_desde : null;

  // 1. ZONA
  let zoneMatch: "exact" | "nearby" | "open" | "none" = "open";
  if (!abiertoZonas) {
    if (matchesZonaExacta(prop.zona, respuestas.zonas)) {
      zoneMatch = "exact";
      score += 45;
      badges.push("✓ Zona elegida");
    } else if (matchesZonaCercana(prop.zona, respuestas.zonas)) {
      zoneMatch = "nearby";
      score += 18;
      badges.push("✓ Zona cercana a tu búsqueda");
    } else {
      zoneMatch = "none";
    }
  } else {
    score += 20;
  }

  // 2. PRESUPUESTO REAL (descontando $200,000 de gastos de escrituración)
  const budgetEval = evaluarPresupuestoReal(precio, respuestas.presupuestoTotal);

  if (budgetEval.level === "exact") {
    score += 36;
    badges.push("✓ Cabe en tu presupuesto (+ gastos)");
  } else if (budgetEval.level === "near") {
    score += 24;
    badges.push(
      budgetEval.fitsWithClosingCosts
        ? "✓ Por debajo de tu presupuesto"
        : "✓ Cerca de tu presupuesto"
    );
  } else {
    score += Math.max(0, Math.round(10 - budgetEval.distanceRatio * 15));
  }

  // 3. MODALIDAD
  if (respuestas.modalidad === "Abierto a ambas opciones") {
    if (prop.modalidad !== "POR_CONFIRMAR") {
      score += 12;
      badges.push(`✓ ${prop.modalidad}`);
    }
  } else if (prop.modalidad === respuestas.modalidad) {
    score += 18;
    badges.push(
      prop.modalidad === "Preventa"
        ? "✓ Esquema Preventa"
        : "✓ Entrega Inmediata"
    );
  } else if (prop.modalidad === "POR_CONFIRMAR") {
    score += 4;
  }

  // 4. RECÁMARAS
  const recTokens = parseNumericTokens(prop.recamaras);
  if (respuestas.recamaras === "Indistinto") {
    if (recTokens.length > 0) score += 4;
  } else if (recTokens.length > 0) {
    if (respuestas.recamaras === "1 recámara" && recTokens.includes(1)) {
      score += 10;
      badges.push("✓ 1 recámara");
    } else if (respuestas.recamaras === "2 recámaras" && recTokens.includes(2)) {
      score += 10;
      badges.push("✓ 2 recámaras");
    } else if (
      respuestas.recamaras === "3 o más recámaras" &&
      recTokens.some((n) => n >= 3)
    ) {
      score += 10;
      badges.push("✓ 3 recámaras");
    }
  } else {
    score += 4;
  }

  // 5. ESTACIONAMIENTOS
  const estTokens = parseNumericTokens(prop.estacionamientos);
  if (respuestas.estacionamientos === "Indistinto") {
    if (estTokens.length > 0) score += 3;
  } else if (estTokens.length > 0) {
    if (
      respuestas.estacionamientos === "1 cajón" &&
      estTokens.some((n) => n >= 1)
    ) {
      score += 6;
      badges.push("✓ 1+ estacionamiento");
    } else if (
      respuestas.estacionamientos === "2 o más cajones" &&
      estTokens.some((n) => n >= 2)
    ) {
      score += 6;
      badges.push("✓ 2 estacionamientos");
    }
  } else {
    score += 2;
  }

  // 6. AFINIDAD ESTRATÉGICA (Objetivo + Plusvalía en zonas clave + Triángulo DNC)
  const textBlob = stripAccents(
    `${prop.amenidades} ${prop.ventajas_comerciales} ${prop.zona}`
  );
  const zonaCanon = stripAccents(normalizarNombreZonaDisplay(prop.zona));
  const objLower = stripAccents(respuestas.objetivo);

  const esZonaAtractivaPlusvalia = [
    "ciudad granja",
    "americana",
    "providencia",
    "colomos providencia",
    "mezquitan / zona country",
    "andares",
    "moderna",
  ].includes(zonaCanon);

  if (objLower.includes("rentas")) {
    if (
      textBlob.includes("lock-off") ||
      textBlob.includes("estancia corta") ||
      textBlob.includes("airbnb") ||
      textBlob.includes("rentas") ||
      zonaCanon === "americana" ||
      zonaCanon === "ciudad granja" ||
      zonaCanon === "centro, guadalajara" ||
      zonaCanon === "moderna"
    ) {
      score += 5;
      badges.push("✓ Alto potencial de renta");
    }
  } else if (objLower.includes("plusvalia")) {
    if (prop.modalidad === "Preventa" || textBlob.includes("enganche")) {
      score += 5;
      badges.push("✓ Ideal para plusvalía");
    }
    if (esZonaAtractivaPlusvalia) {
      score += zonaCanon === "ciudad granja" ? 7 : 5;
    }
  } else if (objLower.includes("dejar de rentar")) {
    if (
      prop.modalidad === "Entrega Inmediata" ||
      textBlob.includes("infonavit") ||
      textBlob.includes("enganche desde 5%")
    ) {
      score += 5;
      badges.push("✓ Ideal para dejar de rentar");
    }
  } else if (objLower.includes("patrimonio")) {
    if (esZonaAtractivaPlusvalia) {
      score += zonaCanon === "ciudad granja" ? 6 : 4;
    }
    if (
      prop.amenidades !== "POR_CONFIRMAR" &&
      (textBlob.includes("alberca") ||
        textBlob.includes("parque") ||
        textBlob.includes("seguridad") ||
        textBlob.includes("gimnasio"))
    ) {
      score += 4;
      badges.push("✓ Sólido valor patrimonial");
    }
  }

  if (
    respuestas.noNegociable === "Confort y amenidades" &&
    prop.amenidades !== "POR_CONFIRMAR" &&
    prop.amenidades.split(",").length >= 4
  ) {
    score += 4;
    badges.push("✓ Amenidades completas");
  } else if (
    respuestas.noNegociable === "Presupuesto y pagos cómodos" &&
    (textBlob.includes("enganche") || textBlob.includes("infonavit"))
  ) {
    score += 3;
  }

  // 7. PRIORIDAD COMERCIAL BRICKHOUSE (Casillas, Kotica y Regina Central)
  if (prop.prioridad_comercial === "alta") {
    score += 18;
  }

  if (prop.imagen_url !== "POR_CONFIRMAR" && prop.imagen_url.startsWith("/")) {
    score += 1;
  }
  if (prop.tiene_brochure) {
    score += 1;
  }

  if (badges.length === 0 && prop.modalidad !== "POR_CONFIRMAR") {
    badges.push(`✓ ${prop.modalidad}`);
  }

  // 8. CÁLCULO DE TIER ESTRICTO
  let tier = 6;
  const priorizaPresupuesto =
    respuestas.noNegociable === "Presupuesto y pagos cómodos";

  if (abiertoZonas) {
    if (budgetEval.level === "exact") tier = 1;
    else if (budgetEval.level === "near") tier = 2;
    else tier = 3;
  } else {
    if (zoneMatch === "exact" && budgetEval.level === "exact") {
      tier = 1;
    } else if (zoneMatch === "exact" && budgetEval.level === "near") {
      tier = 2;
    } else if (zoneMatch === "exact") {
      tier = priorizaPresupuesto ? 4 : 3;
    } else if (zoneMatch === "nearby" && budgetEval.level === "exact") {
      tier = priorizaPresupuesto ? 3 : 4;
    } else if (zoneMatch === "nearby" && budgetEval.level === "near") {
      tier = 5;
    } else if (zoneMatch === "nearby") {
      tier = 6;
    } else {
      tier = budgetEval.level === "exact" ? 7 : 8;
    }
  }

  return {
    prop,
    tier,
    score,
    badges: badges.slice(0, 4),
  };
}

/**
 * Devuelve un pool acotado de las mejores candidatas reales (por defecto 6) para que Gemini
 * lea todo el diagnóstico completo del cliente y elija las 3 mejores + designe la #1 Más Recomendable.
 */
export function seleccionarCandidatasParaIA(
  inventario: Propiedad[],
  respuestas: RespuestasDNC,
  limite = 6
): PropiedadMatch[] {
  const candidatas = inventario.filter(esPropiedadDisponible);
  const universo = candidatas.length > 0 ? candidatas : inventario;

  const abiertoZonas =
    respuestas.zonas.length === 0 ||
    respuestas.zonas.includes("Abierto a recomendaciones");

  const evaluated = universo.map((prop) =>
    evaluarPropiedad(prop, respuestas, abiertoZonas)
  );

  evaluated.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    if (b.score !== a.score) return b.score - a.score;
    const priceA =
      typeof a.prop.precio_desde === "number" ? a.prop.precio_desde : Infinity;
    const priceB =
      typeof b.prop.precio_desde === "number" ? b.prop.precio_desde : Infinity;
    return priceA - priceB;
  });

  const selected = evaluated.slice(0, limite);
  const maxReference = abiertoZonas ? 114 : 144;

  return selected.map((item) => {
    const rawPct = Math.round((item.score / maxReference) * 100);
    const tierBounds: [number, number] =
      item.tier === 1
        ? [88, 99]
        : item.tier === 2
          ? [79, 87]
          : item.tier <= 4
            ? [70, 78]
            : [60, 69];
    const [tierFloor, tierCap] = tierBounds;
    const matchScore = Math.min(tierCap, Math.max(tierFloor, rawPct));

    return {
      propiedad: item.prop,
      matchScore,
      matchBadges: item.badges,
    };
  });
}

export function seleccionarMejoresPropiedades(
  inventario: Propiedad[],
  respuestas: RespuestasDNC
): PropiedadMatch[] {
  return seleccionarCandidatasParaIA(inventario, respuestas, 3);
}
