# Progreso de RawRun

## Estabilidad y AUTO QA

- La base es el commit `f21e4c5`, cuya ejecución de GitHub Actions pasó.
- Developer Lab muestra duración, fallos y áreas omitidas. Las pruebas nuevas cubren captura opcional tras una carrera corta, el efecto de la pausa en carreras largas y la caducidad de enlaces de fotos privadas.
- El feed agrupa solicitudes de firma por vigencia. Si falla un lote o una ruta, el resto del feed permanece disponible.
- El perfil gratuito de la instalación física se renovó el 9 de diciembre de 2026. La última prueba física confirmada del binario fue el arranque en el iPhone y la carga desde Metro. Falta validar en iPhone el render de fotos publicadas y los cambios de diseño.
- Pendientes de beta: pruebas aisladas de Auth, Storage y RLS con varios roles; automatización de interfaz y revisión del flujo de cámara y permisos; contenido denunciable, bloqueo y herramientas de moderación.

## Retomar

1. Actualizar `main` conservando cambios locales y ejecutar `npm run qa` con Node 22.
2. Continuar con fuego y comentarios y reproducir permisos desde roles de propietario, amigo, usuario ajeno y anónimo en un entorno de prueba aislado.
3. Registrar cobertura y bloqueos en este documento y agrupar la validación física antes de la beta.
