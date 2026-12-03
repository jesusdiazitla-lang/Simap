"""Pone contraseña a una cuenta de la base de DESARROLLO (cuentas de ejemplo, demo, pruebas e2e).

POR QUÉ EXISTE
--------------
Las cuentas de ejemplo (`seed_demo.py`, `seed_sectores.py`) nacen con claves aleatorias que se
imprimen una sola vez, y las pruebas e2e cambian contraseñas y a veces no las devuelven. Cuando se
pierde una, la única salida era recrear la empresa entera. Con esto se le pone una clave conocida a
una cuenta concreta y se sigue trabajando.

En PRODUCCIÓN esto no se hace así: el administrador de la planta restablece a su personal desde
«Usuarios», y el operador de SIMAP restablece al administrador desde su consola. Los dos pueden
dictar una clave temporal, que el titular tiene que cambiar al entrar.

POR QUÉ NO ES UN COMANDO DE `app.cli`
--------------------------------------
Escribe la contraseña de cualquier cuenta de cualquier empresa sin dejar rastro en la bitácora del
operador. Eso no debe estar a un tecleo de una base con clientes reales. Vive en `tools/`, como
`limpiar_datos_de_prueba.py`, y se niega a correr si la URL no apunta a `localhost`.

QUÉ HACE
--------
- Guarda el hash Argon2id de la clave (con el mismo `hash_password` del backend).
- Sube `version_clave`: las sesiones abiertas de esa cuenta dejan de renovarse.
- Con `--temporal`, marca la cuenta para que tenga que cambiar la clave al entrar, igual que un
  restablecimiento real. Sin él, la clave queda como definitiva (lo práctico para una demo).

Uso (desde la raíz del repositorio):

    python tools/clave_cuenta.py --listar                       # cuentas por empresa
    python tools/clave_cuenta.py --listar --empresa Demo        # solo las de una empresa
    python tools/clave_cuenta.py gerente@demo.example.com       # pide la clave sin mostrarla
    python tools/clave_cuenta.py gerente@demo.example.com --generar
    python tools/clave_cuenta.py admin@x.com --generar --temporal
"""

from __future__ import annotations

import argparse
import asyncio
import getpass
import os
import sys
from pathlib import Path

from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

# Se reutiliza el hash del backend: la cuenta tiene que entrar como cualquier otra. La configuración
# del backend se lee de `backend/.env` desde su carpeta.
BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))
os.chdir(BACKEND)
from app.core.security import generar_clave_temporal, hash_password  # noqa: E402
from app.schemas.auth import MAX_PASSWORD, MIN_PASSWORD  # noqa: E402

#: Superusuario: el único rol que ve las cuentas de todas las empresas a la vez. Por eso esto es
#: una herramienta de desarrollo y no una ruta de la aplicación.
URL = "postgresql+asyncpg://simap:simap_dev@localhost:5432/simap"


def _url_local() -> bool:
    return "localhost" in URL or "127.0.0.1" in URL


async def listar(empresa: str | None) -> int:
    motor = create_async_engine(URL)
    try:
        async with motor.begin() as conn:
            filas = (
                await conn.execute(
                    text(
                        "SELECT e.nombre, u.correo, u.rol, u.activo, u.debe_cambiar_clave"
                        " FROM usuarios u JOIN empresas e ON e.id = u.empresa_id"
                        " WHERE (CAST(:empresa AS text) IS NULL OR e.nombre = :empresa)"
                        " ORDER BY e.nombre, u.rol, u.correo"
                    ),
                    {"empresa": empresa},
                )
            ).all()
    finally:
        await motor.dispose()
    if not filas:
        print("No hay cuentas" + (f" en la empresa «{empresa}»." if empresa else "."))
        return 1
    actual = None
    for nombre, correo, rol, activo, temporal in filas:
        if nombre != actual:
            print(f"\n{nombre}")
            actual = nombre
        marcas = ("" if activo else " [dado de baja]") + (" [clave temporal]" if temporal else "")
        print(f"  {rol:<15} {correo}{marcas}")
    return 0


async def poner_clave(correo: str, clave: str, temporal: bool) -> int:
    motor = create_async_engine(URL)
    try:
        async with motor.begin() as conn:
            fila = (
                await conn.execute(
                    text(
                        "UPDATE usuarios SET password_hash = :hash,"
                        " version_clave = version_clave + 1, debe_cambiar_clave = :temporal"
                        " WHERE correo = :correo RETURNING rol, activo"
                    ),
                    {"hash": hash_password(clave), "temporal": temporal, "correo": correo},
                )
            ).first()
    finally:
        await motor.dispose()
    if fila is None:
        print(f"No existe ninguna cuenta con el correo {correo}.", file=sys.stderr)
        return 1
    rol, activo = fila
    print(f"Clave puesta a {correo} ({rol}).")
    if temporal:
        print("Es temporal: tendrá que cambiarla al entrar.")
    if not activo:
        print("Aviso: la cuenta está dada de baja y no podrá entrar hasta reactivarla.")
    return 0


def _pedir_clave() -> str | None:
    clave = getpass.getpass("Clave nueva: ")
    if getpass.getpass("Repítela: ") != clave:
        print("Las dos claves no coinciden.", file=sys.stderr)
        return None
    return clave


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Pone contraseña a una cuenta de la base de desarrollo."
    )
    parser.add_argument("correo", nargs="?", help="Correo de la cuenta.")
    parser.add_argument("--listar", action="store_true", help="Lista las cuentas y termina.")
    parser.add_argument("--empresa", help="Con --listar: solo las cuentas de esta empresa.")
    parser.add_argument(
        "--generar", action="store_true", help="Genera una clave aleatoria y la muestra."
    )
    parser.add_argument(
        "--temporal",
        action="store_true",
        help="Obliga a cambiarla al entrar, como un restablecimiento real.",
    )
    args = parser.parse_args()

    if not _url_local():
        print("La URL no apunta a localhost. Abortando por seguridad.", file=sys.stderr)
        return 1
    if args.listar:
        return asyncio.run(listar(args.empresa))
    if not args.correo:
        parser.error("indica el correo de la cuenta, o usa --listar")

    # La clave nunca va como argumento: quedaría en el historial de la terminal.
    clave = generar_clave_temporal() if args.generar else _pedir_clave()
    if clave is None:
        return 1
    if not MIN_PASSWORD <= len(clave) <= MAX_PASSWORD:
        print(f"La clave tiene que tener entre {MIN_PASSWORD} y {MAX_PASSWORD} caracteres.")
        return 1

    resultado = asyncio.run(poner_clave(args.correo.strip().lower(), clave, args.temporal))
    if resultado == 0 and args.generar:
        print(f"Clave: {clave}")
    return resultado


if __name__ == "__main__":
    raise SystemExit(main())
