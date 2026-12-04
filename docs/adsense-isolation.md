# Aislamiento del editor y preparación de AdSense

## Especificación

El titular solicita separar las claves BYOK, preparar AdSense y publicar.
El editor se publicará en un origen de Sites independiente de GitHub Pages,
sin scripts publicitarios. La portada de GitHub Pages conservará la publicidad.
No transportar claves ni proyectos automáticamente entre orígenes.

## Plan y tareas

1. Registrar un alojamiento independiente y publicar el editor estático completo.
2. Mantener el repositorio como fuente; documentar el origen aislado y su despliegue.
3. Convertir la antigua URL del editor en una página de traslado con exportación
   de proyectos locales y borrado de la configuración BYOK antigua.
4. Eliminar la clave BYOK antigua también en la portada antes de cualquier script
   externo. Si el borrado falla, no cargar publicidad.
5. Crear un bloque de 320 × 50 en la cuenta vigente, añadir política de privacidad
   y preparar el consentimiento de Google con opción de rechazar.
6. Publicar el bloque en la portada sin invadir los controles del editor.
7. Verificar aislamiento de orígenes, limpieza de almacenamiento, ausencia de claves
   en los artefactos, funcionamiento del editor y despliegues. Guardar commits.

La aprobación de AdSense es externa y no se puede garantizar. Si Google exige
aceptación de nuevas condiciones o información personal, interviene el titular.

## Resultado

- Editor publicado con Sites en https://cineforge-studio.robertofalcon-social.chatgpt.site/.
  Versión 1, fuente cd0d7d0b34229d8fed0984f058bc55682269aff0. Reproducción y
  aspecto comprobados en el navegador; no contiene bloques AdSense.
- Política CSP del editor: scripts solo del propio origen; peticiones de IA
  limitadas a OpenAI, Gemini y Anthropic. BYOK deshabilitado en el origen antiguo.
- Página de traslado preparada: borra la configuración BYOK antigua y permite
  descargar cada proyecto sin eliminarlo ni transmitirlo al nuevo alojamiento.
- Portada con limpieza previa verificada: si no se puede confirmar el borrado
  de la configuración BYOK, no ejecuta código publicitario.
- Bloque vigente creado: CineForge - portada 320x50, ID 1992355356,
  editor ca-pub-4434840104092492. Política publicada en /privacy.html.
- Mensaje «CineForge - consentimiento» guardado como borrador: español e inglés,
  No consentir activado en todas las regiones, optimización automática desactivada,
  sin logotipo obligatorio, asociado a la portada y su política de privacidad.
- El titular confirma que el mensaje está «Publicado». Se habilita el cargador
  mediante data-adsense-ready="true" en la portada y la política de privacidad.
  La política no incluye un bloque de anuncios, solo controles de consentimiento.
  El código de Google se carga únicamente tras verificar el borrado de la clave
  antigua. No se ha podido comprobar visualmente el mensaje publicado porque
  el control del navegador sigue sin estar disponible en este chat.
- La aprobación del sitio también continúa pendiente de Google.
- 48 pruebas Node aprobadas y build/artefactos verificados sin credenciales.

Pendiente de comprobación visual: abrir la portada con
`?fc=alwaysshow&fctype=gdpr` y verificar consentimiento, rechazo y retirada.
No confundir la habilitación del código con la aprobación externa del sitio. Las nuevas
versiones del editor se publican mediante Sites siguiendo sites/isolated-studio/README.md.
