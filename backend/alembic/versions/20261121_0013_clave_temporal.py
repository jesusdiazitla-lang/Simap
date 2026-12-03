"""Contraseñas temporales que hay que cambiar al entrar.

Revision ID: 0013
Revises: 0012

Añade `usuarios.debe_cambiar_clave`. Se pone a verdadero cuando la contraseña la eligió otra persona
—el alta de alguien, el restablecimiento por su administrador o por el operador de SIMAP— y vuelve a
falso cuando el titular la cambia. Mientras es verdadero, la sesión solo sirve para cambiarla
(`app.core.auth.get_claims`).

Las cuentas existentes quedan en falso: no se sabe cuáles siguen con su clave de alta, y obligar a
todo el mundo a cambiarla de golpe al desplegar sería peor que el riesgo que se corrige.

No hace falta tocar permisos: `app_user` y `operador_user` tienen UPDATE sobre la tabla entera
(revisión 0003), y la política del operador ya lo limita a las filas de administradores.
"""

from __future__ import annotations

import sqlalchemy as sa

from alembic import op

revision: str = "0013"
down_revision: str | None = "0012"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.add_column(
        "usuarios",
        sa.Column(
            "debe_cambiar_clave", sa.Boolean(), nullable=False, server_default=sa.text("false")
        ),
    )


def downgrade() -> None:
    op.drop_column("usuarios", "debe_cambiar_clave")
