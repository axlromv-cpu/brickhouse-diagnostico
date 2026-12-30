export type ModalidadPropiedad =
  | "Preventa"
  | "Entrega Inmediata"
  | "POR_CONFIRMAR";

export interface Propiedad {
  id: string;
  nombre: string;
  zona: string;
  modalidad: ModalidadPropiedad;
  fecha_entrega: string;
  precio_desde: number | "POR_CONFIRMAR";
  recamaras: string;
  estacionamientos: string;
  imagen_url: string;
  amenidades: string;
  ventajas_comerciales: string;
  tiene_brochure: boolean;
  prioridad_comercial: "alta" | "normal";
}

export type ObjetivoPatrimonial =
  | "Dejar de rentar y tener hogar propio"
  | "Generar patrimonio familiar a largo plazo"
  | "Invertir para generar rentas constantes"
  | "Invertir por plusvalía y multiplicar capital";

export type NoNegociableDNC =
  | "Ubicación y conectividad"
  | "Espacio (recámaras y amplitud)"
  | "Confort y amenidades"
  | "Presupuesto y pagos cómodos";

export type RetoPrincipal =
  | "No sé qué zonas o desarrollos realmente convienen"
  | "Aprovechar al máximo mi enganche o mensualidad"
  | "Evitar riesgos y comprar con respaldo real"
  | "Encontrar alta rentabilidad y demanda comprobada";

export type FormaPago =
  | "Recurso propio"
  | "Esquema mixto (recurso propio y crédito)"
  | "Crédito hipotecario ya preaprobado"
  | "Crédito hipotecario por estimación";

export interface DesgloseGastoCierre {
  concepto: string;
  porcentajeTexto: string;
  montoEstimado: number;
}

export interface EstimacionFinanciera {
  presupuestoTotal: number;
  porcentajeGastos: number;
  gastosEstimados: number;
  desgloseGastos: DesgloseGastoCierre[];
  valorMaximoInmueble: number;
  formaPago: FormaPago;
  requiereCredito: boolean;
  montoCreditoTotal: number;
  mensualidadCreditoTotal: number;
  ingresoMensualCreditoTotal: number;
  engancheSugerido15: number;
  montoCreditoConEnganche: number;
  mensualidadConEnganche: number;
  ingresoMensualConEnganche: number;
  notaCargaCrediticia: string;
}

export interface RespuestasDNC {
  objetivo: ObjetivoPatrimonial;
  noNegociable: NoNegociableDNC;
  retoPrincipal: RetoPrincipal;
  modalidad:
    | "Preventa"
    | "Entrega Inmediata"
    | "Abierto a ambas opciones";
  urgencia:
    | "Este mes"
    | "En 1 a 3 meses"
    | "En 3 a 6 meses"
    | "Solo estoy explorando el mercado";
  zonas: string[];
  presupuestoTotal: number;
  presupuestoLabel: string;
  formaPago: FormaPago;
  recamaras: "1 recámara" | "2 recámaras" | "3 o más recámaras" | "Indistinto";
  estacionamientos: "1 cajón" | "2 o más cajones" | "Indistinto";
  nombre: string;
  correo: string;
}

export interface PropiedadMatch {
  propiedad: Propiedad;
  matchScore: number;
  matchBadges: string[];
}

export interface AnalisisNecesidadesIA {
  que_necesitas_priorizar: string;
  estrategia_financiera: string;
  siguiente_paso_recomendado: string;
}

export interface RecomendacionIA {
  id_propiedad: string;
  por_que_encaja: string;
  beneficios_clave: string[];
}

export interface PropiedadRecomendada extends PropiedadMatch {
  es_mejor_opcion: boolean;
  razon_mejor_opcion?: string;
  por_que_encaja: string;
  beneficios_clave: string[];
}

export interface DiagnosticoResponse {
  resumen_perfil: string;
  analisis_necesidades: AnalisisNecesidadesIA;
  estimacion_financiera: EstimacionFinanciera;
  mejor_opcion: PropiedadRecomendada;
  otras_opciones: PropiedadRecomendada[];
  recomendaciones: PropiedadRecomendada[];
  total_evaluadas: number;
  fuente_inventario: "google_sheets" | "local_json";
  ai_powered: boolean;
  email_status: "sent" | "not_configured" | "failed";
}

export interface ConversacionTurnoResponse {
  reaccion: string;
  pregunta: string;
  subtitulo: string;
  ai_powered: boolean;
  opciones_viables_count?: number;
  estimacion_financiera?: EstimacionFinanciera;
}
