# Milestones
- M0: new repository, backend isolation, design tokens, local running prototype and tests.
- M1: dependency lockfile, typecheck, native iPhone build, physical foreground GPS and permission QA.
- M2: background GPS task, pause/restore, battery and locked-screen tests, reliable local notifications.
- M3: Supabase email authentication, age gate, session handling, profile and idempotent offline sync.
- M4: Raw Moment capture/retake/expiry, local media, publish after run, private storage, EXIF removal and audience rules.
- M5: mutual friends, feed, comments, one fire reaction, 24-hour expiry, private archive, report/block and account deletion.
- M6: ES/EN, share cards, streaks and challenges; privacy and Apple review readiness; private beta then App Store.
Recap, clubs and premium are later milestones. No paid services without owner approval.

## Secuencia de entrega actual

- Estabilidad y AUTO QA. Ejecutar regresiones portables y separar los resultados de la validación física. El feed firma fotos privadas por lotes de vigencia equivalente.
- Interacciones. Fuego y comentarios implementados con políticas heredadas de la visibilidad de cada publicación. Pendiente validar la interfaz y añadir avisos de interacciones.
- Moderación y experiencia de feed. Añadir reportes, bloqueo y pruebas de interfaz autenticadas antes de ampliar la beta. El feed ya tiene paginación por sección y actualización por gesto.
- Raw Studio. Probar visualmente las ocho orientaciones con iOS y añadir encuadre con desplazamiento y zoom conservando los diseños existentes.
