"use client";

/**
 * Panel de cada rol (08-fase5, sección 10; RF-27, RF-28).
 *
 * Una sola ruta que muestra la vista del rol de la sesión: el operario, sus lecturas y alertas y en
 * qué quedaron; el técnico, la cola del taller; el supervisor, lo que espera revisión; el gerente,
 * los indicadores, el riesgo y los costos; el administrador, lo del supervisor y lo del gerente más
 * el estado de la plataforma. El rol lo decide la API con la sesión, no esta página.
 *
 * Cada sección es un widget independiente: si uno no está disponible (por ejemplo, porque el
 * cálculo de riesgo cayó), esa sección lo dice sin mostrar el error y el resto sigue (RNF-02).
 *
 * Los filtros viven en la URL: recargar o compartir el enlace conserva lo que se está mirando. El
 * de planta ordena la vista; no limita lo que el usuario puede ver (decisión 1), y lo explica un ⓘ.
 *
 * REDISEÑO DEL INICIO, FASE 1 (gerencia y administración)
 * -------------------------------------------------------
 * Primero la acción y después el análisis: «Requiere atención» (estado actual), los equipos de
 * mayor riesgo con su orden y el botón para crearla, los indicadores del periodo comparados con el
 * anterior y con su tendencia, y la tendencia de 12 meses. Periodo rápido 7 d · 30 d · 90 d · 12 m ·
 * personalizado, por defecto 30 d, aplicado al pulsarlo y guardado en la URL (`?periodo=30d`).
 */

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";

import { Boton } from "@/components/boton";
import { BarraProbabilidad, Contador, Explicacion, Indicador, type Variacion } from "@/components/inicio";
import { Segmento } from "@/components/segmento";
import { EstadoAlertaInsignia, EstadoOrdenInsignia, Insignia } from "@/components/estado";
import { GraficaCosto, GraficaDisponibilidad } from "@/components/graficas";
import { IconoAviso } from "@/components/iconos";
import { Panel } from "@/components/marco";
import { Esqueleto, Pantalla } from "@/components/pantalla";
import { ConfianzaInsignia, NivelRiesgo } from "@/components/riesgo";
import { ErrorApi } from "@/lib/api";
import type { Usuario } from "@/lib/auth";
import { fecha, fechaHora, hace, horas } from "@/lib/formato";
import { numeroOrden } from "@/lib/ordenes";
import {
  ETIQUETA_LECTURA,
  ETIQUETA_SINTOMA,
  VACIO,
  dinero,
  entero,
  horasCortas,
  leerPanel,
  listarPlantas,
  porcentajeFino,
  textoMtbf,
  ETIQUETA_PERIODO,
  PERIODOS,
  PERIODO_POR_DEFECTO,
  rangoDelPeriodo,
  type Atencion,
  type Periodo,
  type PuntoTendencia,
  type Resumen,
  type AlertaCampoPanel,
  type AlertaSistemaPanel,
  type Cobertura,
  type Contadores,
  type FiltrosPanel,
  type Indicadores,
  type MiAlerta,
  type MiLectura,
  type OrdenPanel,
  type Panel as DatosPanel,
  type RepuestoCosto,
  type RiesgoTop,
  type Salud,
  type Widget,
} from "@/lib/paneles";
import { crearOrdenPredictiva, nivel, porcentaje } from "@/lib/prediccion";

const TITULO_POR_ROL: Readonly<Record<string, string>> = {
  operario: "Mi panel",
  tecnico_taller: "Panel del taller",
  supervisor: "Panel del supervisor",
  gerente: "Panel principal",
  administrador: "Panel principal",
};

/** Roles que pueden crear la orden predictiva desde una alerta de riesgo (como en su bandeja). */
const CREAN_ORDEN = new Set(["supervisor", "administrador"]);

/** Periodo pedido en la URL; sin él, el defecto del inicio (30 d), o «personalizado» si hay fechas. */
function periodoDeLaUrl(p: URLSearchParams): Periodo {
  const v = p.get("periodo");
  if (v !== null && (PERIODOS as readonly string[]).includes(v)) return v as Periodo;
  return p.get("desde") || p.get("hasta") ? "personalizado" : PERIODO_POR_DEFECTO;
}

/** Roles con filtro de planta, y los que además filtran por periodo (10.1). */
const CON_PLANTA = new Set(["supervisor", "gerente", "administrador"]);
const CON_PERIODO = new Set(["gerente", "administrador"]);

export default function PanelPage() {
  return (
    <Pantalla cargando="Cargando tu panel">
      {(usuario) => (
        <Suspense fallback={<Esqueleto />}>
          <Inicio usuario={usuario} />
        </Suspense>
      )}
    </Pantalla>
  );
}

/** Cada resultado recuerda con qué filtros se pidió: si ya no son los de la URL, se está cargando. */
type Carga =
  | { readonly tipo: "cargando" }
  | { readonly tipo: "listo"; readonly clave: string; readonly panel: DatosPanel; readonly en: string }
  | { readonly tipo: "error"; readonly clave: string; readonly mensaje: string; readonly periodo: boolean };

