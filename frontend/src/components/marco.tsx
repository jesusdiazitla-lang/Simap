"use client";

/**
 * Marco de la aplicación: barra superior, menú lateral, contenido y barra de estado.
 *
 * Es la estructura que reconoce quien ya usa un CMMS: una franja de identificación arriba, el menú
 * en árbol a la izquierda, el trabajo en el medio sobre un lienzo gris, y una barra de estado abajo
 * con la versión y a quién acudir. Nada de esto es decorativo; cada zona responde a una pregunta que el usuario se hace de
 * verdad: dónde estoy, qué tengo que hacer, y a quién aviso si falla.
 *
 * Sustituye a la hoja de bitácora de la primera versión, que el usuario rechazó por poco sobria
 * para una herramienta industrial. El razonamiento completo está en `globals.css` y en PRODUCT.md.
 */

import { useSyncExternalStore, type ReactNode } from "react";

import { IconoPulso } from "@/components/iconos";
import { ZONA } from "@/lib/formato";

/** Versión que se muestra en la barra de estado. Coincide con la del manual de usuario. */
const VERSION = "0.12.0";

interface MarcoProps {
  /** Lo que el usuario tiene delante. */
  readonly children: ReactNode;
  /** Zona derecha de la barra superior: identidad de la sesión, cerrar sesión. */
  readonly barra?: ReactNode;
  /**
   * Baja el contenido hasta el centro óptico, para pantallas de una sola pieza (acceso, carga,
   * error). Sin esto quedan pegadas arriba y en un monitor alto medio lienzo se ve vacío.
   *
   * Es un desplazamiento fijo (12vh), **no** un `justify-center`. Centrar de verdad hace que el
   * bloque se recoloque cada vez que su altura cambia: al aparecer el mensaje de error el panel
   * crece y el conjunto sube la mitad de lo que creció, así que el botón se mueve bajo el cursor
   * justo cuando el usuario va a volver a pulsarlo. Con un desplazamiento fijo se ve igual de
   * centrado y no se mueve nada.
   */
  readonly centrado?: boolean;
  /**
   * Nombre largo del sistema junto a «SIMAP». Las pantallas con navegación lo quitan: con los
   * enlaces, el estado de la cola y quién está dentro, en un portátil ya no cabe y se cortaba.
   */
  readonly subtitulo?: boolean;
  /**
   * Menú lateral (`ArbolNavegacion`). Desde `lg` queda fijo a la izquierda y la barra superior se
   * queda arriba al desplazarse, para que el menú no se vaya con el contenido. Por debajo de `lg`
   * no se pinta aquí: lo abre el botón «Menú» de la barra.
   */
  readonly lateral?: ReactNode;
  /**
   * Botón que abre el menú en pantallas estrechas. Va a la izquierda, junto a la marca: es el lado
   * del que sale el cajón, y lo aleja de «Cerrar sesión», que no pide confirmación.
   */
  readonly menu?: ReactNode;
}

