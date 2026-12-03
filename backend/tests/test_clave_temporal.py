"""Contraseñas temporales: se ponen al dar de alta o restablecer y hay que cambiarlas al entrar.

RF-02 (acceso) y RF-03 (gestión del personal). Una sesión abierta con una clave que eligió otra
persona solo sirve para ver quién es uno y cambiarla; el resto de la API responde 403 con la
cabecera `X-SIMAP-Motivo: cambio-de-clave`. Se comprueba en el servidor porque la API se puede
llamar sin pasar por la interfaz.
"""

from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.core.auth import MOTIVO_CAMBIO_CLAVE
from tests.conftest import requiere_base
from tests.planta import PASSWORD_PROPIA, Planta, entrar, entrar_cambiando_clave, montar_planta

pytestmark = requiere_base

CLAVE_DICTADA = "temporal-dictada-2026"


def _alta_operario(planta: Planta) -> tuple[str, str, str]:
    """Da de alta un operario y devuelve (id, correo, clave temporal)."""
    correo = f"op-{uuid4().hex}@example.com"
    alta = planta.pedir(
        planta.admin,
        "POST",
        "/usuarios",
        json={"nombre": "Operario nuevo", "correo": correo, "rol": "operario"},
    )
    assert alta.status_code == 201, alta.text
    cuerpo = alta.json()
    assert cuerpo["usuario"]["debe_cambiar_clave"] is True
    return cuerpo["usuario"]["id"], correo, cuerpo["password_temporal"]


def test_rf02_la_clave_temporal_solo_sirve_para_cambiarla(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    planta = montar_planta(client, monkeypatch, "Planta")
    _id, correo, temporal = _alta_operario(planta)
    persona = entrar(client, correo, temporal)

    # Sabe quién es, y que tiene que cambiar la clave: la interfaz lo usa para llevarle allí.
    yo = planta.pedir(persona, "GET", "/auth/yo")
    assert yo.status_code == 200
    assert yo.json()["debe_cambiar_clave"] is True

    # Pero no puede trabajar: 403 con el motivo en la cabecera, no un «tu rol no puede».
    bloqueada = planta.pedir(persona, "GET", "/activos")
    assert bloqueada.status_code == 403
    assert bloqueada.headers["X-SIMAP-Motivo"] == MOTIVO_CAMBIO_CLAVE


def test_rf02_cambiar_la_clave_temporal_levanta_la_restriccion(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    planta = montar_planta(client, monkeypatch, "Planta")
    _id, correo, temporal = _alta_operario(planta)

    persona = entrar_cambiando_clave(client, correo, temporal)

    assert planta.pedir(persona, "GET", "/activos").status_code == 200
    assert planta.pedir(persona, "GET", "/auth/yo").json()["debe_cambiar_clave"] is False
    # Y la temporal ya no abre la cuenta: quien la dio dejó de conocer la clave.
    client.cookies.clear()
    viejo = client.post("/api/v1/auth/login", json={"correo": correo, "password": temporal})
    assert viejo.status_code == 401


def test_rf02_renovar_la_sesion_no_quita_la_marca(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    """El refresh vuelve a leer la marca de la base: renovar no se salta el cambio."""
    planta = montar_planta(client, monkeypatch, "Planta")
    _id, correo, temporal = _alta_operario(planta)

    client.cookies.clear()
    assert (
        client.post("/api/v1/auth/login", json={"correo": correo, "password": temporal}).status_code
        == 200
    )
    renovada = client.post("/api/v1/auth/refresh")
    assert renovada.status_code == 200
    assert renovada.json()["usuario"]["debe_cambiar_clave"] is True
    assert client.get("/api/v1/activos").status_code == 403


def test_rf03_el_administrador_puede_dictar_la_clave_temporal(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    planta = montar_planta(client, monkeypatch, "Planta")
    usuario_id, correo, temporal = _alta_operario(planta)
    entrar_cambiando_clave(client, correo, temporal)

    reset = planta.pedir(
        planta.admin,
        "POST",
        f"/usuarios/{usuario_id}/restablecer-clave",
        json={"password_temporal": CLAVE_DICTADA},
    )
    assert reset.status_code == 200, reset.text
    assert reset.json()["password_temporal"] == CLAVE_DICTADA
    assert reset.json()["usuario"]["debe_cambiar_clave"] is True

    # La clave que ya había elegido deja de servir, y la dictada entra con la restricción.
    client.cookies.clear()
    propia = client.post("/api/v1/auth/login", json={"correo": correo, "password": PASSWORD_PROPIA})
    assert propia.status_code == 401
    persona = entrar(client, correo, CLAVE_DICTADA)
    assert planta.pedir(persona, "GET", "/activos").status_code == 403


def test_rf03_sin_clave_dictada_se_genera_una(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    planta = montar_planta(client, monkeypatch, "Planta")
    usuario_id, _correo, temporal = _alta_operario(planta)

    reset = planta.pedir(planta.admin, "POST", f"/usuarios/{usuario_id}/restablecer-clave")
    assert reset.status_code == 200, reset.text
    generada = reset.json()["password_temporal"]
    assert generada and generada != temporal


def test_rf03_la_clave_dictada_cumple_el_minimo(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    planta = montar_planta(client, monkeypatch, "Planta")
    usuario_id, _correo, _temporal = _alta_operario(planta)

    corta = planta.pedir(
        planta.admin,
        "POST",
        f"/usuarios/{usuario_id}/restablecer-clave",
        json={"password_temporal": "corta"},
    )
    assert corta.status_code == 422


def test_rf02_la_nueva_no_puede_ser_la_temporal(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    planta = montar_planta(client, monkeypatch, "Planta")
    _id, correo, temporal = _alta_operario(planta)
    persona = entrar(client, correo, temporal)

    igual = planta.pedir(
        persona,
        "POST",
        "/auth/cambiar-clave",
        json={"password_actual": temporal, "password_nueva": temporal},
    )
    assert igual.status_code == 422