function Inicio({ usuario }: { readonly usuario: Usuario }) {
  const parametros = useSearchParams();
  const conPeriodo = CON_PERIODO.has(usuario.rol);
  const periodo = periodoDeLaUrl(parametros);
  const personalizado = {
    desde: parametros.get("desde") ?? undefined,
    hasta: parametros.get("hasta") ?? undefined,
  };
  const rango = conPeriodo ? rangoDelPeriodo(periodo, personalizado) : {};
  const filtros: FiltrosPanel = { planta: parametros.get("planta") ?? undefined, ...rango };
  const clave = `${parametros.toString()}|${rango.desde ?? ""}|${rango.hasta ?? ""}`;
  const [ultima, setUltima] = useState<Carga>({ tipo: "cargando" });
  const carga: Carga = ultima.tipo !== "cargando" && ultima.clave === clave ? ultima : { tipo: "cargando" };

  useEffect(() => {
    const control = new AbortController();
    leerPanel(filtros, control.signal)
      .then((panel) => setUltima({ tipo: "listo", clave, panel, en: new Date().toISOString() }))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        const invalido = e instanceof ErrorApi && e.estado === 422;
        setUltima({
          tipo: "error",
          clave,
          periodo: invalido,
          mensaje: invalido
            ? "Revisa las fechas: el inicio debe ser anterior al fin, sin pasar de 24 meses ni estar en el futuro."
            : e instanceof ErrorApi
              ? e.message
              : "No se pudo cargar el panel.",
        });
      });
    return () => control.abort();
    // `clave` resume los filtros de la URL y el rango calculado: se recarga cuando cambia cualquiera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  const titulo = TITULO_POR_ROL[usuario.rol] ?? "Tu panel";
  const degradados = carga.tipo === "listo" ? carga.panel.degradados.length : 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-[0.8125rem] text-texto-tenue">
          {carga.tipo === "listo" ? contexto(carga.panel, periodo, conPeriodo, carga.en) : `Sesión de ${usuario.nombre}`}
        </p>
        <h1 className="text-[2rem] font-semibold leading-10 tracking-[-0.01em] text-texto">{titulo}</h1>
        {degradados > 0 ? (
          <p role="status" className="flex items-start gap-2 pt-1 text-[0.875rem] leading-5 text-texto">
            <IconoAviso className="mt-0.5 h-4 w-4 shrink-0 text-estado-aviso" />
            {degradados === 1
              ? "1 sección no está disponible ahora; el resto funciona con normalidad."
              : `${degradados} secciones no están disponibles ahora; el resto funciona con normalidad.`}
          </p>
        ) : null}
      </header>

      {CON_PLANTA.has(usuario.rol) ? (
        <Filtros conPeriodo={conPeriodo} periodo={periodo} actuales={{ planta: filtros.planta, ...personalizado }} />
      ) : null}

      {carga.tipo === "cargando" ? (
        <Panel nivel={2} titulo="Cargando">
          <Esqueleto filas={4} />
        </Panel>
      ) : carga.tipo === "error" ? (
        <Panel nivel={2} titulo={carga.periodo ? "Ese periodo no es válido" : "No se pudo cargar el panel"}>
          <p role="alert" className="text-[0.9375rem] leading-6 text-error">
            {carga.mensaje}
          </p>
        </Panel>
      ) : (
        <Secciones panel={carga.panel} en={carga.en} rol={usuario.rol} />
      )}

      {conPeriodo ? null : (
        <Panel nivel={2} titulo="Tu cuenta">
          <Link
            href="/panel/clave"
            className="inline-flex h-11 items-center rounded-[var(--radius-control)] border border-borde-control px-4 text-[0.875rem] font-medium text-texto transition-colors hover:bg-superficie-alterna"
          >
            Cambiar contraseña
          </Link>
        </Panel>
      )}
    </div>
  );
}

/** «Planta Norte · últimos 30 días (22 oct – 21 nov 2026) · actualizado hace 4 min» (resuelve D5). */
function contexto(panel: DatosPanel, periodo: Periodo, conPeriodo: boolean, en: string): string {
  const planta = panel.planta ?? "Todas las plantas";
  const actualizado = `actualizado ${hace(en)}`;
  if (!conPeriodo) return `${planta} · ${actualizado}`;
  const fin = new Date(new Date(panel.hasta).getTime() - 1).toISOString();
  const rango = `${fecha(panel.desde)} – ${fecha(fin)}`;
  const nombre =
    periodo === "personalizado"
      ? "periodo personalizado"
      : periodo === "12m"
        ? "últimos 12 meses"
        : `últimos ${ETIQUETA_PERIODO[periodo].replace(" d", " días")}`;
  return `${planta} · ${nombre} (${rango}) · ${actualizado}`;
}

// --- Filtros ----------------------------------------------------------------------------------------

function Filtros({
  conPeriodo,
  periodo,
  actuales,
}: {
  readonly conPeriodo: boolean;
  readonly periodo: Periodo;
  readonly actuales: FiltrosPanel;
}) {
  const router = useRouter();
  const ruta = usePathname();
  const [plantas, setPlantas] = useState<readonly string[]>([]);
  const [desde, setDesde] = useState(actuales.desde ?? "");
  const [hasta, setHasta] = useState(actuales.hasta ?? "");

  useEffect(() => {
    const control = new AbortController();
    listarPlantas(control.signal)
      .then(setPlantas)
      .catch(() => setPlantas([]));
    return () => control.abort();
  }, []);

  /** Cambia un filtro en la URL y deja los demás; sin botón «Aplicar» (bloque 1). */
  function ir(cambios: Readonly<Record<string, string | undefined>>): void {
    const q = new URLSearchParams();
    const base: Record<string, string | undefined> = {
      planta: actuales.planta,
      periodo: conPeriodo ? periodo : undefined,
      desde: periodo === "personalizado" ? actuales.desde : undefined,
      hasta: periodo === "personalizado" ? actuales.hasta : undefined,
      ...cambios,
    };
    for (const [k, v] of Object.entries(base)) if (v) q.set(k, v);
    if (base.periodo !== "personalizado") {
      q.delete("desde");
      q.delete("hasta");
    }
    const texto = q.toString();
    router.replace(texto ? `${ruta}?${texto}` : ruta);
  }

  const caja =
    "h-11 rounded-[var(--radius-control)] border border-borde-fuerte bg-superficie px-3 text-[0.9375rem] text-texto focus:border-accion focus:outline-none focus:ring-2 focus:ring-[var(--accion-halo)]";

  return (
    <section aria-label="Filtros" className="flex flex-col gap-3 rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="flex items-center gap-3 text-[0.875rem] font-semibold text-texto">
          Planta
          <select value={actuales.planta ?? ""} onChange={(e) => ir({ planta: e.target.value || undefined })} className={caja}>
            <option value="">Todas</option>
            {plantas.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        {conPeriodo ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[0.875rem] font-semibold text-texto">Periodo</span>
            <Segmento
              nombre="periodo"
              leyenda="Periodo de los indicadores"
              opciones={PERIODOS.map((p) => [p, ETIQUETA_PERIODO[p]] as const)}
              valor={periodo}
              alCambiar={(p) => ir({ periodo: p, desde: undefined, hasta: undefined })}
            />
          </div>
        ) : null}
        <div className="ml-auto">
          <Explicacion titulo="Sobre los filtros">
            <p>
              El filtro de planta ordena la vista: no limita lo que tu usuario puede ver. El periodo solo afecta a los
              indicadores; «Requiere atención» y el riesgo muestran siempre el estado actual.
            </p>
          </Explicacion>
        </div>
      </div>
      {conPeriodo && periodo === "personalizado" ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            ir({ periodo: "personalizado", desde: desde || undefined, hasta: hasta || undefined });
          }}
        >
          <label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-texto">
            Desde
            <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={caja} />
          </label>
          <label className="flex flex-col gap-1.5 text-[0.8125rem] font-medium text-texto">
            Hasta
            <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={caja} />
          </label>
          <Boton tipo="submit" variante="secundario" deshabilitado={!desde && !hasta}>
            Ver este rango
          </Boton>
        </form>
      ) : null}
    </section>
  );
}

