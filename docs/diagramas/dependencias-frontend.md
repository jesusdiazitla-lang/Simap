# Grafo de dependencias - Frontend (Next.js)

> Generado automáticamente por `python tools/graph/graph.py build`. No editar a mano.

```mermaid
graph LR
  subgraph app[app]
    src_app_activos__id__componentes_page_tsx["app/activos/[id]/componentes/page.tsx"]
    src_app_activos__id__editar_page_tsx["app/activos/[id]/editar/page.tsx"]
    src_app_activos__id__etiqueta_page_tsx["app/activos/[id]/etiqueta/page.tsx"]
    src_app_activos__id__falla_page_tsx["app/activos/[id]/falla/page.tsx"]
    src_app_activos_nuevo_page_tsx["app/activos/nuevo/page.tsx"]
    src_app_activos_page_tsx["app/activos/page.tsx"]
    src_app_alertas_sistema_page_tsx["app/alertas-sistema/page.tsx"]
    src_app_alertas_page_tsx["app/alertas/page.tsx"]
    src_app_componentes__id__modelo_page_tsx["app/componentes/[id]/modelo/page.tsx"]
    src_app_componentes_page_tsx["app/componentes/page.tsx"]
    src_app_configuracion_prediccion_page_tsx["app/configuracion/prediccion/page.tsx"]
    src_app_equipo_page_tsx["app/equipo/page.tsx"]
    src_app_escanear_page_tsx["app/escanear/page.tsx"]
    src_app_inventario__id__page_tsx["app/inventario/[id]/page.tsx"]
    src_app_inventario_page_tsx["app/inventario/page.tsx"]
    src_app_layout_tsx["app/layout.tsx"]
    src_app_globals_css["app/globals.css"]
    src_app_login_page_tsx["app/login/page.tsx"]
    src_app_not_found_tsx["app/not-found.tsx"]
    src_app_operador_clave_page_tsx["app/operador/clave/page.tsx"]
    src_app_operador_page_tsx["app/operador/page.tsx"]
    src_app_ordenes__id__page_tsx["app/ordenes/[id]/page.tsx"]
    src_app_ordenes_page_tsx["app/ordenes/page.tsx"]
    src_app_page_tsx["app/page.tsx"]
    src_app_panel_clave_page_tsx["app/panel/clave/page.tsx"]
    src_app_panel_page_tsx["app/panel/page.tsx"]
    src_app_panel_usuarios_page_tsx["app/panel/usuarios/page.tsx"]
    src_app_riesgo_page_tsx["app/riesgo/page.tsx"]
  end
  subgraph components[components]
    src_components_boton_tsx["components/boton.tsx"]
    src_components_estado_tsx["components/estado.tsx"]
    src_components_iconos_tsx["components/iconos.tsx"]
    src_components_marco_tsx["components/marco.tsx"]
    src_components_pantalla_tsx["components/pantalla.tsx"]
    src_components_arbol_navegacion_tsx["components/arbol-navegacion.tsx"]
    src_components_avisos_cola_tsx["components/avisos-cola.tsx"]
    src_components_barra_sesion_tsx["components/barra-sesion.tsx"]
    src_components_indicador_cola_tsx["components/indicador-cola.tsx"]
    src_components_campo_tsx["components/campo.tsx"]
    src_components_formulario_activo_tsx["components/formulario-activo.tsx"]
    src_components_formulario_falla_tsx["components/formulario-falla.tsx"]
    src_components_formulario_horometro_tsx["components/formulario-horometro.tsx"]
    src_components_riesgo_tsx["components/riesgo.tsx"]
    src_components_segmento_tsx["components/segmento.tsx"]
    src_components_lecturas_por_revisar_tsx["components/lecturas-por-revisar.tsx"]
    src_components_formulario_alerta_tsx["components/formulario-alerta.tsx"]
    src_components_escaner_qr_tsx["components/escaner-qr.tsx"]
    src_components_registro_sw_tsx["components/registro-sw.tsx"]
    src_components_formulario_clave_tsx["components/formulario-clave.tsx"]
    src_components_clave_temporal_tsx["components/clave-temporal.tsx"]
    src_components_acciones_orden_tsx["components/acciones-orden.tsx"]
    src_components_historial_orden_tsx["components/historial-orden.tsx"]
    src_components_repuestos_orden_tsx["components/repuestos-orden.tsx"]
    src_components_graficas_tsx["components/graficas.tsx"]
    src_components_inicio_tsx["components/inicio.tsx"]
  end
  subgraph lib[lib]
    src_lib_formato_ts["lib/formato.ts"]
    src_lib_auth_ts["lib/auth.ts"]
    src_lib_api_ts["lib/api.ts"]
    src_lib_campo_ts["lib/campo.ts"]
    src_lib_activos_ts["lib/activos.ts"]
    src_lib_offline_queue_ts["lib/offline-queue.ts"]
    src_lib_ordenes_ts["lib/ordenes.ts"]
    src_lib_sesion_ts["lib/sesion.ts"]
    src_lib_prediccion_ts["lib/prediccion.ts"]
    src_lib_captura_ts["lib/captura.ts"]
    src_lib_horometro_ts["lib/horometro.ts"]
    src_lib_sondeo_ts["lib/sondeo.ts"]
    src_lib_qr_ts["lib/qr.ts"]
    src_lib_inventario_ts["lib/inventario.ts"]
    src_lib_acceso_ts["lib/acceso.ts"]
    src_lib_operador_ts["lib/operador.ts"]
    src_lib_paneles_ts["lib/paneles.ts"]
    src_lib_usuarios_ts["lib/usuarios.ts"]
  end
  subgraph src[src]
    src_proxy_ts["proxy.ts"]
  end
  src_app_activos__id__componentes_page_tsx --> src_components_boton_tsx
  src_app_activos__id__componentes_page_tsx --> src_components_estado_tsx
  src_app_activos__id__componentes_page_tsx --> src_components_iconos_tsx
  src_app_activos__id__componentes_page_tsx --> src_components_marco_tsx
  src_app_activos__id__componentes_page_tsx --> src_components_pantalla_tsx
  src_app_activos__id__componentes_page_tsx --> src_lib_activos_ts
  src_app_activos__id__componentes_page_tsx --> src_lib_api_ts
  src_app_activos__id__componentes_page_tsx --> src_lib_auth_ts
  src_app_activos__id__componentes_page_tsx --> src_lib_formato_ts
  src_app_activos__id__componentes_page_tsx --> src_lib_prediccion_ts
  src_components_estado_tsx --> src_components_iconos_tsx
  src_components_marco_tsx --> src_components_iconos_tsx
  src_components_marco_tsx --> src_lib_formato_ts
  src_components_pantalla_tsx --> src_components_arbol_navegacion_tsx
  src_components_pantalla_tsx --> src_components_avisos_cola_tsx
  src_components_pantalla_tsx --> src_components_barra_sesion_tsx
  src_components_pantalla_tsx --> src_components_boton_tsx
  src_components_pantalla_tsx --> src_components_marco_tsx
  src_components_pantalla_tsx --> src_lib_auth_ts
  src_components_pantalla_tsx --> src_lib_sesion_ts
  src_components_arbol_navegacion_tsx --> src_components_iconos_tsx
  src_components_arbol_navegacion_tsx --> src_lib_auth_ts
  src_lib_auth_ts --> src_lib_api_ts
  src_components_avisos_cola_tsx --> src_components_boton_tsx
  src_components_avisos_cola_tsx --> src_components_iconos_tsx
  src_components_avisos_cola_tsx --> src_lib_auth_ts
  src_components_avisos_cola_tsx --> src_lib_campo_ts
  src_components_avisos_cola_tsx --> src_lib_formato_ts
  src_components_avisos_cola_tsx --> src_lib_offline_queue_ts
  src_components_avisos_cola_tsx --> src_lib_ordenes_ts
  src_lib_campo_ts --> src_lib_activos_ts
  src_lib_campo_ts --> src_lib_api_ts
  src_lib_activos_ts --> src_lib_api_ts
  src_lib_offline_queue_ts --> src_lib_activos_ts
  src_lib_offline_queue_ts --> src_lib_api_ts
  src_lib_offline_queue_ts --> src_lib_auth_ts
  src_lib_offline_queue_ts --> src_lib_campo_ts
  src_lib_ordenes_ts --> src_lib_activos_ts
  src_lib_ordenes_ts --> src_lib_api_ts
  src_lib_ordenes_ts --> src_lib_auth_ts
  src_lib_ordenes_ts --> src_lib_offline_queue_ts
  src_components_barra_sesion_tsx --> src_components_arbol_navegacion_tsx
  src_components_barra_sesion_tsx --> src_components_indicador_cola_tsx
  src_components_barra_sesion_tsx --> src_lib_auth_ts
  src_components_barra_sesion_tsx --> src_lib_sesion_ts
  src_components_indicador_cola_tsx --> src_components_iconos_tsx
  src_components_indicador_cola_tsx --> src_lib_offline_queue_ts
  src_lib_sesion_ts --> src_lib_api_ts
  src_lib_sesion_ts --> src_lib_auth_ts
  src_lib_sesion_ts --> src_lib_offline_queue_ts
  src_lib_prediccion_ts --> src_lib_activos_ts
  src_lib_prediccion_ts --> src_lib_api_ts
  src_lib_prediccion_ts --> src_lib_ordenes_ts
  src_app_activos__id__editar_page_tsx --> src_components_boton_tsx
  src_app_activos__id__editar_page_tsx --> src_components_campo_tsx
  src_app_activos__id__editar_page_tsx --> src_components_formulario_activo_tsx
  src_app_activos__id__editar_page_tsx --> src_components_marco_tsx
  src_app_activos__id__editar_page_tsx --> src_components_pantalla_tsx
  src_app_activos__id__editar_page_tsx --> src_lib_activos_ts
  src_app_activos__id__editar_page_tsx --> src_lib_api_ts
  src_app_activos__id__editar_page_tsx --> src_lib_formato_ts
  src_components_formulario_activo_tsx --> src_components_boton_tsx
  src_components_formulario_activo_tsx --> src_components_campo_tsx
  src_components_formulario_activo_tsx --> src_lib_activos_ts
  src_components_formulario_activo_tsx --> src_lib_api_ts
  src_app_activos__id__etiqueta_page_tsx --> src_components_boton_tsx
  src_app_activos__id__etiqueta_page_tsx --> src_components_iconos_tsx
  src_app_activos__id__etiqueta_page_tsx --> src_components_marco_tsx
  src_app_activos__id__etiqueta_page_tsx --> src_components_pantalla_tsx
  src_app_activos__id__etiqueta_page_tsx --> src_lib_activos_ts
  src_app_activos__id__falla_page_tsx --> src_components_formulario_falla_tsx
  src_app_activos__id__falla_page_tsx --> src_components_marco_tsx
  src_app_activos__id__falla_page_tsx --> src_components_pantalla_tsx
  src_app_activos__id__falla_page_tsx --> src_lib_activos_ts
  src_app_activos__id__falla_page_tsx --> src_lib_api_ts
  src_app_activos__id__falla_page_tsx --> src_lib_auth_ts
  src_components_formulario_falla_tsx --> src_components_boton_tsx
  src_components_formulario_falla_tsx --> src_components_campo_tsx
  src_components_formulario_falla_tsx --> src_components_formulario_horometro_tsx
  src_components_formulario_falla_tsx --> src_components_iconos_tsx
  src_components_formulario_falla_tsx --> src_lib_activos_ts
  src_components_formulario_falla_tsx --> src_lib_api_ts
  src_components_formulario_falla_tsx --> src_lib_auth_ts
  src_components_formulario_falla_tsx --> src_lib_campo_ts
  src_components_formulario_falla_tsx --> src_lib_formato_ts
  src_components_formulario_falla_tsx --> src_lib_horometro_ts
  src_components_formulario_falla_tsx --> src_lib_ordenes_ts
  src_components_formulario_horometro_tsx --> src_components_boton_tsx
  src_components_formulario_horometro_tsx --> src_components_campo_tsx
  src_components_formulario_horometro_tsx --> src_components_iconos_tsx
  src_components_formulario_horometro_tsx --> src_lib_activos_ts
  src_components_formulario_horometro_tsx --> src_lib_api_ts
  src_components_formulario_horometro_tsx --> src_lib_auth_ts
  src_components_formulario_horometro_tsx --> src_lib_campo_ts
  src_components_formulario_horometro_tsx --> src_lib_captura_ts
  src_components_formulario_horometro_tsx --> src_lib_formato_ts
  src_components_formulario_horometro_tsx --> src_lib_horometro_ts
  src_lib_captura_ts --> src_lib_activos_ts
  src_lib_captura_ts --> src_lib_api_ts
  src_lib_captura_ts --> src_lib_auth_ts
  src_lib_captura_ts --> src_lib_campo_ts
  src_lib_captura_ts --> src_lib_offline_queue_ts
  src_lib_horometro_ts --> src_lib_activos_ts
  src_lib_horometro_ts --> src_lib_formato_ts
  src_app_activos_nuevo_page_tsx --> src_components_formulario_activo_tsx
  src_app_activos_nuevo_page_tsx --> src_components_marco_tsx
  src_app_activos_nuevo_page_tsx --> src_components_pantalla_tsx
  src_app_activos_nuevo_page_tsx --> src_lib_activos_ts
  src_app_activos_page_tsx --> src_components_boton_tsx
  src_app_activos_page_tsx --> src_components_campo_tsx
  src_app_activos_page_tsx --> src_components_estado_tsx
  src_app_activos_page_tsx --> src_components_iconos_tsx
  src_app_activos_page_tsx --> src_components_pantalla_tsx
  src_app_activos_page_tsx --> src_lib_activos_ts
  src_app_activos_page_tsx --> src_lib_api_ts
  src_app_activos_page_tsx --> src_lib_auth_ts
  src_app_activos_page_tsx --> src_lib_formato_ts
  src_app_alertas_sistema_page_tsx --> src_components_boton_tsx
  src_app_alertas_sistema_page_tsx --> src_components_estado_tsx
  src_app_alertas_sistema_page_tsx --> src_components_iconos_tsx
  src_app_alertas_sistema_page_tsx --> src_components_pantalla_tsx
  src_app_alertas_sistema_page_tsx --> src_components_riesgo_tsx
  src_app_alertas_sistema_page_tsx --> src_components_segmento_tsx
  src_app_alertas_sistema_page_tsx --> src_lib_api_ts
  src_app_alertas_sistema_page_tsx --> src_lib_auth_ts
  src_app_alertas_sistema_page_tsx --> src_lib_formato_ts
  src_app_alertas_sistema_page_tsx --> src_lib_ordenes_ts
  src_app_alertas_sistema_page_tsx --> src_lib_prediccion_ts
  src_app_alertas_sistema_page_tsx --> src_lib_sondeo_ts
  src_components_riesgo_tsx --> src_components_estado_tsx
  src_components_riesgo_tsx --> src_components_iconos_tsx
  src_components_riesgo_tsx --> src_lib_auth_ts
  src_components_riesgo_tsx --> src_lib_formato_ts
  src_components_riesgo_tsx --> src_lib_prediccion_ts
  src_app_alertas_page_tsx --> src_components_boton_tsx
  src_app_alertas_page_tsx --> src_components_estado_tsx
  src_app_alertas_page_tsx --> src_components_lecturas_por_revisar_tsx
  src_app_alertas_page_tsx --> src_components_pantalla_tsx
  src_app_alertas_page_tsx --> src_lib_api_ts
  src_app_alertas_page_tsx --> src_lib_auth_ts
  src_app_alertas_page_tsx --> src_lib_campo_ts
  src_app_alertas_page_tsx --> src_lib_formato_ts
  src_components_lecturas_por_revisar_tsx --> src_components_boton_tsx
  src_components_lecturas_por_revisar_tsx --> src_components_estado_tsx
  src_components_lecturas_por_revisar_tsx --> src_components_marco_tsx
  src_components_lecturas_por_revisar_tsx --> src_lib_api_ts
  src_components_lecturas_por_revisar_tsx --> src_lib_campo_ts
  src_components_lecturas_por_revisar_tsx --> src_lib_formato_ts
  src_app_componentes__id__modelo_page_tsx --> src_components_estado_tsx
  src_app_componentes__id__modelo_page_tsx --> src_components_marco_tsx
  src_app_componentes__id__modelo_page_tsx --> src_components_pantalla_tsx
  src_app_componentes__id__modelo_page_tsx --> src_components_riesgo_tsx
  src_app_componentes__id__modelo_page_tsx --> src_lib_api_ts
  src_app_componentes__id__modelo_page_tsx --> src_lib_auth_ts
  src_app_componentes__id__modelo_page_tsx --> src_lib_formato_ts
  src_app_componentes__id__modelo_page_tsx --> src_lib_prediccion_ts
  src_app_componentes_page_tsx --> src_components_boton_tsx
  src_app_componentes_page_tsx --> src_components_campo_tsx
  src_app_componentes_page_tsx --> src_components_estado_tsx
  src_app_componentes_page_tsx --> src_components_marco_tsx
  src_app_componentes_page_tsx --> src_components_pantalla_tsx
  src_app_componentes_page_tsx --> src_lib_activos_ts
  src_app_componentes_page_tsx --> src_lib_api_ts
  src_app_configuracion_prediccion_page_tsx --> src_components_boton_tsx
  src_app_configuracion_prediccion_page_tsx --> src_components_campo_tsx
  src_app_configuracion_prediccion_page_tsx --> src_components_marco_tsx
  src_app_configuracion_prediccion_page_tsx --> src_components_pantalla_tsx
  src_app_configuracion_prediccion_page_tsx --> src_lib_api_ts
  src_app_configuracion_prediccion_page_tsx --> src_lib_auth_ts
  src_app_configuracion_prediccion_page_tsx --> src_lib_prediccion_ts
  src_app_equipo_page_tsx --> src_components_boton_tsx
  src_app_equipo_page_tsx --> src_components_campo_tsx
  src_app_equipo_page_tsx --> src_components_estado_tsx
  src_app_equipo_page_tsx --> src_components_formulario_alerta_tsx
  src_app_equipo_page_tsx --> src_components_formulario_falla_tsx
  src_app_equipo_page_tsx --> src_components_formulario_horometro_tsx
  src_app_equipo_page_tsx --> src_components_iconos_tsx
  src_app_equipo_page_tsx --> src_components_marco_tsx
  src_app_equipo_page_tsx --> src_components_pantalla_tsx
  src_app_equipo_page_tsx --> src_components_riesgo_tsx
  src_app_equipo_page_tsx --> src_lib_activos_ts
  src_app_equipo_page_tsx --> src_lib_api_ts
  src_app_equipo_page_tsx --> src_lib_auth_ts
  src_app_equipo_page_tsx --> src_lib_campo_ts
  src_app_equipo_page_tsx --> src_lib_formato_ts
  src_app_equipo_page_tsx --> src_lib_horometro_ts
  src_app_equipo_page_tsx --> src_lib_offline_queue_ts
  src_app_equipo_page_tsx --> src_lib_ordenes_ts
  src_app_equipo_page_tsx --> src_lib_prediccion_ts
  src_app_equipo_page_tsx --> src_lib_qr_ts
  src_components_formulario_alerta_tsx --> src_components_boton_tsx
  src_components_formulario_alerta_tsx --> src_components_formulario_horometro_tsx
  src_components_formulario_alerta_tsx --> src_components_iconos_tsx
  src_components_formulario_alerta_tsx --> src_lib_activos_ts
  src_components_formulario_alerta_tsx --> src_lib_api_ts
  src_components_formulario_alerta_tsx --> src_lib_auth_ts
  src_components_formulario_alerta_tsx --> src_lib_campo_ts
  src_components_formulario_alerta_tsx --> src_lib_captura_ts
  src_components_formulario_alerta_tsx --> src_lib_formato_ts
  src_app_escanear_page_tsx --> src_components_boton_tsx
  src_app_escanear_page_tsx --> src_components_campo_tsx
  src_app_escanear_page_tsx --> src_components_escaner_qr_tsx
  src_app_escanear_page_tsx --> src_components_marco_tsx
  src_app_escanear_page_tsx --> src_components_pantalla_tsx
  src_app_escanear_page_tsx --> src_lib_qr_ts
  src_components_escaner_qr_tsx --> src_components_boton_tsx
  src_components_escaner_qr_tsx --> src_components_iconos_tsx
  src_components_escaner_qr_tsx --> src_lib_qr_ts
  src_app_inventario__id__page_tsx --> src_components_boton_tsx
  src_app_inventario__id__page_tsx --> src_components_campo_tsx
  src_app_inventario__id__page_tsx --> src_components_estado_tsx
  src_app_inventario__id__page_tsx --> src_components_iconos_tsx
  src_app_inventario__id__page_tsx --> src_components_marco_tsx
  src_app_inventario__id__page_tsx --> src_components_pantalla_tsx
  src_app_inventario__id__page_tsx --> src_lib_api_ts
  src_app_inventario__id__page_tsx --> src_lib_auth_ts
  src_app_inventario__id__page_tsx --> src_lib_formato_ts
  src_app_inventario__id__page_tsx --> src_lib_inventario_ts
  src_lib_inventario_ts --> src_lib_activos_ts
  src_lib_inventario_ts --> src_lib_api_ts
  src_app_inventario_page_tsx --> src_components_boton_tsx
  src_app_inventario_page_tsx --> src_components_campo_tsx
  src_app_inventario_page_tsx --> src_components_estado_tsx
  src_app_inventario_page_tsx --> src_components_iconos_tsx
  src_app_inventario_page_tsx --> src_components_marco_tsx
  src_app_inventario_page_tsx --> src_components_pantalla_tsx
  src_app_inventario_page_tsx --> src_components_segmento_tsx
  src_app_inventario_page_tsx --> src_lib_api_ts
  src_app_inventario_page_tsx --> src_lib_auth_ts
  src_app_inventario_page_tsx --> src_lib_inventario_ts
  src_app_layout_tsx --> src_app_globals_css
  src_app_layout_tsx --> src_components_registro_sw_tsx
  src_app_login_page_tsx --> src_components_boton_tsx
  src_app_login_page_tsx --> src_components_campo_tsx
  src_app_login_page_tsx --> src_components_marco_tsx
  src_app_login_page_tsx --> src_lib_acceso_ts
  src_app_login_page_tsx --> src_lib_api_ts
  src_app_login_page_tsx --> src_lib_auth_ts
  src_app_login_page_tsx --> src_lib_qr_ts
  src_lib_acceso_ts --> src_lib_api_ts
  src_lib_acceso_ts --> src_lib_auth_ts
  src_lib_acceso_ts --> src_lib_operador_ts
  src_lib_operador_ts --> src_lib_api_ts
  src_app_not_found_tsx --> src_components_marco_tsx
  src_app_operador_clave_page_tsx --> src_components_formulario_clave_tsx
  src_app_operador_clave_page_tsx --> src_components_marco_tsx
  src_app_operador_clave_page_tsx --> src_lib_operador_ts
  src_components_formulario_clave_tsx --> src_components_boton_tsx
  src_components_formulario_clave_tsx --> src_components_campo_tsx
  src_components_formulario_clave_tsx --> src_lib_api_ts
  src_app_operador_page_tsx --> src_components_boton_tsx
  src_app_operador_page_tsx --> src_components_campo_tsx
  src_app_operador_page_tsx --> src_components_clave_temporal_tsx
  src_app_operador_page_tsx --> src_components_marco_tsx
  src_app_operador_page_tsx --> src_lib_api_ts
  src_app_operador_page_tsx --> src_lib_formato_ts
  src_app_operador_page_tsx --> src_lib_operador_ts
  src_components_clave_temporal_tsx --> src_components_boton_tsx
  src_components_clave_temporal_tsx --> src_components_campo_tsx
  src_app_ordenes__id__page_tsx --> src_components_acciones_orden_tsx
  src_app_ordenes__id__page_tsx --> src_components_estado_tsx
  src_app_ordenes__id__page_tsx --> src_components_historial_orden_tsx
  src_app_ordenes__id__page_tsx --> src_components_iconos_tsx
  src_app_ordenes__id__page_tsx --> src_components_marco_tsx
  src_app_ordenes__id__page_tsx --> src_components_pantalla_tsx
  src_app_ordenes__id__page_tsx --> src_components_repuestos_orden_tsx
  src_app_ordenes__id__page_tsx --> src_lib_api_ts
  src_app_ordenes__id__page_tsx --> src_lib_auth_ts
  src_app_ordenes__id__page_tsx --> src_lib_formato_ts
  src_app_ordenes__id__page_tsx --> src_lib_inventario_ts
  src_app_ordenes__id__page_tsx --> src_lib_ordenes_ts
  src_app_ordenes__id__page_tsx --> src_lib_sondeo_ts
  src_components_acciones_orden_tsx --> src_components_boton_tsx
  src_components_acciones_orden_tsx --> src_components_iconos_tsx
  src_components_acciones_orden_tsx --> src_lib_activos_ts
  src_components_acciones_orden_tsx --> src_lib_api_ts
  src_components_acciones_orden_tsx --> src_lib_auth_ts
  src_components_acciones_orden_tsx --> src_lib_inventario_ts
  src_components_acciones_orden_tsx --> src_lib_ordenes_ts
  src_components_historial_orden_tsx --> src_lib_auth_ts
  src_components_historial_orden_tsx --> src_lib_formato_ts
  src_components_historial_orden_tsx --> src_lib_ordenes_ts
  src_components_repuestos_orden_tsx --> src_components_boton_tsx
  src_components_repuestos_orden_tsx --> src_lib_api_ts
  src_components_repuestos_orden_tsx --> src_lib_auth_ts
  src_components_repuestos_orden_tsx --> src_lib_inventario_ts
  src_components_repuestos_orden_tsx --> src_lib_ordenes_ts
  src_app_ordenes_page_tsx --> src_components_boton_tsx
  src_app_ordenes_page_tsx --> src_components_estado_tsx
  src_app_ordenes_page_tsx --> src_components_pantalla_tsx
  src_app_ordenes_page_tsx --> src_lib_api_ts
  src_app_ordenes_page_tsx --> src_lib_auth_ts
  src_app_ordenes_page_tsx --> src_lib_formato_ts
  src_app_ordenes_page_tsx --> src_lib_ordenes_ts
  src_app_ordenes_page_tsx --> src_lib_sondeo_ts
  src_app_page_tsx --> src_components_marco_tsx
  src_app_page_tsx --> src_lib_auth_ts
  src_app_panel_clave_page_tsx --> src_components_formulario_clave_tsx
  src_app_panel_clave_page_tsx --> src_components_marco_tsx
  src_app_panel_clave_page_tsx --> src_components_pantalla_tsx
  src_app_panel_clave_page_tsx --> src_lib_auth_ts
  src_app_panel_page_tsx --> src_components_boton_tsx
  src_app_panel_page_tsx --> src_components_estado_tsx
  src_app_panel_page_tsx --> src_components_graficas_tsx
  src_app_panel_page_tsx --> src_components_iconos_tsx
  src_app_panel_page_tsx --> src_components_inicio_tsx
  src_app_panel_page_tsx --> src_components_marco_tsx
  src_app_panel_page_tsx --> src_components_pantalla_tsx
  src_app_panel_page_tsx --> src_components_riesgo_tsx
  src_app_panel_page_tsx --> src_components_segmento_tsx
  src_app_panel_page_tsx --> src_lib_api_ts
  src_app_panel_page_tsx --> src_lib_auth_ts
  src_app_panel_page_tsx --> src_lib_formato_ts
  src_app_panel_page_tsx --> src_lib_ordenes_ts
  src_app_panel_page_tsx --> src_lib_paneles_ts
  src_app_panel_page_tsx --> src_lib_prediccion_ts
  src_components_graficas_tsx --> src_lib_paneles_ts
  src_lib_paneles_ts --> src_lib_api_ts
  src_lib_paneles_ts --> src_lib_formato_ts
  src_lib_paneles_ts --> src_lib_inventario_ts
  src_app_panel_usuarios_page_tsx --> src_components_boton_tsx
  src_app_panel_usuarios_page_tsx --> src_components_campo_tsx
  src_app_panel_usuarios_page_tsx --> src_components_clave_temporal_tsx
  src_app_panel_usuarios_page_tsx --> src_components_estado_tsx
  src_app_panel_usuarios_page_tsx --> src_components_marco_tsx
  src_app_panel_usuarios_page_tsx --> src_components_pantalla_tsx
  src_app_panel_usuarios_page_tsx --> src_lib_api_ts
  src_app_panel_usuarios_page_tsx --> src_lib_auth_ts
  src_app_panel_usuarios_page_tsx --> src_lib_formato_ts
  src_app_panel_usuarios_page_tsx --> src_lib_usuarios_ts
  src_lib_usuarios_ts --> src_lib_api_ts
  src_lib_usuarios_ts --> src_lib_auth_ts
  src_app_riesgo_page_tsx --> src_components_boton_tsx
  src_app_riesgo_page_tsx --> src_components_pantalla_tsx
  src_app_riesgo_page_tsx --> src_components_riesgo_tsx
  src_app_riesgo_page_tsx --> src_lib_api_ts
  src_app_riesgo_page_tsx --> src_lib_auth_ts
  src_app_riesgo_page_tsx --> src_lib_formato_ts
  src_app_riesgo_page_tsx --> src_lib_prediccion_ts
  src_app_riesgo_page_tsx --> src_lib_sondeo_ts
```
