/**
 * Personal de la empresa, gestionado por su administrador (RF-03). Tipos y llamadas a la API.
 *
 * La contraseña de cada alta la genera el servidor y llega una sola vez, en la respuesta: no se
 * guarda en ningún sitio del navegador.
 */

import { llamar } from "@/lib/api";
import type { Rol } from "@/lib/auth";

export interface Persona {
  readonly id: string;
  readonly nombre: string;
  readonly correo: string;
  readonly rol: Rol;
  readonly activo: boolean;
  readonly creado_en: string;
  /** Aún no ha cambiado la clave temporal que se le dio. */
  readonly debe_cambiar_clave?: boolean;
}

export interface PersonaConClave {
  readonly usuario: Persona;
  readonly password_temporal: string;
}

export async function listarPersonal(): Promise<readonly Persona[]> {
  return llamar<Persona[]>("/usuarios");
}

export async function darDeAltaPersona(datos: {
  nombre: string;
  correo: string;
  rol: Rol;
}): Promise<PersonaConClave> {
  return llamar<PersonaConClave>("/usuarios", { method: "POST", cuerpo: datos });
}

export async function editarPersona(
  id: string,
  cambios: { nombre?: string; rol?: Rol; activo?: boolean },
): Promise<Persona> {
  return llamar<Persona>(`/usuarios/${encodeURIComponent(id)}`, { method: "PATCH", cuerpo: cambios });
}

/** Clave temporal nueva. Con `dictada`, se usa esa; sin ella, la genera el servidor. */
export async function restablecerClavePersona(id: string, dictada?: string): Promise<PersonaConClave> {
  return llamar<PersonaConClave>(`/usuarios/${encodeURIComponent(id)}/restablecer-clave`, {
    method: "POST",
    cuerpo: dictada ? { password_temporal: dictada } : undefined,
  });
}