// --- Secciones por rol ------------------------------------------------------------------------------

function Secciones({ panel, en, rol }: { readonly panel: DatosPanel; readonly en: string; readonly rol: string }) {
  const w = panel.widgets;
  const atencion = w.atencion?.estado === "ok" ? w.atencion.datos : null;
  return (
    <div className="flex flex-col gap-6">
      {w.atencion ? <SeccionAtencion widget={w.atencion} /> : null}
      {w.riesgo_top ? <SeccionRiesgo widget={w.riesgo_top} cobertura={w.riesgo_cobertura} creaOrden={CREAN_ORDEN.has(rol)} /> : null}
      {w.indicadores ? <SeccionIndicadores widget={w.indicadores} fallasAbiertas={atencion?.fallas_abiertas.valor ?? null} /> : null}
      {w.repuestos_costo ? <SeccionRepuestos widget={w.repuestos_costo} /> : null}
      {/* Con «Requiere atención» los contadores del supervisor sobran: dirían lo mismo dos veces. */}
      {w.contadores && !w.atencion ? <SeccionContadores widget={w.contadores} /> : null}
      {w.alertas_campo ? <SeccionAlertasCampo widget={w.alertas_campo} /> : null}
      {w.alertas_sistema ? <SeccionAlertasSistema widget={w.alertas_sistema} /> : null}
      {w.ordenes_abiertas ? (
        <SeccionOrdenes titulo="Órdenes abiertas" descripcion="Reportadas, en taller o por autorizar; la más antigua arriba." widget={w.ordenes_abiertas} abierta />
      ) : null}
      {w.cola_taller ? (
        <SeccionOrdenes titulo="Cola del taller" descripcion="Primero las fallas, la más antigua arriba; después los cambios planificados." widget={w.cola_taller} />
      ) : null}
      {w.mis_trabajos ? <SeccionMisTrabajos widget={w.mis_trabajos} /> : null}
      {w.mis_lecturas ? <SeccionMisLecturas widget={w.mis_lecturas} /> : null}
      {w.mis_alertas ? <SeccionMisAlertas widget={w.mis_alertas} /> : null}
      {w.salud ? <SeccionSalud widget={w.salud} en={en} /> : null}
    </div>
  );
}

// --- Inicio: requiere atención (bloque 3) -------------------------------------------------------------

function dias(n: number | null): string {
  if (n === null) return "";
  return n === 0 ? "de hoy" : n === 1 ? "de hace 1 día" : `de hace ${entero(n)} días`;
}

function SeccionAtencion({ widget }: { readonly widget: Widget<Atencion> }) {
  if (widget.estado !== "ok" || widget.datos === null) {
    return (
      <section aria-labelledby="t-atencion" className="flex flex-col gap-3">
        <h2 id="t-atencion" className="text-[1.1875rem] font-semibold text-texto">Requiere atención</h2>
        <ErrorParcial />
      </section>
    );
  }
  const a = widget.datos;
  const total =
    a.fallas_abiertas.valor + a.riesgo_alto.valor + a.alertas_sin_atender.valor + a.por_autorizar.valor +
    a.lecturas_por_revisar.valor + a.repuestos_bajo_minimo.valor;
  return (
    <section aria-labelledby="t-atencion" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 id="t-atencion" className="text-[1.1875rem] font-semibold text-texto">Requiere atención</h2>
        <Explicacion titulo="Requiere atención">
          <p>Estado de ahora mismo: no depende del periodo elegido. Cada contador abre la lista que lo explica.</p>
        </Explicacion>
      </div>
      {total === 0 ? (
        // Estado «Todo en orden» (13): no hay nada pendiente, y se dice en vez de enseñar seis ceros.
        <div className="flex items-center gap-3 rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-estado-ok-fondo text-estado-ok">✓</span>
          <p className="text-[0.9375rem] text-texto">
            <span className="font-semibold">Nada requiere atención ahora.</span> 0 fallas abiertas, 0 alertas sin atender y
            ningún equipo en riesgo alto.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-6">
          <Contador
            etiqueta="Fallas abiertas"
            valor={a.fallas_abiertas.valor}
            contexto={a.fallas_abiertas.valor > 0 ? `La más antigua, ${dias(a.fallas_abiertas.antiguedad_dias)}` : "Ninguna falla abierta"}
            href="/ordenes"
            tono="falla"
          />
          <Contador
            etiqueta="Equipos en riesgo alto"
            valor={a.riesgo_alto.valor}
            contexto={
              a.riesgo_alto.valor > 0
                ? `${entero(a.riesgo_alto.sin_orden)} sin orden programada`
                : `Ninguno sobre el ${porcentaje(a.riesgo_alto.umbral)}`
            }
            href="/riesgo"
            tono="falla"
          />
          <Contador
            etiqueta="Alertas sin atender"
            valor={a.alertas_sin_atender.valor}
            contexto={
              a.alertas_sin_atender.de_riesgo > 0
                ? `${entero(a.alertas_sin_atender.de_riesgo)} de riesgo del modelo`
                : "De campo y del sistema"
            }
            href="/alertas"
            tono={a.alertas_sin_atender.de_riesgo > 0 ? "falla" : "aviso"}
          />
          <Contador
            etiqueta="Por autorizar"
            valor={a.por_autorizar.valor}
            contexto={a.por_autorizar.valor > 0 ? `Reparadas; la más antigua ${dias(a.por_autorizar.antiguedad_dias)}` : "Ninguna reparación esperando cierre"}
            href="/ordenes"
            tono="aviso"
          />
          <Contador
            etiqueta="Lecturas por revisar"
            valor={a.lecturas_por_revisar.valor}
            contexto="Horómetros que no cuadran"
            href="/alertas#lecturas-por-revisar"
            tono="info"
          />
          <Contador
            etiqueta="Repuestos bajo el mínimo"
            valor={a.repuestos_bajo_minimo.valor}
            contexto={a.repuestos_bajo_minimo.sin_stock > 0 ? `${entero(a.repuestos_bajo_minimo.sin_stock)} sin stock` : "Con existencias"}
            href="/inventario"
            tono={a.repuestos_bajo_minimo.sin_stock > 0 ? "falla" : "aviso"}
          />
        </div>
      )}
    </section>
  );
}

