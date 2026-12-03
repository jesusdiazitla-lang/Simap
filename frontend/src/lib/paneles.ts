/**
 * Paneles por rol e indicadores del gerente (08-fase5, secciones 8.4 y 10; RF-27, RF-28).
 *
 * La API arma el panel del rol de la sesión: este módulo solo trae los widgets y les da formato.
 * Las razones llegan ya armadas sobre los totales del periodo; aquí no se recalcula nada, solo se
 * escribe sin engañar (10.3): un dato ausente es «—», una razón sin denominador es «sin datos», y el
 * MTBF nunca aparece sin su respaldo.
 */

import { llamar } from "@/lib/api";
import { ZONA } from "@/lib/formato";
import { dinero } from "@/lib/inventario";

export type EstadoWidget = "ok" | "degradado";

export interface Widget<T> {
  readonly estado: EstadoWidget;
  /** Solo un código corto: el detalle del error queda en el registro del servidor (RNF-02). */
  readonly motivo?: "error" | "tiempo_agotado";
  readonly datos: T | null;
  readonly ms: number;
}

export interface MiLectura {
  readonly id: string;
  readonly equipo: string;
  readonly codigo: string;
  readonly valor: number;
  readonly capturado_en: string;
  readonly estado: "registrada" | "en_revision" | "reinicio" | "descartada";
}

export interface MiAlerta {
  readonly id: string;
  readonly equipo: string;
  readonly codigo: string;
  readonly sintoma: string;
  readonly capturado_en: string;
  readonly estado: "pendiente" | "revisada" | "descartada" | "convertida_en_orden";
}

export interface OrdenPanel {
  readonly id: string;
  readonly numero: number;
  readonly estado: "reportada" | "en_taller" | "reparada";
  readonly es_predictiva: boolean;
  readonly equipo: string;
  readonly codigo: string;
  readonly planta: string | null;
  readonly componente: string;
  readonly fecha_falla: string;
  readonly horas_abierta?: number;
  readonly reparada_en?: string;
  readonly tipo_intervencion?: string;
}

export interface Contadores {
  readonly alertas_campo: number;
  readonly alertas_sistema: number;
  readonly ordenes_abiertas: number;
  readonly lecturas_por_confirmar: number;
}

export interface AlertaCampoPanel {
  readonly id: string;
  readonly equipo: string;
  readonly codigo: string;
  readonly planta: string | null;
  readonly sintoma: string;
  readonly capturado_en: string;
  readonly reporto: string;
}

export interface AlertaSistemaPanel {
  readonly id: string;
  readonly tipo: "riesgo" | "reorden";
  readonly estado: "activa" | "reconocida";
  readonly riesgo: number | null;
  readonly creada_en: string;
  readonly equipo: string | null;
  readonly componente: string | null;
  readonly repuesto: string | null;
  readonly repuesto_codigo: string | null;
  readonly stock: number | null;
  readonly stock_minimo: number | null;
}

export interface Resumen {
  readonly horas_calendario: number;
  readonly paradas_total_h: number;
  readonly paradas_falla_h: number;
  readonly paradas_planificadas_h: number;
  readonly disponibilidad: number | null;
  readonly disponibilidad_sin_planificadas: number | null;
  readonly utilizacion: number | null;
  readonly horas_operadas: number;
  readonly fallas: number;
  readonly fallas_en_revision: number;
  readonly mtbf_h: number | null;
  readonly mtbf_es_cota_inferior: boolean;
  readonly mtbf_ic: readonly [number, number | null] | null;
  readonly fallas_cerradas: number;
  readonly mttr_h: number | null;
  readonly planificadas_cerradas: number;
  readonly costo_fallas: string;
  readonly costo_planificadas: string;
  readonly costo_total: string;
  readonly porcentaje_planificado: number | null;
}

export interface MesIndicador {
  /** Primer día del mes (`AAAA-MM-DD`), en la zona de la plataforma. */
  readonly mes: string;
  readonly equipos: number;
  readonly horas_calendario: number;
  readonly paradas_total_h: number;
  readonly paradas_falla_h: number;
  readonly fallas: number;
  readonly horas_operadas: number;
  readonly costo_fallas: string;
  readonly costo_planificadas: string;
}

/** Un mes de la serie de tendencia, con sus razones ya calculadas (minigráficas del inicio). */
export interface PuntoTendencia {
  readonly mes: string;
  /** El mes en curso: va a medias y se marca como parcial. */
  readonly parcial: boolean;
  readonly disponibilidad: number | null;
  readonly mtbf_h: number | null;
  readonly mttr_h: number | null;
  readonly costo_total: string;
  readonly porcentaje_planificado: number | null;
  readonly fallas: number;
}

