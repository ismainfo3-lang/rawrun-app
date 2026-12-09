# RawRun — RAW / FRAME

RawRun registra carreras y convierte cada Raw Moment en un recuerdo de dos fotografías. La aplicación está en desarrollo para iPhone.

## Estado actual

El registro local funciona con GPS en primer y segundo plano, pausa, recuperación e historial. La aplicación incluye Raw Moment, doble cámara, notificaciones locales, autenticación, copias privadas, amistades, feed con fuego y comentarios, y Raw Studio con Stack y Magazine. El backend usa Supabase con acceso por cuenta, políticas RLS y almacenamiento privado de fotografías.

La hoja de ruta está en [docs/roadmap.md](docs/roadmap.md) y el estado de cada entrega en [docs/progress.md](docs/progress.md).

## Desarrollo

Usa Node 22 LTS, Xcode y CocoaPods. Configura `.env.local` con las dos variables de cliente de `.env.example`.

```sh
npm ci
npm run qa
npm run ios
```

Para compilar en un iPhone, activa el modo desarrollador y conserva el equipo de firma y el identificador de instalación. Para cambios de JavaScript, inicia Metro con `npm start` y abre la instalación de desarrollo existente.

En una compilación de desarrollo, mantén pulsado **RAWRUN / DEV BUILD** en Perfil para abrir Developer Lab. AUTO QA ejecuta las mismas pruebas portables que el repositorio. [Documentación de QA](docs/qa-autonomous.md)