/** Estado de error parcial (17): solo este bloque falla, con la forma de volver a intentarlo. */
function ErrorParcial() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4">
      <p className="flex items-start gap-2 text-[0.9375rem] leading-6 text-texto">
        <IconoAviso className="mt-1 h-4 w-4 shrink-0 text-estado-aviso" />
        Esta información no está disponible ahora. El resto del panel sigue siendo válido.
      </p>
      <Boton tipo="button" variante="secundario" onClick={() => window.location.reload()}>
        Reintentar
      </Boton>
    </div>
  );
}

/** Una sección que puede venir degradada: lo dice, sin el error, y el resto del panel sigue. */
function Seccion<T>({
  titulo,
  descripcion,
  widget,
  pie,
  children,
}: {
  readonly titulo: string;
  readonly descripcion?: string;
  readonly widget: Widget<T>;
  readonly pie?: ReactNode;
  readonly children: (datos: T) => ReactNode;
}) {
  if (widget.estado !== "ok" || widget.datos === null) {
    return (
      <Panel nivel={2} titulo={titulo}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-start gap-2 text-[0.9375rem] leading-6 text-texto">
            <IconoAviso className="mt-1 h-4 w-4 shrink-0 text-estado-aviso" />
            <span>Esta información no está disponible en este momento. El resto del panel sigue siendo válido.</span>
          </p>
          <Boton tipo="button" variante="secundario" onClick={() => window.location.reload()}>
            Reintentar
          </Boton>
        </div>
      </Panel>
    );
  }
  return (
    <Panel nivel={2} titulo={titulo} descripcion={descripcion} pie={pie}>
      {children(widget.datos)}
    </Panel>
  );
}

function Vacio({ children }: { readonly children: ReactNode }) {
  return <p className="text-[0.9375rem] leading-6 text-texto-suave">{children}</p>;
}

const TH = "whitespace-nowrap py-2 pr-4 text-left text-[0.75rem] font-medium uppercase tracking-wide text-texto-tenue";
const TD = "py-2.5 pr-4 align-top";

