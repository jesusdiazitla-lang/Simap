/**
 * Piezas del panel de inicio (especificación del inicio, fase 1): contador de «Requiere atención»,
 * indicador con comparación y minigráfica, explicación ⓘ y barra de probabilidad.
 *
 * Siguen el patrón de la skill simap-diseno: tarjeta blanca de 12 px sobre el lienzo, cifra grande,
 * etiqueta tenue arriba y contexto debajo. El color de estado solo aparece cuando el número **es** un
 * problema, y nunca va solo: lo acompañan la palabra, un ✓ o una flecha ▲▼.
 */

import Link from "next/link";
import type { ReactNode } from "react";

export type TonoContador = "falla" | "alto" | "aviso" | "info";

const TINTA: Readonly<Record<TonoContador, string>> = {
  falla: "text-estado-falla",
  alto: "text-estado-alto",
  aviso: "text-estado-aviso",
  info: "text-estado-info",
};

/**
 * Un contador de «Requiere atención». En cero no se oculta: queda en gris con ✓, para que la fila
 * no cambie de forma y para que «nada pendiente» se lea como una respuesta y no como un hueco.
 */
export function Contador({
  etiqueta,
  valor,
  contexto,
  href,
  tono,
}: {
  readonly etiqueta: string;
  readonly valor: number;
  readonly contexto: string;
  readonly href: string;
  readonly tono: TonoContador;
}) {
  const pendiente = valor > 0;
  return (
    <Link
      href={href}
      className="group flex min-h-[8.5rem] flex-col gap-1 rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4 transition-colors hover:border-accion"
    >
      <span className="text-[0.875rem] text-texto-tenue">{etiqueta}</span>
      <span
        className={[
          "flex items-baseline gap-2 text-[2rem] font-semibold leading-10 tracking-[-0.01em]",
          pendiente ? TINTA[tono] : "text-texto-tenue",
        ].join(" ")}
      >
        {valor}
        {pendiente ? null : (
          <span aria-hidden="true" className="text-[1.125rem] text-estado-ok">
            ✓
          </span>
        )}
      </span>
      <span className="text-[0.8125rem] leading-5 text-texto-tenue">{contexto}</span>
      <span className="mt-auto pt-1 text-[0.8125rem] font-medium text-accion group-hover:underline">Ver lista</span>
    </Link>
  );
}

/**
 * Explicación técnica de un indicador, plegada tras un ⓘ (principio 6 de la especificación): la
 * fórmula y sus supuestos están a un clic, pero no ocupan la pantalla de quien solo quiere el número.
 */
export function Explicacion({ titulo, children }: { readonly titulo: string; readonly children: ReactNode }) {
  return (
    <details className="group relative">
      <summary
        aria-label={`Cómo se calcula: ${titulo}`}
        className="flex h-6 w-6 cursor-pointer list-none items-center justify-center rounded-full text-[0.8125rem] font-semibold text-texto-tenue hover:bg-superficie-alterna hover:text-texto [&::-webkit-details-marker]:hidden"
      >
        ⓘ
      </summary>
      <div className="absolute right-0 top-7 z-20 w-72 rounded-[var(--radius-control)] border border-borde bg-superficie p-3 text-[0.8125rem] leading-5 text-texto-suave shadow-[0_8px_24px_-12px_rgb(0_0_0/0.35)]">
        <p className="pb-1 font-semibold text-texto">{titulo}</p>
        {children}
      </div>
    </details>
  );
}

/** Cómo cambió un indicador frente al periodo anterior, ya juzgado: mejor, peor o igual. */
export interface Variacion {
  readonly texto: string;
  readonly sentido: "mejor" | "peor" | "igual";
}

const COLOR_VARIACION: Readonly<Record<Variacion["sentido"], string>> = {
  mejor: "text-estado-ok",
  peor: "text-estado-falla",
  igual: "text-texto-tenue",
};

/**
 * Un indicador del periodo. La variación se colorea según si es **buena o mala**, no según si sube
 * o baja: un MTTR que sube es rojo y un costo que baja es verde (regla del bloque 6).
 */