export function Marco({ children, barra, centrado = false, subtitulo = true, lateral, menu }: MarcoProps) {
  const conLateral = lateral !== undefined;
  return (
    <div className="flex min-h-dvh bg-lienzo">
      {/* Barra lateral oscura a toda altura (patrón simap-diseno). Con `lateral={null}` la columna se
          reserva vacía: así la pantalla de carga tiene la misma geometría que la cargada. */}
      {conLateral ? (
        // La columna oscura ocupa todo el alto de la página; dentro, el menú queda fijo al desplazarse.
        <aside className="hidden w-[14.5rem] shrink-0 bg-lateral print:hidden lg:block">
          <div className="sticky top-0 flex h-dvh flex-col">
          <div className="px-5 pb-6 pt-6">
            <Marca oscura />
          </div>
          <nav aria-label="Principal" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
            {lateral}
          </nav>
          <div className="border-t border-lateral-borde px-5 py-4 text-[0.75rem] leading-5 text-lateral-tenue">
            <p>SIMAP v{VERSION}</p>
            <p>Soporte: el administrador de SIMAP en tu planta</p>
          </div>
          </div>
        </aside>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra y pie no se imprimen: lo que se imprime en SIMAP es una etiqueta, no la pantalla. */}
        <header
          className={[
            "border-b border-borde bg-superficie print:hidden",
            conLateral ? "sticky top-0 z-30" : "",
          ].join(" ")}
        >
          <div
            className={[
              "flex h-14 w-full items-center justify-between gap-4 px-4 sm:px-6",
              conLateral ? "lg:px-8" : "mx-auto max-w-6xl",
            ].join(" ")}
          >
            <div className="flex min-w-0 items-center gap-3">
              {menu}
              {/* Con barra lateral la marca vive en ella; aquí solo hace falta por debajo de lg. */}
              <div className={conLateral ? "lg:hidden" : ""}>
                <Marca subtitulo={subtitulo} />
              </div>
            </div>
            {barra}
          </div>
        </header>

        <main className="flex-1">
          <div
            className={[
              "mx-auto w-full px-4 py-8 sm:px-6",
              conLateral ? "max-w-[100rem] lg:px-8" : "max-w-6xl sm:py-10",
              centrado ? "sm:pt-[12vh]" : "",
            ].join(" ")}
          >
            {children}
          </div>
        </main>

        {conLateral ? null : (
          <footer className="print:hidden">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-4 text-[0.75rem] leading-5 text-texto-tenue sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <span>SIMAP v{VERSION}</span>
              <span>Soporte: el administrador de SIMAP en tu planta</span>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}

/**
 * Marca: cuadrado azul con el pulso, «SIMAP» y el nombre corto. En la barra lateral va sobre fondo
 * oscuro; en la barra superior (móvil, acceso) sobre blanco.
 */
function Marca({ oscura = false, subtitulo = true }: { readonly oscura?: boolean; readonly subtitulo?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-accion-relleno text-white">
        <IconoPulso className="h-[18px] w-[18px]" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span
          className={[
            "text-[1.125rem] font-bold leading-5 tracking-[0.01em]",
            oscura ? "text-white" : "text-texto",
          ].join(" ")}
        >
          SIMAP
        </span>
        {subtitulo || oscura ? (
          <span
            className={[
              "truncate text-[0.75rem] leading-4",
              oscura ? "text-lateral-tenue" : "hidden text-texto-tenue sm:block",
            ].join(" ")}
          >
            Mantenimiento predictivo
          </span>
        ) : null}
      </span>
    </div>
  );
}

/**
 * Panel: la caja blanca sobre el lienzo gris donde vive un bloque de trabajo.
 *
 * Borde de 1 px y sin sombra. Lo que lo separa del fondo es el contraste entre la superficie blanca
 * y el lienzo gris, no una elevación simulada: en una herramienta de trabajo no hay nada flotando.
 */
export function Panel({
  titulo,
  descripcion,
  children,
  pie,
  nivel = 1,
}: {
  readonly titulo: string;
  readonly descripcion?: string;
  readonly children: ReactNode;
  readonly pie?: ReactNode;
  /**
   * Nivel del título. 1 cuando el panel es la pantalla (acceso, panel); 2 cuando es una sección de
   * una pantalla que ya tiene su propio título, para que el lector de pantalla no anuncie cinco
   * encabezados principales en la ficha de un equipo.
   */
  readonly nivel?: 1 | 2;
}) {
  const Titulo = nivel === 1 ? "h1" : "h2";
  return (
    <section className="rounded-[var(--radius-tarjeta)] border border-borde bg-superficie">
      <header className="px-5 pt-5 sm:px-6">
        <Titulo className="text-[1.1875rem] font-semibold leading-7 tracking-[-0.01em] text-texto">{titulo}</Titulo>
        {descripcion !== undefined ? (
          <p className="pt-1 text-[0.875rem] leading-5 text-texto-suave">{descripcion}</p>
        ) : null}
      </header>

      <div className="px-5 py-5 sm:px-6">{children}</div>

      {pie !== undefined ? (
        <footer className="rounded-b-[var(--radius-tarjeta)] border-t border-borde bg-superficie-alterna px-5 py-4 text-[0.8125rem] leading-5 text-texto-tenue sm:px-6">
          {pie}
        </footer>
      ) : null}
    </section>
  );
}

/**
 * Marca de que se está en la consola del proveedor y no en la aplicación de una empresa.
 *
 * Va en texto y no solo en color: quien abre las dos en pestañas distintas tiene que poder
 * distinguirlas de un vistazo, y el color no sirve para todo el mundo.
 */
export function EtiquetaConsola() {
  return (
    <span className="rounded-full bg-estado-neutro-fondo px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-wide text-texto-suave">
      Consola del operador
    </span>
  );
}

/**
 * Fecha y hora de la sesión, en la barra superior.
 *
 * Dato real, no adorno: en un registro con responsables importa cuándo se hizo cada cosa. Se lee
 * con `useSyncExternalStore` porque el reloj del sistema es estado externo a React, y la
 * instantánea devuelve el número de minuto —un valor estable entre llamadas— en lugar de un `Date`
 * nuevo cada vez, que dejaría a React re-renderizando sin parar.
 */
export function FechaHora() {
  const minuto = useSyncExternalStore(suscribirAlMinuto, minutoActual, sinHoraEnElServidor);
  if (minuto === null) {
    // En el servidor no se pinta: la hora que importa es la de quien usa la aplicación, y pintar la
    // del servidor provocaría además una discrepancia al hidratar. El hueco queda reservado.
    return <span className="hidden min-w-[9.5rem] text-right md:block" />;
  }
  const ahora = new Date(minuto * 60_000);
  return (
    <span className="hidden min-w-[9.5rem] text-right text-[0.8125rem] text-texto-tenue md:block">
      {ahora.toLocaleDateString("es-DO", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: ZONA })}
      {" · "}
      {ahora.toLocaleTimeString("es-DO", { hour: "2-digit", minute: "2-digit", timeZone: ZONA })}
    </span>
  );
}

function suscribirAlMinuto(alCambiar: () => void): () => void {
  const reloj = setInterval(alCambiar, 60_000);
  return () => clearInterval(reloj);
}

const minutoActual = (): number => Math.floor(Date.now() / 60_000);
const sinHoraEnElServidor = (): null => null;