function Tabla({
  cabeceras,
  children,
  minimo = "min-w-[34rem]",
}: {
  readonly cabeceras: readonly (string | readonly [string, "der"])[];
  readonly children: ReactNode;
  /** Ancho mínimo antes de desplazarse en horizontal (dentro de su propio contenedor). */
  readonly minimo?: string;
}) {
  return (
    <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
      <table className={`w-full ${minimo} border-collapse text-[0.9375rem] [font-variant-numeric:tabular-nums]`}>
        <thead>
          <tr className="border-b border-borde">
            {cabeceras.map((c) =>
              typeof c === "string" ? (
                <th key={c} scope="col" className={TH}>
                  {c}
                </th>
              ) : (
                <th key={c[0]} scope="col" className={`${TH} text-right`}>
                  {c[0]}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function Fila({ children }: { readonly children: ReactNode }) {
  return <tr className="border-b border-borde last:border-0">{children}</tr>;
}

function EnlaceEquipo({ codigo, nombre }: { readonly codigo: string; readonly nombre: string }) {
  return (
    <Link href={`/a/${codigo}`} className="font-medium text-accion underline-offset-2 hover:underline [overflow-wrap:anywhere]">
      {nombre}
    </Link>
  );
}

// --- Gerente ------------------------------------------------------------------------------------------

/** Diferencia en puntos porcentuales, juzgada: `mejorSiSube` dice qué dirección es buena. */
function variacionPuntos(actual: number | null, anterior: number | null | undefined, mejorSiSube: boolean): Variacion | null {
  if (actual === null || anterior === null || anterior === undefined) return null;
  const d = (actual - anterior) * 100;
  if (Math.abs(d) < 0.05) return { texto: "= igual que el periodo anterior", sentido: "igual" };
  const sube = d > 0;
  return {
    texto: `${sube ? "▲" : "▼"} ${Math.abs(d).toLocaleString("es-DO", { maximumFractionDigits: 1 })} pts vs. periodo anterior`,
    sentido: sube === mejorSiSube ? "mejor" : "peor",
  };
}

/** Diferencia relativa (%), juzgada igual que la de puntos. */
function variacionRelativa(actual: number | null, anterior: number | null | undefined, mejorSiSube: boolean): Variacion | null {
  if (actual === null || anterior === null || anterior === undefined || anterior === 0) return null;
  const d = ((actual - anterior) / anterior) * 100;
  if (Math.abs(d) < 0.5) return { texto: "= igual que el periodo anterior", sentido: "igual" };
  const sube = d > 0;
  return {
    texto: `${sube ? "▲" : "▼"} ${Math.abs(d).toLocaleString("es-DO", { maximumFractionDigits: 0 })} % vs. periodo anterior`,
    sentido: sube === mejorSiSube ? "mejor" : "peor",
  };
}

/** Diferencia en horas, juzgada. */
function variacionHoras(actual: number | null, anterior: number | null | undefined, mejorSiSube: boolean): Variacion | null {
  if (actual === null || anterior === null || anterior === undefined) return null;
  const d = actual - anterior;
  if (Math.abs(d) < 0.05) return { texto: "= igual que el periodo anterior", sentido: "igual" };
  const sube = d > 0;
  return {
    texto: `${sube ? "▲" : "▼"} ${horasCortas(Math.abs(d))} vs. periodo anterior`,
    sentido: sube === mejorSiSube ? "mejor" : "peor",
  };
}

/** Con menos de 3 fallas el MTBF no dice nada fiable (§8): se escribe «datos insuficientes». */
const MIN_FALLAS_MTBF = 3;

function serieDe(
  serie: readonly PuntoTendencia[] | undefined,
  campo: (p: PuntoTendencia) => number | null,
): { valor: number | null; parcial: boolean }[] {
  return (serie ?? []).map((p) => ({ valor: campo(p), parcial: p.parcial }));
}

function SeccionIndicadores({ widget, fallasAbiertas }: { readonly widget: Widget<Indicadores>; readonly fallasAbiertas: number | null }) {
  if (widget.estado !== "ok" || widget.datos === null) {
    return (
      <section aria-labelledby="t-indicadores" className="flex flex-col gap-3">
        <h2 id="t-indicadores" className="text-[1.1875rem] font-semibold text-texto">Indicadores del periodo</h2>
        <ErrorParcial />
      </section>
    );
  }
  const d = widget.datos;
  const r = d.resumen;
  const a: Resumen | undefined = d.anterior?.resumen;
  const mtbf = textoMtbf(r);
  const costo = Number(r.costo_total);
  const sinConsumos = costo === 0;
  const pocasFallas = r.fallas < MIN_FALLAS_MTBF;
  return (
    <section aria-labelledby="t-indicadores" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="t-indicadores" className="text-[1.1875rem] font-semibold text-texto">Indicadores del periodo</h2>
        <span className="text-[0.8125rem] text-texto-tenue">Comparado con el periodo anterior de la misma duración</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Indicador
          nombre="Disponibilidad"
          valor={porcentajeFino(r.disponibilidad)}
          variacion={variacionPuntos(r.disponibilidad, a?.disponibilidad, true)}
          contexto={`${horasCortas(r.paradas_falla_h)} paradas por falla · ${horasCortas(r.paradas_planificadas_h)} planificadas`}
          serie={serieDe(d.serie, (p) => p.disponibilidad)}
          explicacion={
            <p>
              Horas de calendario (24 h) menos horas paradas, sobre horas de calendario, desde que se observa cada equipo. Más alto
              es mejor. Sin contar paradas planificadas: {porcentajeFino(r.disponibilidad_sin_planificadas)}. Utilización:{" "}
              {porcentajeFino(r.utilizacion)}.
            </p>
          }
        />
        <Indicador
          nombre="MTBF"
          valor={pocasFallas ? VACIO : mtbf.valor}
          variacion={pocasFallas ? null : variacionRelativa(r.mtbf_h, a?.mtbf_h, true)}
          contexto={
            pocasFallas
              ? `Datos insuficientes: ${entero(r.fallas)} ${r.fallas === 1 ? "falla" : "fallas"} (hacen falta ${MIN_FALLAS_MTBF})`
              : `${entero(r.fallas)} fallas en el periodo`
          }
          serie={serieDe(d.serie, (p) => p.mtbf_h)}
          explicacion={
            <p>
              Tiempo medio entre fallas: horas de operación del horómetro divididas entre el número de fallas. Más alto es mejor.
              {pocasFallas ? "" : ` ${mtbf.nota}.`} El intervalo de confianza supone fallas a ritmo constante: con fallas agrupadas,
              el rango real es más ancho.
            </p>
          }
        />
        <Indicador
          nombre="MTTR"
          valor={horasCortas(r.mttr_h)}
          variacion={variacionHoras(r.mttr_h, a?.mttr_h, false)}
          contexto={`${entero(r.fallas_cerradas)} ${r.fallas_cerradas === 1 ? "falla cerrada" : "fallas cerradas"}${
            fallasAbiertas !== null ? ` · ${entero(fallasAbiertas)} ${fallasAbiertas === 1 ? "abierta" : "abiertas"}` : ""
          }`}
          serie={serieDe(d.serie, (p) => p.mttr_h)}
          explicacion={
            <p>
              Tiempo medio de reparación: de la hora de la falla a la salida del taller, promediado sobre las fallas cerradas. Más
              bajo es mejor. Las fallas todavía abiertas no entran en el promedio y se cuentan aparte.
            </p>
          }
        />
        <Indicador
          nombre="% planificado"
          valor={porcentajeFino(r.porcentaje_planificado, 0)}
          variacion={variacionPuntos(r.porcentaje_planificado, a?.porcentaje_planificado, true)}
          contexto={`${entero(r.planificadas_cerradas)} predictivas · ${entero(r.fallas)} fallas`}
          serie={serieDe(d.serie, (p) => p.porcentaje_planificado)}
          explicacion={
            <p>
              Parte del gasto en repuestos que fue trabajo planificado (órdenes predictivas) en vez de reparación de fallas. Más
              alto es mejor: es lo que SIMAP busca, cambiar la pieza antes de que falle.
            </p>
          }
        />
        <Indicador
          nombre="Costo de repuestos"
          valor={sinConsumos ? VACIO : dinero(costo)}
          variacion={sinConsumos ? null : variacionRelativa(costo, a ? Number(a.costo_total) : undefined, false)}
          contexto={sinConsumos ? "Sin consumos en el periodo: las órdenes cerradas no anotaron repuestos" : `Por falla: ${dinero(r.costo_fallas)}`}
          serie={serieDe(d.serie, (p) => Number(p.costo_total))}
          explicacion={
            <p>
              Suma del costo de los repuestos consumidos en órdenes cerradas, al precio de cada consumo. Más bajo es mejor, siempre
              que no sea porque no se anotan los repuestos al cerrar.
            </p>
          }
        />
      </div>
      {r.fallas_en_revision > 0 ? (
        <p className="text-[0.8125rem] leading-5 text-texto-suave">
          {r.fallas_en_revision === 1 ? "1 falla tiene" : `${entero(r.fallas_en_revision)} fallas tienen`} el horómetro pendiente de
          confirmar: cuentan como fallas, pero sus horas no entran al cálculo de riesgo.
        </p>
      ) : null}
      {d.meses_tendencia && d.meses_tendencia.length > 0 ? (
        <Panel nivel={2} titulo="Tendencia de los últimos 12 meses" descripcion="No depende del periodo elegido. El mes en curso va a medias.">
          <div className="grid gap-8 lg:grid-cols-2">
            <GraficaDisponibilidad meses={d.meses_tendencia} />
            <GraficaCosto meses={d.meses_tendencia} />
          </div>
        </Panel>
      ) : null}
    </section>
  );
}

function SeccionRiesgo({
  widget,
  cobertura,
  creaOrden,
}: {
  readonly widget: Widget<readonly RiesgoTop[]>;
  readonly cobertura?: Widget<Cobertura>;
  readonly creaOrden: boolean;
}) {
  const c = cobertura?.estado === "ok" ? cobertura.datos : null;
  return (
    <Seccion
      titulo="Equipos de mayor riesgo"
      descripcion="Los 5 equipos con más probabilidad de falla en su horizonte de operación, de mayor a menor."
      widget={widget}
      pie={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            {c
              ? `${entero(c.con_riesgo)} de ${entero(c.equipos_activos)} equipos activos tienen riesgo calculado${
                  c.sin_edad > 0 ? ` (${entero(c.sin_edad)} sin edad de la pieza declarada)` : ""
                }. Un equipo sin riesgo calculado no es un equipo sin riesgo.`
              : "No se pudo saber cuántos equipos tienen riesgo calculado."}
          </span>
          <Link href="/riesgo" className="font-medium text-accion underline-offset-2 hover:underline">
            Ver todos los equipos
          </Link>
        </div>
      }
    >
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>Ningún equipo activo tiene todavía riesgo calculado.</Vacio>
        ) : (
          <Tabla cabeceras={["Equipo", "Prob. de falla", "Causa probable", "Orden", ["Acción", "der"]]} minimo="min-w-[52rem]">
            {filas.map((f) => (
              <FilaRiesgo key={f.activo_id} f={f} creaOrden={creaOrden} />
            ))}
          </Tabla>
        )
      }
    </Seccion>
  );
}

function FilaRiesgo({ f, creaOrden }: { readonly f: RiesgoTop; readonly creaOrden: boolean }) {
  const router = useRouter();
  const [enCurso, setEnCurso] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = f.umbral !== null ? nivel(f.riesgo, f.umbral) : "bajo";
  const orden = f.orden ?? null;

  async function crear(): Promise<void> {
    if (!f.alerta_id) return;
    setEnCurso(true);
    setError(null);
    try {
      const o = await crearOrdenPredictiva(f.alerta_id);
      router.push(`/ordenes/${o.id}`);
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : "No se pudo crear la orden.");
      setEnCurso(false);
    }
  }

  return (
    <Fila>
      <td className={TD}>
        <span className="block text-[0.75rem] font-semibold text-texto-tenue">{f.codigo}</span>
        <EnlaceEquipo codigo={f.codigo} nombre={f.equipo} />
        {f.planta ? <span className="block text-[0.8125rem] text-texto-tenue">{f.planta}</span> : null}
      </td>
      <td className={`${TD} w-56`}>
        <div className="flex items-center gap-3">
          <BarraProbabilidad valor={f.riesgo} nivel={n} />
          <span className="whitespace-nowrap font-semibold text-texto">{porcentaje(f.riesgo)}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
          {f.umbral !== null ? <NivelRiesgo valor={n} /> : null}
          <ConfianzaInsignia valor={f.confianza} />
        </div>
      </td>
      <td className={TD}>
        <span className="block text-texto">{f.componente}</span>
        <span className="block text-[0.8125rem] text-texto-tenue">
          {f.horizonte_horas !== null ? `En las próximas ${horas(f.horizonte_horas)}` : "Sin horizonte"}
          {f.n_eventos !== null ? ` · ${entero(f.n_eventos)} ${f.n_eventos === 1 ? "falla" : "fallas"} de respaldo` : ""}
        </span>
        <span className="block text-[0.75rem] text-texto-tenue">Calculado {hace(f.calculado_en)}</span>
      </td>
      <td className={TD}>
        {orden ? (
          <Link href={`/ordenes/${orden.id}`} className="font-medium text-accion underline-offset-2 hover:underline">
            {numeroOrden(orden.numero)}
          </Link>
        ) : (
          <span className="text-texto-tenue">Ninguna</span>
        )}
      </td>
      <td className={`${TD} text-right`}>
        {orden ? (
          <Link
            href={`/ordenes/${orden.id}`}
            className="inline-flex h-10 items-center rounded-[var(--radius-control)] border border-borde-control px-4 text-[0.875rem] font-semibold text-texto hover:border-accion hover:text-accion"
          >
            Ver OT
          </Link>
        ) : creaOrden && f.alerta_id ? (
          <Boton tipo="button" enCurso={enCurso} textoEnCurso="Creando…" onClick={() => void crear()}>
            Crear OT
          </Boton>
        ) : (
          <Link
            href={`/a/${f.codigo}`}
            className="inline-flex h-10 items-center rounded-[var(--radius-control)] border border-borde-control px-4 text-[0.875rem] font-semibold text-texto hover:border-accion hover:text-accion"
          >
            Ver equipo
          </Link>
        )}
        {error !== null ? (
          <p role="alert" className="pt-1 text-[0.8125rem] text-error">
            {error}
          </p>
        ) : null}
      </td>
    </Fila>
  );
}

function SeccionRepuestos({ widget }: { readonly widget: Widget<readonly RepuestoCosto[]> }) {
  return (
    <Seccion titulo="Repuestos que más costaron" descripcion="En el periodo, al precio de cada consumo." widget={widget}>
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>No se consumieron repuestos en el periodo.</Vacio>
        ) : (
          <Tabla cabeceras={["Repuesto", ["Unidades", "der"], ["Costo", "der"]]} minimo="min-w-[18rem]">
            {filas.map((f) => (
              <Fila key={f.codigo}>
                <td className={TD}>
                  <span className="block font-medium text-texto [overflow-wrap:anywhere]">{f.nombre}</span>
                  <span className="font-mono text-[0.8125rem] tracking-[0.04em] text-texto-suave">{f.codigo}</span>
                </td>
                <td className={`${TD} text-right`}>{entero(f.unidades)}</td>
                <td className={`${TD} whitespace-nowrap text-right`}>{dinero(f.costo)}</td>
              </Fila>
            ))}
          </Tabla>
        )
      }
    </Seccion>
  );
}

