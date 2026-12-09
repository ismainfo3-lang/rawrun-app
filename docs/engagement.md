# Fuego y comentarios

Los Raw Moments activos admiten un fuego por cuenta y comentarios de hasta 500 caracteres. Se puede retirar el fuego y editar o eliminar los comentarios propios mientras la publicación siga visible y activa en la app. Cada envío de comentario conserva su identificador de reintento mientras el borrador esté abierto. Los contadores se calculan en PostgreSQL. El hilo carga páginas de 20 comentarios ordenadas por fecha e identificador.

La migración `raw_moment_engagement` añade dos tablas con RLS y un contador por lotes que usa el rol del usuario. La visibilidad de cada interacción depende de la publicación. Tras las 24 horas, la cuenta autora de la publicación puede consultar sus interacciones desde Recuerdos. Eliminar una publicación o salir del directorio elimina las interacciones asociadas por referencia. La API permite leer los identificadores públicos de quienes reaccionan si la publicación es visible para quien consulta. La app muestra el contador y el estado del fuego propio.

## Pruebas

`npm run qa` prueba la normalización de comentarios. GitHub Actions aplica la migración en PostgreSQL aislado y comprueba visibilidad, creación, edición, borrado, duplicados y caducidad con roles de propietario, amigo, usuario ajeno y anónimo. El ensayo usa el esquema mínimo de visibilidad de RawRun y no crea cuentas ni actividad en Supabase.

La validación de interfaz y los recorridos con sesiones reales en un entorno de prueba siguen pendientes. Antes de abrir la beta se necesitan denuncia, bloqueo, moderación y límites de abuso. No hay avisos de interacciones todavía.

En Developer Lab, **Probar fuego y comentarios** usa la misma interfaz con una publicación aislada en memoria. Al cerrarla se descartan sus datos. En el feed autenticado se puede arrastrar para actualizar y cargar páginas separadas en Amigos, Explorar y Recuerdos.
