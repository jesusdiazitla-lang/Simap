"""Los widgets de cada rol (08-fase5, 8.4; RF-27): qué consulta cada uno y quién lo ve.

| Rol            | Widgets                                                         |
|----------------|-----------------------------------------------------------------|
| operario       | mis_lecturas, mis_alertas                                       |
| tecnico_taller | cola_taller, mis_trabajos                                       |
| supervisor     | contadores, alertas_campo, alertas_sistema, ordenes_abiertas    |
| gerente        | indicadores, repuestos_costo, riesgo_top, riesgo_cobertura      |
| administrador  | los del supervisor y los del gerente, más salud (9)             |

Desde el rediseño del inicio (fase 1), gerente y administrador reciben además `atencion`: los
contadores de «Requiere atención».

Cada consulta abre su propia transacción de solo lectura con el tenant de la sesión
(`sesion_de_lectura`). Los datos que devuelven son JSON sin `Decimal` ni fechas crudas: dinero como
texto con dos decimales, instantes en ISO 8601.
"""

from __future__ import annotations

import dataclasses
from datetime import datetime
from decimal import Decimal
from typing import Any

from app.db.deps import sesion_de_lectura
from app.services.paneles import consultas
from app.services.paneles.ensamblador import Contexto, Widget
from app.services.paneles.indicadores import (
    TZ_PLATAFORMA,
    Mes,
    Resumen,
    calcular_meses,
    cubos,
    resumir,
)

OPERARIO, TECNICO, SUPERVISOR, GERENTE, ADMIN = (
    "operario",
    "tecnico_taller",
    "supervisor",
    "gerente",
    "administrador",
)

#: Límites de tiempo (8.3): 3 s los indicadores, 2 s los demás (RNF-04 pide < 2 s para el riesgo).
TIMEOUT_INDICADORES = 3.0
TIMEOUT_WIDGET = 2.0


def _json(valor: Any) -> Any:
    if isinstance(valor, Decimal):
        return f"{valor:.2f}"
    if isinstance(valor, float):
        return round(valor, 6)
    if isinstance(valor, tuple):
        return [_json(v) for v in valor]
    if hasattr(valor, "isoformat"):
        return valor.isoformat()
    return valor


def serializar_mes(m: Mes) -> dict[str, Any]:
    return {k: _json(v) for k, v in dataclasses.asdict(m).items()}


def serializar_resumen(r: Resumen) -> dict[str, Any]:
    return {k: _json(v) for k, v in dataclasses.asdict(r).items()}


#: Meses de la serie de tendencia (minigráficas y disponibilidad por mes del inicio).
MESES_TENDENCIA = 12


