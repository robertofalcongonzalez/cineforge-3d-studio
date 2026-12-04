# Lanzamiento público — Fase 2

## Especificación

- Alcance: revisión de assets de la demo, banner discreto y .gitignore.
- Conservar Lucas & Pedro · Primer rodaje / El mensaje sin añadir ningún robot.
  La demo actual usa geometría y dibujos procedurales; no hay un modelo R2-D2
  que eliminar ni se modificarán proyectos personales guardados en el navegador.
- Añadir una tarjeta de autor al final del estudio, fuera del visor 3D y del
  timeline, con fondo oscuro, textura tenue, Georgia y borde dorado discreto.
- Usar exactamente los enlaces confirmados:
  - Facebook: https://www.facebook.com/profile.php?id=61596817665699
  - YouTube: https://www.youtube.com/channel/UCEv6q5qtiFsw7xiVrvfkUMQ
  - TikTok: https://www.tiktok.com/@ptecnol
- Enlaces normales, sin embeds, scripts de redes, rastreadores ni cargas remotas
  al abrir la demo. Abrir en otra pestaña con noopener/noreferrer.
- GitHub se añadirá cuando exista el repositorio nuevo acordado; no inventar URL
  ni crear/publicar repositorios en esta fase.
- Excluir explícitamente .env* y conservar exclusiones de dist/, node_modules/,
  working/, .runtime/ y cachés de Python.
- No comenzar la configuración de Pages ni el README de portafolio.

## Plan y tareas previas al código

1. [x] Revisar recursos y referencias del proyecto sin leer assets pesados.
2. [x] Añadir el banner de tres redes fuera del área de trabajo.
3. [x] Añadir .env* a .gitignore y verificar nombres de archivos simulados.
4. [x] Compilar y comprobar en navegador escritorio/móvil: enlaces exactos,
       ausencia de peticiones externas, geometría del canvas/timeline y consola.
5. [x] Revisar cambios y secretos, documentar resultado y hacer commit sin push.

## Resultado

Fase 2 implementada y verificada.

- Demo revisada: Lucas y Pedro, móvil con pantalla de gato astronauta y pala;
  sin robot, sin assets externos ni sustituciones necesarias. No se leyeron
  modelos pesados ni node_modules.
- Banner con las tres URL confirmadas, enlaces accesibles en otra pestaña con
  noopener/noreferrer. Sin scripts de redes ni peticiones externas al cargar.
- Build correcto. Edge/Playwright en 1536×1080, 1280×800 y 390×844: enlaces exactos,
  sin solapamientos ni desbordamiento horizontal. Al ocultar/mostrar la tarjeta,
  las coordenadas y dimensiones del canvas y timeline permanecen iguales.
- Reproducción, cámaras y apertura del editor de bloques comprobadas. Cero errores
  de JavaScript o consola. Capturas de escritorio y móvil inspeccionadas.
- .gitignore comprobado con nombres simulados (sin crear archivos de secretos):
  .env, .env.local, .env.production, .env.production.local, src/.env.test,
  dist/studio.js, node_modules/three/package.json, working/phase2/report.json y
  .runtime/chatgpt-session.enc. Todos ignorados; ninguno rastreado por Git.
- Búsqueda de secretos en 67 archivos de texto/configuración, incluidos bundles:
  ninguna coincidencia candidata. No se usaron credenciales reales.

Archivos de implementación: index.html, src/style.css y .gitignore. Evidencia:
phase2-verification.json. Capturas locales en working/phase2/, excluidas del commit.

El enlace a GitHub se incorporará al crear el repositorio nuevo. Fase 3 pendiente
de confirmación explícita; no se ha publicado ni hecho push.
