# Lanzamiento público — Fase 4

## Especificación

- Redactar README.md de portafolio en inglés con resumen en español.
- Enlazar directamente la demo pública y el repositorio de CineForge.
- Cabecera con captura real del estudio y espacio reservado para el futuro
  GIF `![CineForge Demo](./docs/demo.gif)`, sin mostrar una imagen inexistente.
- Explicar el parser local determinista, adaptadores BYOK, contratos JSON,
  motor Three.js, reproducción por tiempo absoluto y exportación de skills.
- Documentar Demo sin clave y Estudio BYOK con OpenAI, Gemini y Claude; clave
  en localStorage y generación directa desde el navegador, sin OAuth ni proxy.
- Incluir uso local, comandos verificables, publicación Pages y límites reales
  (geometría procedural, acciones soportadas, WebM sin audio, datos locales).
- Comprobar que el repositorio sea público. La API ya confirma visibility=public
  y private=false; no cambiar permisos innecesariamente ni tocar Game.
- Cambiar únicamente documentación y su captura. No modificar el funcionamiento
  del editor ni volver a desplegar llamadas reales de IA.

## Plan y tareas previas a cambios

1. [x] Revisar código actual, README antiguo y visibilidad del repositorio.
2. [x] Capturar la demo pública sin claves ni datos personales.
3. [x] Redactar README y revisar exactitud, rutas, enlaces e imagen de cabecera.
4. [x] Documentar resultado y guardar commits local/público del trabajo.
5. [x] Publicar y comprobar visibilidad anónima, README público y workflow final.

## Resultado

Fase 4 redactada, publicada y verificada.

- README en inglés con resumen en español: cabecera, demo real, modos Demo/BYOK,
  arquitectura y módulos enlazados, flujo con Codex, desarrollo local, build,
  despliegue, formatos de exportación, alcance real y redes del creador.
- Captura real de la web pública incluida en docs/demo.png (1536×1309), revisada
  visualmente, sin claves ni datos personales. Espacio del futuro GIF reservado
  mediante comentario Markdown; la cabecera no referencia imágenes inexistentes.
- Corregidas las instrucciones antiguas de OAuth y proxy: las claves son BYOK,
  se guardan en localStorage y las peticiones van directamente al proveedor.
- Trece rutas de documentación/imagen comprobadas. Sin candidatos a credenciales
  en el README. El comportamiento del editor y el artefacto Pages no se cambiaron.
- API de GitHub confirma visibility=public y private=false. Repositorio y demo
  accesibles mediante HTTP 200 sin autenticación. No fue necesario cambiar la
  visibilidad, porque ya era pública.
- README y PNG publicados coinciden con los archivos revisados (normalizando
  saltos de línea en el Markdown). README renderizado y captura cargada en GitHub,
  comprobados con un perfil temporal de Edge sin iniciar sesión.
- El workflow de publicación del README terminó con éxito:
  https://github.com/robertofalcongonzalez/cineforge-3d-studio/actions/runs/47319752194
- Evidencia: phase4-verification.json. Captura del README renderizado en
  working/phase4/readme-public.png, excluida del commit.

Repositorio: https://github.com/robertofalcongonzalez/cineforge-3d-studio

Demo: https://robertofalcongonzalez.github.io/cineforge-3d-studio/

Archivos del trabajo: README.md, docs/demo.png, SPEC.md,
PUBLIC-LAUNCH-PHASE-4.md y phase4-verification.json. Sin cambios en Game ajenos a
CineForge ni llamadas reales a proveedores de IA.