def inicio_tendencia(ahora: datetime) -> datetime:
    """Día 1 del mes `MESES_TENDENCIA - 1` meses antes del actual, en la zona de la plataforma."""
    local = ahora.astimezone(TZ_PLATAFORMA)
    total = local.year * 12 + (local.month - 1) - (MESES_TENDENCIA - 1)
    return datetime(total // 12, total % 12 + 1, 1, tzinfo=TZ_PLATAFORMA)


def _punto(m: Mes, ahora: datetime) -> dict[str, Any]:
    """Un mes de la serie de tendencia, con sus razones ya armadas y si está a medias."""
    r = resumir([m])
    local = ahora.astimezone(TZ_PLATAFORMA)
    return {
        "mes": m.mes.isoformat(),
        "parcial": (m.mes.year, m.mes.month) == (local.year, local.month),
        "disponibilidad": _json(r.disponibilidad),
        "mtbf_h": _json(r.mtbf_h),
        "mttr_h": _json(r.mttr_h),
        "costo_total": _json(r.costo_total),
        "porcentaje_planificado": _json(r.porcentaje_planificado),
        "fallas": r.fallas,
    }


async def calcular_indicadores(ctx: Contexto) -> dict[str, Any]:
    """Los cuatro conjuntos de datos en una transacción con una foto fija (8.6), y el cálculo.

    Además del periodo pedido devuelve el **periodo anterior** de la misma duración (para comparar,
    inicio §4 bloque 6) y la **serie de los últimos 12 meses** (minigráficas, bloque 7). Se consulta
    una sola vez el rango que cubre los tres y se reparte por meses: `calcular_meses` recorta cada
    dato a su mes, así que los tres salen de la misma foto.
    """
    duracion = ctx.hasta - ctx.desde
    desde_anterior = ctx.desde - duracion
    desde_serie = inicio_tendencia(ctx.ahora)
    ini = min(desde_anterior, desde_serie, ctx.desde)
    fin = max(ctx.hasta, ctx.ahora)
    async with sesion_de_lectura(ctx.empresa_id) as s:
        equipos = await consultas.equipos(s, ctx.ubicacion)
        paradas = await consultas.paradas(s, ctx.ubicacion, ini, fin)
        ordenes = await consultas.ordenes(s, ctx.ubicacion, ini, fin)
        lecturas = await consultas.lecturas(s, ctx.ubicacion, ini, fin)
        consumos = await consultas.consumos(s, ctx.ubicacion, ini, fin)

    def meses_de(desde: datetime, hasta: datetime) -> list[Mes]:
        return calcular_meses(
            cubos(desde, hasta, ctx.ahora), equipos, paradas, ordenes, lecturas, consumos
        )

    meses = meses_de(ctx.desde, ctx.hasta)
    anteriores = meses_de(desde_anterior, ctx.desde)
    serie = meses_de(desde_serie, ctx.ahora)
    return {
        "desde": ctx.desde.isoformat(),
        "hasta": ctx.hasta.isoformat(),
        "resumen": serializar_resumen(resumir(meses)),
        "anterior": {
            "desde": desde_anterior.isoformat(),
            "hasta": ctx.desde.isoformat(),
            "resumen": serializar_resumen(resumir(anteriores)),
        },
        "meses": [serializar_mes(m) for m in meses],
        "serie": [_punto(m, ctx.ahora) for m in serie],
        # Los mismos 12 meses con todas sus cantidades, para las gráficas de tendencia.
        "meses_tendencia": [serializar_mes(m) for m in serie],
    }


async def _repuestos_costo(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.repuestos_costo(s, ctx.ubicacion, ctx.desde, ctx.hasta)


async def _riesgo_top(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.riesgo_top(s, ctx.ubicacion)


async def _riesgo_cobertura(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.riesgo_cobertura(s, ctx.ubicacion)


async def _mis_lecturas(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.mis_lecturas(s, ctx.usuario_id)


async def _mis_alertas(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.mis_alertas(s, ctx.usuario_id)


async def _cola_taller(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.cola_taller(s)


async def _mis_trabajos(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.mis_trabajos(s, ctx.usuario_id)


async def _contadores(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.contadores(s, ctx.ubicacion)


async def _alertas_campo(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.alertas_campo(s, ctx.ubicacion)


async def _alertas_sistema(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.alertas_sistema(s, ctx.ubicacion)


async def _ordenes_abiertas(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.ordenes_abiertas(s, ctx.ubicacion, ctx.ahora)


async def _atencion(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.atencion(s, ctx.ubicacion, ctx.ahora)


async def _salud(ctx: Contexto) -> Any:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.salud(s)


def _w(nombre: str, consulta: Any, *roles: str, timeout: float = TIMEOUT_WIDGET) -> Widget:
    return Widget(nombre, consulta, frozenset(roles), timeout)


WIDGETS: tuple[Widget, ...] = (
    _w("mis_lecturas", _mis_lecturas, OPERARIO),
    _w("mis_alertas", _mis_alertas, OPERARIO),
    _w("cola_taller", _cola_taller, TECNICO),
    _w("mis_trabajos", _mis_trabajos, TECNICO),
    _w("contadores", _contadores, SUPERVISOR, ADMIN),
    _w("alertas_campo", _alertas_campo, SUPERVISOR, ADMIN),
    _w("alertas_sistema", _alertas_sistema, SUPERVISOR, ADMIN),
    _w("ordenes_abiertas", _ordenes_abiertas, SUPERVISOR, ADMIN),
    _w("indicadores", calcular_indicadores, GERENTE, ADMIN, timeout=TIMEOUT_INDICADORES),
    _w("repuestos_costo", _repuestos_costo, GERENTE, ADMIN),
    _w("riesgo_top", _riesgo_top, GERENTE, ADMIN),
    _w("riesgo_cobertura", _riesgo_cobertura, GERENTE, ADMIN),
    _w("salud", _salud, ADMIN),
    # Panel de inicio (fase 1): «Requiere atención» para gerencia y administración.
    _w("atencion", _atencion, GERENTE, ADMIN),
)

#: Roles que ven el filtro de planta y el de periodo (10.1).
CON_FILTRO_DE_PLANTA = frozenset({SUPERVISOR, GERENTE, ADMIN})


async def lista_plantas(ctx: Contexto) -> list[str]:
    async with sesion_de_lectura(ctx.empresa_id) as s:
        return await consultas.plantas(s)