export interface Indicadores {
  readonly desde: string;
  readonly hasta: string;
  readonly resumen: Resumen;
  readonly meses: readonly MesIndicador[];
  /** El periodo de la misma duración justo antes, para comparar. */
  readonly anterior?: { readonly desde: string; readonly hasta: string; readonly resumen: Resumen };
  /** Los últimos 12 meses, independientes del filtro de periodo. */
  readonly serie?: readonly PuntoTendencia[];
  readonly meses_tendencia?: readonly MesIndicador[];
}

/** «Requiere atención» del inicio: el estado actual, no el del periodo. */
export interface Atencion {
  readonly fallas_abiertas: { readonly valor: number; readonly antiguedad_dias: number | null };
  readonly riesgo_alto: { readonly valor: number; readonly sin_orden: number; readonly umbral: number };
  readonly alertas_sin_atender: { readonly valor: number; readonly de_riesgo: number };
  readonly por_autorizar: { readonly valor: number; readonly antiguedad_dias: number | null };
  readonly lecturas_por_revisar: { readonly valor: number };
  readonly repuestos_bajo_minimo: { readonly valor: number; readonly sin_stock: number };
  readonly actualizado: string;
}

export interface RepuestoCosto {
  readonly codigo: string;
  readonly nombre: string;
  readonly unidades: number;
  readonly costo: string;
}

export interface RiesgoTop {
  readonly activo_id: string;
  readonly equipo: string;
  readonly codigo: string;
  readonly planta: string | null;
  readonly criticidad: "alta" | "media" | "baja" | null;
  readonly componente: string;
  readonly riesgo: number;
  readonly confianza: "baja" | "media" | "alta" | null;
  readonly fuente: "previo" | "mixto" | "empresa" | null;
  readonly n_eventos: number | null;
  readonly horizonte_horas: number | null;
  /** Umbral de alerta de la empresa: el nivel se lee contra él. */
  readonly umbral: number | null;
  readonly calculado_en: string;
  /** Orden predictiva abierta del equipo, si ya la hay. */
  readonly orden?: { readonly id: string; readonly numero: number; readonly estado: string } | null;
  /** Alerta de riesgo sin atender: desde ella se crea la orden predictiva. */
  readonly alerta_id?: string | null;
}

export interface Cobertura {
  readonly equipos_activos: number;
  readonly con_riesgo: number;
  readonly sin_edad: number;
  readonly sin_modelo_o_sin_componentes: number;
}

export interface Salud {
  readonly ultimo_calculo: string | null;
  readonly pares_sin_edad: number;
  readonly pares_sin_modelo: number;
  readonly modelos_confianza_baja: number;
  readonly repuestos_bajo_minimo: number;
  readonly lecturas_por_confirmar: number;
  readonly usuarios_activos: number;
  readonly prediccion_configurada: boolean;
}

export interface WidgetsPanel {
  readonly mis_lecturas?: Widget<readonly MiLectura[]>;
  readonly mis_alertas?: Widget<readonly MiAlerta[]>;
  readonly cola_taller?: Widget<readonly OrdenPanel[]>;
  readonly mis_trabajos?: Widget<readonly OrdenPanel[]>;
  readonly contadores?: Widget<Contadores>;
  readonly alertas_campo?: Widget<readonly AlertaCampoPanel[]>;
  readonly alertas_sistema?: Widget<readonly AlertaSistemaPanel[]>;
  readonly ordenes_abiertas?: Widget<readonly OrdenPanel[]>;
  readonly indicadores?: Widget<Indicadores>;
  readonly repuestos_costo?: Widget<readonly RepuestoCosto[]>;
  readonly riesgo_top?: Widget<readonly RiesgoTop[]>;
  readonly riesgo_cobertura?: Widget<Cobertura>;
  readonly salud?: Widget<Salud>;
  readonly atencion?: Widget<Atencion>;
}

export interface Panel {
  readonly rol: string;
  readonly widgets: WidgetsPanel;
  readonly degradados: readonly string[];
  readonly desde: string;
  readonly hasta: string;
  readonly planta: string | null;
}

export interface FiltrosPanel {
  readonly planta?: string;
  readonly desde?: string;
  readonly hasta?: string;
}

// --- Período rápido del inicio (especificación §4, bloque 1) ---------------------------------------

export const PERIODOS = ["7d", "30d", "90d", "12m", "personalizado"] as const;
export type Periodo = (typeof PERIODOS)[number];

export const ETIQUETA_PERIODO: Readonly<Record<Periodo, string>> = {
  "7d": "7 d",
  "30d": "30 d",
  "90d": "90 d",
  "12m": "12 m",
  personalizado: "Personalizado",
};

/** Por defecto el inicio mira los últimos 30 días, no los 12 meses de la API. */
export const PERIODO_POR_DEFECTO: Periodo = "30d";

const DIAS: Partial<Record<Periodo, number>> = { "7d": 7, "30d": 30, "90d": 90 };

/** Fecha `AAAA-MM-DD` en la zona de la plataforma, no en la del aparato. */
export function hoyEnPlanta(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).format(ahora);
}

function restarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const x = new Date(Date.UTC(a, m - 1, d - dias));
  return x.toISOString().slice(0, 10);
}

/**
 * Las fechas que se piden a la API para un periodo rápido. Los dos extremos son días completos
 * (`hasta` incluido), así que «30 d» son hoy y los 29 anteriores. «12 m» no manda fechas: es el
 * defecto de la API (12 meses calendario, el actual incluido). «Personalizado» usa las de la URL.
 */
export function rangoDelPeriodo(
  periodo: Periodo,
  personalizado: { readonly desde?: string; readonly hasta?: string },
  hoy: string = hoyEnPlanta(),
): { readonly desde?: string; readonly hasta?: string } {
  const dias = DIAS[periodo];
  if (dias !== undefined) return { desde: restarDias(hoy, dias - 1), hasta: hoy };
  if (periodo === "personalizado") return personalizado;
  return {};
}

export function leerPanel(filtros: FiltrosPanel, signal?: AbortSignal): Promise<Panel> {
  const q = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) if (valor) q.set(clave, valor);
  const texto = q.toString();
  return llamar<Panel>(`/panel${texto ? `?${texto}` : ""}`, { signal });
}

export function listarPlantas(signal?: AbortSignal): Promise<readonly string[]> {
  return llamar<readonly string[]>("/plantas", { signal });
}

// --- Formato (10.3) -------------------------------------------------------------------------------

const LOCAL = "es-DO";
export const VACIO = "—";

/** 0.9972 → «99.7 %». Una razón sin denominador no es 100 %: «sin datos». */
export function porcentajeFino(valor: number | null, decimales = 1): string {
  if (valor === null) return "sin datos";
  return `${(valor * 100).toLocaleString(LOCAL, { minimumFractionDigits: decimales, maximumFractionDigits: decimales })} %`;
}

/** 3840.4 → «3,840 h»; 15.62 → «15.6 h». Con menos de 100 h, un decimal. */
export function horasCortas(valor: number | null): string {
  if (valor === null) return VACIO;
  const decimales = Math.abs(valor) < 100 ? 1 : 0;
  return `${valor.toLocaleString(LOCAL, { minimumFractionDigits: decimales, maximumFractionDigits: decimales })} h`;
}

export function entero(valor: number): string {
  return valor.toLocaleString(LOCAL);
}

export { dinero };

/** «2026-10-01» → «oct. 2026», cortado en la zona de la plataforma (decisión 11). */
export function etiquetaMes(mes: string, conAnio = true): string {
  const [a, m] = mes.split("-").map(Number);
  // Mediodía en Santo Domingo: lejos de cualquier medianoche, el mes no puede correrse.
  const fecha = new Date(Date.UTC(a, m - 1, 1, 16));
  return fecha.toLocaleDateString(LOCAL, { month: "short", ...(conAnio ? { year: "numeric" } : {}), timeZone: ZONA });
}

export interface TextoMtbf {
  readonly valor: string;
  readonly nota: string;
}

/**
 * El MTBF nunca se muestra como un número pelado. Sin fallas no existe: se dice «al menos» con el
 * límite inferior. Con fallas, va con cuántas lo respaldan y su intervalo del 90 %.
 */
export function textoMtbf(r: Pick<Resumen, "mtbf_h" | "mtbf_es_cota_inferior" | "mtbf_ic" | "horas_operadas" | "fallas">): TextoMtbf {
  if (r.horas_operadas <= 0) return { valor: VACIO, nota: "Sin horas operadas en el periodo" };
  if (r.mtbf_es_cota_inferior || r.mtbf_h === null) {
    const piso = r.mtbf_ic ? r.mtbf_ic[0] : r.horas_operadas;
    return { valor: `≥ ${horasCortas(piso)}`, nota: "Sin fallas en el periodo: al menos este valor (95 % de confianza)" };
  }
  const ic = r.mtbf_ic;
  const rango = ic ? ` · IC 90 %: ${horasCortas(ic[0])} a ${ic[1] === null ? "sin tope" : horasCortas(ic[1])}` : "";
  return { valor: horasCortas(r.mtbf_h), nota: `${entero(r.fallas)} ${r.fallas === 1 ? "falla" : "fallas"}${rango}` };
}

export const ETIQUETA_LECTURA: Readonly<Record<MiLectura["estado"], string>> = {
  registrada: "Registrada",
  en_revision: "En revisión",
  reinicio: "Reinicio",
  descartada: "Descartada",
};

export const ETIQUETA_ALERTA: Readonly<Record<MiAlerta["estado"], string>> = {
  pendiente: "Pendiente de revisión",
  revisada: "Revisada",
  descartada: "Descartada",
  convertida_en_orden: "Se abrió una orden",
};

export const ETIQUETA_SINTOMA: Readonly<Record<string, string>> = {
  ruido: "Ruido",
  vibracion: "Vibración",
  calor: "Calor",
  olor: "Olor",
  fuga: "Fuga",
  otro: "Otro",
};
