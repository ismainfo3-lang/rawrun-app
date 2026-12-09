# Preparación de la beta y App Store

Revisión de la configuración local y de los requisitos de Apple a 9 de diciembre de 2026.

- **Compilación.** El proyecto generado apunta a iOS 15.1 para iPhone. El Mac tiene Xcode 26.3 e iOS SDK 26.2, por encima de los mínimos indicados por Apple para App Store Connect. Falta generar y validar un archivo de distribución. [Requisitos de Apple](https://developer.apple.com/support/upcoming-requirements/)
- **Moderación.** Las fotos y los comentarios requieren filtros, denuncias con seguimiento, bloqueo y un contacto de soporte publicado. RawRun aún necesita implementar estos flujos y probarlos entre cuentas. [App Review, apartado 1.2](https://developer.apple.com/app-store/review/guidelines/#user-generated-content)
- **Cuenta y datos.** Falta permitir iniciar la eliminación de la cuenta desde la app y verificar el tratamiento de perfil, interacciones, copias de métricas y fotografías asociadas. Falta preparar la política de privacidad y contrastar las declaraciones de App Store Connect con la implementación y los SDK incluidos en el archivo final. [Eliminación de cuenta](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion) · [Privacidad en App Store](https://developer.apple.com/app-store/app-privacy-details/) · [SDK de terceros](https://developer.apple.com/support/third-party-SDK-requirements/)
- **Acceso a la beta.** Antes de invitar a participantes hacen falta una prueba de confirmación de correo con el sistema de envío previsto, recorridos con roles y cuentas de prueba aislados, y validación física conjunta de GPS, cámara, permisos y publicación. El límite de edad de la beta y la clasificación que se presenta a Apple se verifican por separado.

La instalación actual usa firma de desarrollo personal. La publicación y la contratación de servicios quedan sujetas a autorización del propietario.

## Revisión del backend

El asesor de seguridad de Supabase informó que la detección de contraseñas filtradas está desactivada. La confirmación de correo sigue siendo parte del flujo y esta revisión no cambió la configuración de autenticación. [Seguridad de contraseñas en Supabase](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)