// --- Supervisor ---------------------------------------------------------------------------------------

function SeccionContadores({ widget }: { readonly widget: Widget<Contadores> }) {
  const enlaces: readonly [keyof Contadores, string, string][] = [
    ["alertas_campo", "Alertas de campo por revisar", "/alertas"],
    ["alertas_sistema", "Alertas del sistema por atender", "/alertas-sistema"],
    ["ordenes_abiertas", "Órdenes abiertas", "/ordenes"],
    ["lecturas_por_confirmar", "Lecturas por confirmar", "/alertas#lecturas-por-revisar"],
  ];
  return (
    <Seccion titulo="Lo que espera tu revisión" widget={widget}>
      {(c) => (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {enlaces.map(([clave, nombre, href]) => (
            <li key={clave}>
              <Link
                href={href}
                className="flex h-full min-h-12 flex-col gap-1 rounded-[var(--radius-control)] border border-borde-fuerte px-4 py-3 transition-colors hover:bg-superficie-alterna"
              >
                <span className="text-[1.375rem] font-semibold leading-7 text-texto [font-variant-numeric:tabular-nums]">{entero(c[clave])}</span>
                <span className="text-[0.875rem] font-medium text-accion">{nombre}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Seccion>
  );
}

function SeccionAlertasCampo({ widget }: { readonly widget: Widget<readonly AlertaCampoPanel[]> }) {
  return (
    <Seccion titulo="Alertas de campo pendientes de revisión" widget={widget} pie={<Link href="/alertas" className="font-medium text-accion underline-offset-2 hover:underline">Ir a la bandeja de alertas</Link>}>
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>No hay alertas de campo esperando revisión.</Vacio>
        ) : (
          <Tabla cabeceras={["Equipo", "Planta", "Síntoma", "Reportó", "Cuándo"]}>
            {filas.map((f) => (
              <Fila key={f.id}>
                <td className={TD}><EnlaceEquipo codigo={f.codigo} nombre={f.equipo} /></td>
                <td className={`${TD} text-texto-suave`}>{f.planta ?? VACIO}</td>
                <td className={TD}>{ETIQUETA_SINTOMA[f.sintoma] ?? f.sintoma}</td>
                <td className={TD}>{f.reporto}</td>
                <td className={`${TD} text-texto-suave`}>{hace(f.capturado_en)}</td>
              </Fila>
            ))}
          </Tabla>
        )
      }
    </Seccion>
  );
}

function SeccionAlertasSistema({ widget }: { readonly widget: Widget<readonly AlertaSistemaPanel[]> }) {
  return (
    <Seccion titulo="Alertas del sistema por atender" descripcion="Riesgo de mayor a menor; después, repuestos bajo el mínimo." widget={widget} pie={<Link href="/alertas-sistema" className="font-medium text-accion underline-offset-2 hover:underline">Ir a las alertas del sistema</Link>}>
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>No hay alertas del sistema por atender.</Vacio>
        ) : (
          <Tabla cabeceras={["Tipo", "Detalle", ["Riesgo / stock", "der"], "Estado"]}>
            {filas.map((f) => (
              <Fila key={f.id}>
                <td className={TD}>{f.tipo === "riesgo" ? "Riesgo de falla" : "Reorden"}</td>
                <td className={`${TD} [overflow-wrap:anywhere]`}>
                  {f.tipo === "riesgo" ? `${f.equipo ?? VACIO} · ${f.componente ?? VACIO}` : `${f.repuesto ?? VACIO} (${f.repuesto_codigo ?? VACIO})`}
                </td>
                <td className={`${TD} text-right`}>
                  {f.tipo === "riesgo" ? (f.riesgo === null ? VACIO : porcentaje(f.riesgo)) : `${f.stock ?? 0} / mín. ${f.stock_minimo ?? 0}`}
                </td>
                <td className={TD}>
                  <Insignia tono={f.estado === "activa" ? "aviso" : "neutro"}>{f.estado === "activa" ? "Activa" : "Reconocida"}</Insignia>
                </td>
              </Fila>
            ))}
          </Tabla>
        )
      }
    </Seccion>
  );
}

function SeccionOrdenes({
  titulo,
  descripcion,
  widget,
  abierta = false,
}: {
  readonly titulo: string;
  readonly descripcion: string;
  readonly widget: Widget<readonly OrdenPanel[]>;
  readonly abierta?: boolean;
}) {
  return (
    <Seccion titulo={titulo} descripcion={descripcion} widget={widget}>
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>{abierta ? "No hay órdenes abiertas." : "No hay órdenes esperando en el taller."}</Vacio>
        ) : (
          <Tabla cabeceras={["Orden", "Equipo", "Componente", "Tipo", "Estado", abierta ? ["Abierta hace", "der"] : "Desde"]}>
            {filas.map((f) => (
              <Fila key={f.id}>
                <td className={TD}>
                  <Link href={`/ordenes/${f.id}`} className="whitespace-nowrap font-mono font-semibold tracking-[0.04em] text-accion underline-offset-2 hover:underline">
                    {numeroOrden(f.numero)}
                  </Link>
                </td>
                <td className={TD}><EnlaceEquipo codigo={f.codigo} nombre={f.equipo} /></td>
                <td className={TD}>{f.componente}</td>
                <td className={`${TD} text-texto-suave`}>{f.es_predictiva ? "Planificada" : "Falla"}</td>
                <td className={TD}><EstadoOrdenInsignia estado={f.estado} /></td>
                <td className={`${TD} ${abierta ? "text-right" : "text-texto-suave"}`}>
                  {abierta && f.horas_abierta !== undefined ? horasCortas(f.horas_abierta) : hace(f.fecha_falla)}
                </td>
              </Fila>
            ))}
          </Tabla>
        )
      }
    </Seccion>
  );
}

