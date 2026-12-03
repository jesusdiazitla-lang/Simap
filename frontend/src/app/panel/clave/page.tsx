"use client";

/**
 * Cambio de la contraseña propia de un usuario de empresa.
 *
 * Quien entra con una clave temporal (alta o restablecimiento) llega aquí obligatoriamente: hasta
 * que la cambie, el servidor no le deja hacer nada más (revisión 0013). En ese caso la pantalla va
 * sin menú y con un texto que explica por qué está aquí.
 *
 * Al terminar no se cierra la sesión de este aparato —el servidor la renueva con la clave nueva—,
 * pero sí las de cualquier otro, y la pantalla lo dice: es justo lo que espera quien la cambia
 * porque sospecha que alguien la vio.
 *
 * Va dentro de `Pantalla`, como el resto: con la sesión comprobada y el menú lateral a la vista,
 * porque es una hoja más del árbol («Mi cuenta»).
 */

import { useState } from "react";

import { FormularioClave } from "@/components/formulario-clave";
import { Panel } from "@/components/marco";
import { Pantalla } from "@/components/pantalla";
import { cambiarClave } from "@/lib/auth";

const ENLACE =
  "inline-flex h-12 items-center self-start rounded-[var(--radius-control)] border border-borde-fuerte px-4 text-[0.9375rem] font-medium text-texto transition-colors hover:bg-superficie-alterna";

export default function CambiarClavePage() {
  const [hecho, setHecho] = useState(false);

  return (
    <Pantalla cargando="Cambiar contraseña">
      {(usuario) => (
        <div className="mx-auto w-full max-w-[30rem]">
          {hecho ? (
            <Panel titulo="Contraseña cambiada">
              <div role="status" className="flex flex-col gap-4">
                <p className="max-w-[60ch] text-[0.9375rem] leading-6 text-texto">
                  Desde ahora entras con la contraseña nueva. Este aparato sigue con la sesión
                  abierta; en cualquier otro donde la tuvieras abierta tendrás que volver a entrar.
                </p>
                {/* Recarga completa y no `Link`: la sesión en memoria todavía dice «clave temporal», y
                    el panel volvería a mandar aquí. */}
                <a href="/panel" className={ENLACE}>
                  {usuario.debe_cambiar_clave ? "Entrar al panel" : "Volver al panel"}
                </a>
              </div>
            </Panel>
          ) : usuario.debe_cambiar_clave ? (
            <Panel
              titulo="Elige tu contraseña"
              descripcion="Entraste con una contraseña temporal que te dio otra persona. Antes de seguir, cámbiala por una que solo sepas tú."
              pie="En «Contraseña actual» escribe la temporal que te dieron. La nueva debe tener al menos 12 caracteres."
            >
              <FormularioClave prefijo="clave" cambiar={cambiarClave} alTerminar={() => setHecho(true)} />
            </Panel>
          ) : (
            <Panel
              titulo="Cambiar contraseña"
              descripcion="Te pedimos la actual para que nadie pueda cambiarla con una sesión que dejaste abierta."
              pie="Al cambiarla se cierra tu sesión en cualquier otro aparato. Si entraste con una contraseña que te dio otra persona, cámbiala ahora."
            >
              <FormularioClave prefijo="clave" cambiar={cambiarClave} alTerminar={() => setHecho(true)} />
            </Panel>
          )}
        </div>
      )}
    </Pantalla>
  );
}