export function Indicador({
  nombre,
  valor,
  variacion,
  contexto,
  serie,
  explicacion,
}: {
  readonly nombre: string;
  readonly valor: string;
  readonly variacion: Variacion | null;
  readonly contexto: string;
  readonly serie: readonly { readonly valor: number | null; readonly parcial: boolean }[];
  readonly explicacion: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-[var(--radius-tarjeta)] border border-borde bg-superficie px-5 py-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.875rem] text-texto-tenue">{nombre}</span>
        <Explicacion titulo={nombre}>{explicacion}</Explicacion>
      </div>
      <span className="text-[1.75rem] font-semibold leading-9 tracking-[-0.01em] text-texto">{valor}</span>
      {variacion ? (
        <span className={["text-[0.8125rem] font-medium", COLOR_VARIACION[variacion.sentido]].join(" ")}>
          {variacion.texto}
        </span>
      ) : (
        <span className="text-[0.8125rem] text-texto-tenue">Sin datos para comparar</span>
      )}
      <span className="text-[0.8125rem] leading-5 text-texto-tenue">{contexto}</span>
      <Minigrafica serie={serie} etiqueta={`${nombre}, últimos 12 meses`} />
    </div>
  );
}

/**
 * Tendencia de 12 meses en una línea. Sin ejes ni rejilla: dice «sube, baja o se mantiene», y el
 * detalle está en la página del indicador. El mes en curso va con trazo discontinuo, porque está a
 * medias y su valor todavía puede cambiar.
 */
export function Minigrafica({
  serie,
  etiqueta,
}: {
  readonly serie: readonly { readonly valor: number | null; readonly parcial: boolean }[];
  readonly etiqueta: string;
}) {
  const ancho = 120;
  const alto = 28;
  const valores = serie.map((p) => p.valor).filter((v): v is number => v !== null);
  if (valores.length < 2) {
    return <span className="pt-2 text-[0.75rem] text-texto-tenue">Sin datos suficientes para la tendencia</span>;
  }
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const rango = max - min || 1;
  const paso = ancho / Math.max(1, serie.length - 1);
  const puntos = serie.map((p, i) =>
    p.valor === null ? null : ([i * paso, alto - 3 - ((p.valor - min) / rango) * (alto - 6)] as const),
  );
  const firmes = puntos.filter((p, i) => p !== null && !serie[i].parcial) as (readonly [number, number])[];
  const ultimo = puntos[puntos.length - 1];
  const penultimo = [...puntos.slice(0, -1)].reverse().find((p) => p !== null) ?? null;
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} role="img" aria-label={etiqueta} className="mt-2 h-7 w-full max-w-[10rem]">
      <polyline
        points={firmes.map((p) => p.join(",")).join(" ")}
        fill="none"
        stroke="var(--accion)"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {serie[serie.length - 1]?.parcial && ultimo && penultimo ? (
        <line
          x1={penultimo[0]}
          y1={penultimo[1]}
          x2={ultimo[0]}
          y2={ultimo[1]}
          stroke="var(--accion)"
          strokeWidth="1.75"
          strokeDasharray="3 3"
          strokeLinecap="round"
        />
      ) : null}
      {ultimo ? <circle cx={ultimo[0]} cy={ultimo[1]} r="2.5" fill="var(--accion)" /> : null}
    </svg>
  );
}

/** Barra de probabilidad de falla con el color del nivel; el porcentaje va siempre escrito al lado. */
export function BarraProbabilidad({ valor, nivel }: { readonly valor: number; readonly nivel: "alto" | "vigilar" | "bajo" }) {
  const relleno =
    nivel === "alto" ? "var(--estado-falla-solido)" : nivel === "vigilar" ? "var(--estado-aviso-solido)" : "var(--estado-info-solido)";
  // SVG y no un `style` con el ancho: la CSP no deja pasar atributos `style` del HTML del servidor.
  const ancho = Math.max(2, Math.min(100, valor * 100));
  return (
    <svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" className="block h-2 w-full min-w-[5rem]">
      <rect width="100" height="8" rx="4" fill="var(--pista)" />
      <rect width={ancho} height="8" rx="4" fill={relleno} />
    </svg>
  );
}
