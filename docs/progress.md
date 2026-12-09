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

## Segunda pasada de QA y feed

- La migración de interacciones se aplicó con autorización al backend oficial. Sus dos tablas tienen RLS, el contador negó una solicitud anónima (HTTP 401) y se comprobó que el bucket de fotos continúa privado.
- Developer Lab permite probar fuego y comentarios con datos en memoria. El feed carga páginas independientes y admite arrastrar para actualizar.
- ImageIO interpretó las ocho orientaciones del JPEG sanitizado y no detectó GPS en la salida. Se añadió un runner para reproducirlo en macOS y un editor de prueba sin cámara en Developer Lab.
- Pasaron los dos recorridos de RawRunSimulatorQA en iPhone 17 simulado, con build Release y el backend desactivado. Se comprobó la navegación, el acceso invitado y la ausencia de Developer Lab, y se revisó la captura de Perfil. La prueba física del editor, la publicación de fotos y el acceso entre cuentas siguen pendientes.

## Preparación comercial

- El estado de la firma, las barreras de moderación y los requisitos de Apple quedan registrados en [app-store-readiness.md](app-store-readiness.md).

## Experiencia deportiva

- El detalle del diario dibuja los puntos GPS que el dispositivo ya guardó. El trazado se mantiene local, respeta las pausas y omite los tramos sin datos continuos. Developer Lab lo puede mostrar con el recorrido ficticio.
- Los parciales por kilómetro siguen pendientes. Los puntos históricos no incluyen el reloj activo de cada punto, así que los tiempos de cada parcial requieren un cambio de captura y cobertura de migración.

## Retomar

1. Actualizar `main` conservando cambios locales y ejecutar `npm run qa` con Node 22.
2. Continuar con moderación, bloqueo y denuncia. Ampliar la validación de interfaz a los recorridos autenticados con un backend de pruebas e incorporar zoom y desplazamiento a Raw Studio.
3. Registrar cobertura y bloqueos en este documento y agrupar la validación física antes de la beta.