// --- Técnico y operario --------------------------------------------------------------------------------

function SeccionMisTrabajos({ widget }: { readonly widget: Widget<readonly OrdenPanel[]> }) {
  return (
    <Seccion titulo="Mis trabajos recientes" widget={widget}>
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>Todavía no has marcado ninguna orden como reparada.</Vacio>
        ) : (
          <Tabla cabeceras={["Orden", "Equipo", "Componente", "Intervención", "Reparada"]}>
            {filas.map((f) => (
              <Fila key={f.id}>
                <td className={TD}>
                  <Link href={`/ordenes/${f.id}`} className="whitespace-nowrap font-mono font-semibold tracking-[0.04em] text-accion underline-offset-2 hover:underline">
                    {numeroOrden(f.numero)}
                  </Link>
                </td>
                <td className={TD}>{f.equipo}</td>
                <td className={TD}>{f.componente}</td>
                <td className={TD}>{f.tipo_intervencion === "reemplazo" ? "Reemplazo" : f.tipo_intervencion === "ajuste" ? "Ajuste" : "Reparación"}</td>
                <td className={`${TD} text-texto-suave`}>{f.reparada_en ? fechaHora(f.reparada_en) : VACIO}</td>
              </Fila>
            ))}
          </Tabla>
        )
      }
    </Seccion>
  );
}

