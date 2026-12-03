#!/bin/sh
# Arranque del backend en el contenedor (docs/despliegue.md).
#
# Con MIGRAR_AL_ARRANCAR=true aplica las migraciones pendientes antes de abrir el puerto: en un
# hosting gratuito no hay un paso de "release" aparte, y una version nueva sin su migracion
# fallaria en la primera consulta. Alembic usa DATABASE_URL_MIGRACIONES (el rol duenio de las
# tablas), nunca la del rol de la aplicacion.
#
# El puerto sale de $PORT: Render lo asigna; en local y en docker compose se queda en 8000.
set -e

if [ "${MIGRAR_AL_ARRANCAR:-false}" = "true" ]; then
    echo "Aplicando migraciones..."
    alembic upgrade head
fi

exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" --proxy-headers
