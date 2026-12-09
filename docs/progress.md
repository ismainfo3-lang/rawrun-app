# Progreso de RawRun

## Estabilidad y AUTO QA

- La base es el commit `f21e4c5`, cuya ejecución de GitHub Actions pasó.
- Developer Lab muestra duración, fallos y áreas omitidas. Las pruebas nuevas cubren captura opcional tras una carrera corta, el efecto de la pausa en carreras largas y la caducidad de enlaces de fotos privadas.
- El feed agrupa solicitudes de firma por vigencia. Si falla un lote o una ruta, el resto del feed permanece disponible.
- El perfil gratuito de la instalación física se renovó el 9 de diciembre de 2026. La última prueba física confirmada del binario fue el arranque en el iPhone y la carga desde Metro. Falta validar en iPhone el render de fotos publicadas y los cambios de diseño.
- Pendientes de beta: pruebas aisladas de Auth, Storage y RLS con varios roles; automatización de interfaz y revisión del flujo de cámara y permisos; contenido denunciable, bloqueo y herramientas de moderación.

## Interacciones sociales

- Fuego único por cuenta y publicación activa, contadores reales y comentarios con edición, borrado y paginación.
- Las pruebas PostgreSQL aplican la migración desde el repositorio sobre datos efímeros y comprueban los permisos desde cinco perspectivas, incluidos anónimo y usuario autenticado fuera del directorio.
- Ver los límites de cobertura y privacidad en [engagement.md](engagement.md). La validación de interfaz y el uso de sesiones de Supabase de prueba siguen pendientes.

## Retomar

1. Actualizar `main` conservando cambios locales y ejecutar `npm run qa` con Node 22.
2. Continuar con moderación, bloqueo y denuncia. Añadir actualización por gesto, paginación del feed y validación de interfaz en simulador.
3. Registrar cobertura y bloqueos en este documento y agrupar la validación física antes de la beta.