function SeccionMisLecturas({ widget }: { readonly widget: Widget<readonly MiLectura[]> }) {
  return (
    <Seccion titulo="Mis lecturas recientes" widget={widget}>
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>Todavía no has registrado lecturas. Escanea la etiqueta de un equipo para empezar.</Vacio>
        ) : (
          <ul className="flex flex-col">
            {filas.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-borde py-2.5 first:pt-0 last:border-0 last:pb-0">
                <span className="min-w-0">
                  <EnlaceEquipo codigo={f.codigo} nombre={f.equipo} />
                  <span className="block text-[0.8125rem] text-texto-suave">
                    {horas(f.valor)} · {hace(f.capturado_en)}
                  </span>
                </span>
                <Insignia tono={f.estado === "en_revision" ? "aviso" : f.estado === "descartada" ? "neutro" : "ok"}>
                  {ETIQUETA_LECTURA[f.estado]}
                </Insignia>
              </li>
            ))}
          </ul>
        )
      }
    </Seccion>
  );
}

function SeccionMisAlertas({ widget }: { readonly widget: Widget<readonly MiAlerta[]> }) {
  return (
    <Seccion titulo="Mis alertas" descripcion="Lo que reportaste y en qué quedó." widget={widget}>
      {(filas) =>
        filas.length === 0 ? (
          <Vacio>No has reportado alertas.</Vacio>
        ) : (
          <ul className="flex flex-col">
            {filas.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-borde py-2.5 first:pt-0 last:border-0 last:pb-0">
                <span className="min-w-0">
                  <EnlaceEquipo codigo={f.codigo} nombre={f.equipo} />
                  <span className="block text-[0.8125rem] text-texto-suave">
                    {ETIQUETA_SINTOMA[f.sintoma] ?? f.sintoma} · {hace(f.capturado_en)}
                  </span>
                </span>
                <EstadoAlertaInsignia estado={f.estado} />
              </li>
            ))}
          </ul>
        )
      }
    </Seccion>
  );
}

// --- Administrador ------------------------------------------------------------------------------------

function SeccionSalud({ widget, en }: { readonly widget: Widget<Salud>; readonly en: string }) {
  return (
    <Seccion titulo="Estado de la plataforma" descripcion="Si el cálculo de riesgo está al día y qué datos le faltan." widget={widget}>
      {(s) => {
        // Contra la hora en que se cargó el panel, no la del render: el resultado no cambia solo.
        const viejo = s.ultimo_calculo === null || new Date(en).getTime() - new Date(s.ultimo_calculo).getTime() > 36 * 3600_000;
        const filas: readonly [string, ReactNode, string?][] = [
          [
            "Último cálculo de riesgo",
            s.ultimo_calculo === null ? "Nunca" : `${fechaHora(s.ultimo_calculo)} (${hace(s.ultimo_calculo)})`,
            viejo ? "Más de un día sin calcular: revisa el job nocturno." : undefined,
          ],
          ["Componentes sin edad de la pieza", entero(s.pares_sin_edad), s.pares_sin_edad > 0 ? "Decláralas en la ficha de cada equipo." : undefined],
          ["Componentes sin modelo", entero(s.pares_sin_modelo), s.pares_sin_modelo > 0 ? "Declara su vida nominal en Componentes." : undefined],
          ["Modelos con confianza baja", entero(s.modelos_confianza_baja)],
          ["Repuestos bajo el mínimo", entero(s.repuestos_bajo_minimo)],
          ["Lecturas por confirmar", entero(s.lecturas_por_confirmar)],
          ["Usuarios activos", entero(s.usuarios_activos)],
        ];
        return (
          <dl className="grid gap-x-8 sm:grid-cols-2">
            {filas.map(([nombre, valor, aviso]) => (
              <div key={nombre} className="flex flex-col gap-0.5 border-b border-borde py-2.5">
                <dt className="text-[0.8125rem] text-texto-suave">{nombre}</dt>
                <dd className="font-semibold text-texto [font-variant-numeric:tabular-nums]">{valor}</dd>
                {aviso ? (
                  <dd className="flex items-start gap-1.5 text-[0.8125rem] text-texto">
                    <IconoAviso className="mt-0.5 h-3.5 w-3.5 shrink-0 text-estado-aviso" />
                    {aviso}
                  </dd>
                ) : null}
              </div>
            ))}
          </dl>
        );
      }}
    </Seccion>
  );
}
