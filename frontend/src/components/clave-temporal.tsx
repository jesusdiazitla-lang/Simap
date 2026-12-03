"use client";

/**
 * Restablecer la clave de otra persona: dictarle una temporal o dejar que SIMAP la genere.
 *
 * Lo usan los dos planos: el administrador de una planta con su personal y el operador de SIMAP con
 * el administrador de una empresa. No llama a la API: recibe qué hacer al confirmar, igual que
 * `FormularioClave`, para que una pantalla de cliente no acabe llamando al endpoint del operador.
 *
 * Dictarla sirve cuando la entrega es por teléfono o en persona y una clave aleatoria es difícil de
 * transmitir. No da acceso duradero a quien la dicta: la cuenta queda obligada a cambiarla al entrar
 * (revisión 0013), y desde ese momento quien la dictó ya no la conoce.
 */

import { useState } from "react";

import { Boton } from "@/components/boton";
import { Campo } from "@/components/campo";

/** Igual que `MIN_PASSWORD` en `backend/app/schemas/auth.py`. El servidor lo vuelve a comprobar. */
const MIN_CLAVE = 12;

export function ClaveTemporal({
  id,
  para,
  enCurso,
  alConfirmar,
  alCancelar,
}: {
  /** Prefijo del `id` del campo, único en la página. */
  readonly id: string;
  /** A quién se le restablece, para el texto («Ana Pérez», «el administrador de Metalúrgica»). */
  readonly para: string;
  readonly enCurso: boolean;
  /** `dictada` vacía o ausente: que la genere el servidor. */
  readonly alConfirmar: (dictada?: string) => void;
  readonly alCancelar: () => void;
}) {
  const [dictada, setDictada] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);

  function confirmar(): void {
    const limpia = dictada.trim();
    if (limpia !== "" && limpia.length < MIN_CLAVE) {
      setError(`Debe tener al menos ${MIN_CLAVE} caracteres, o déjala vacía para generar una.`);
      return;
    }
    setError(undefined);
    alConfirmar(limpia === "" ? undefined : limpia);
  }

  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-control)] border border-borde bg-superficie-alterna p-3">
      <p className="text-[0.8125rem] leading-5 text-texto">
        Nueva clave temporal para {para}. Sus sesiones abiertas se cerrarán, y al entrar tendrá que
        cambiarla por una propia.
      </p>
      <Campo
        id={`${id}-dictada`}
        etiqueta="Clave temporal"
        nombre="password_temporal"
        tipo="text"
        valor={dictada}
        onCambio={setDictada}
        error={error}
        ayuda="Opcional. Escríbela para dictarla; si la dejas vacía, SIMAP genera una."
        autoComplete="off"
        maxLength={128}
      />
      <div className="grid grid-cols-2 gap-2">
        <Boton tipo="button" variante="secundario" deshabilitado={enCurso} onClick={alCancelar}>
          Cancelar
        </Boton>
        <Boton tipo="button" enCurso={enCurso} textoEnCurso="Un momento…" onClick={confirmar}>
          {dictada.trim() === "" ? "Generar clave" : "Poner esta clave"}
        </Boton>
      </div>
    </div>
  );
}
