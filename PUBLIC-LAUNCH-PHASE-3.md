# Lanzamiento público — Fase 3

## Especificación

- Autorizado: build estático, workflow en main y publicación en un repositorio
  público nuevo de CineForge. No redactar aún el README de portafolio (Fase 4).
- Cuenta autenticada: robertofalcongonzalez. Nombre comprobado disponible:
  cineforge-3d-studio. No publicar el repositorio Game ni su historial completo.
- Preparar una copia independiente del código versionado de CineForge; excluir
  node_modules, dist, working, .runtime, .env*, cachés y recursos ajenos.
- esbuild utiliza rutas relativas. La raíz publicada tendrá index.html,
  studio.js, studio.css, .nojekyll y los cinco archivos descargables de la skill.
- Conservar npm start y el HTML de desarrollo actuales. El resultado publicable
  se genera en dist/pages; el workflow sube exclusivamente esa carpeta.
- Incluir explícitamente los archivos ocultos de la skill en el artefacto Pages,
  comprobando antes que la carpeta solo contenga los archivos permitidos.
- Workflow .github/workflows/deploy.yml: push a main y ejecución manual; Node 22,
  npm ci, pruebas, build, comprobación de artefacto y despliegue oficial de Pages.
- Comprobar acceso desde /cineforge-3d-studio/, navegación, reproducción, cámaras,
  JSON y ZIP de skill; ninguna petición al antiguo backend ni rutas localhost.
- Cuando exista el repositorio, incorporar su URL real al banner, verificar y
  publicar. Comprobar el workflow hasta su resultado y la web pública real.
- No introducir claves API en código, Git, logs ni artefactos. BYOK sigue local
  al navegador; no se realizarán llamadas reales de generación durante pruebas.

## Plan y tareas previas al código

1. [x] Comprobar cuenta, nombre disponible y acciones oficiales actuales de GitHub.
2. [x] Generar paquete estático cerrado y validador de contenido/rutas/secretos.
3. [x] Crear workflow Pages y comprobar build/pruebas/subruta local.
4. [x] Revisar copia publicable; crear repositorio nuevo y habilitar Pages.
5. [x] Añadir URL real al banner, publicar código y verificar Actions y web real.
6. [x] Documentar evidencia, revisar cambios y commits, detenerse antes de Fase 4.

## Fuentes

- https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- https://github.com/actions/starter-workflows/blob/main/pages/static.yml
- https://github.com/actions/upload-pages-artifact/blob/v5.0.0/action.yml
- Versiones comprobadas mediante la API oficial: checkout v7.0.1, setup-node
  v7.2.0, configure-pages v6.0.0, upload-pages-artifact v5.0.0, deploy-pages v5.0.1.

## Resultado

Fase 3 implementada, publicada y verificada.

- Repositorio: https://github.com/robertofalcongonzalez/cineforge-3d-studio
- Web: https://robertofalcongonzalez.github.io/cineforge-3d-studio/
- Ejecución verificada: https://github.com/robertofalcongonzalez/cineforge-3d-studio/actions/runs/47317554188
- 45 pruebas Node aprobadas localmente y en Linux de GitHub. npm ci, build y
  verificación del artefacto correctos. Nueve archivos públicos, sin referencias
  localhost/127.0.0.1, antiguo backend, rutas del ordenador ni posibles claves.
- El primer intento compiló y subió correctamente el artefacto, pero el paso de
  despliegue no lo encontró dentro del mismo trabajo. Se separaron build y deploy
  mediante needs: build. El despliegue corregido finalizó correctamente.
- Edge/Playwright local bajo /cineforge-3d-studio/ y contra la URL pública real,
  en 1536×1080 y 390×844: demo, reproducción, ambas cámaras, edición de bloques,
  copia JSON, importación/exportación de proyecto y ZIP de skill verificados.
- Los nueve recursos públicos devuelven HTTP 200, incluidos los archivos ocultos
  de la skill. Cero errores JavaScript/consola, respuestas fallidas, solicitudes
  externas a la web o desbordamiento horizontal en las comprobaciones.
- Banner con cuatro URL reales; GitHub añadido tras crear el repositorio.
- Copia pública revisada: 70 archivos de texto/código iniciales (sin claves,
  cachés, sesiones, builds ni archivos de Game); historial independiente. La
  evidencia de esta fase se añade después de verificar el despliegue real.
- Capturas locales y públicas inspeccionadas en working/phase3/. No se usaron
  claves reales ni cuota de ningún proveedor de IA.

Archivos de implementación: build.mjs, package.json,
.github/workflows/deploy.yml, scripts/verify-pages.mjs y el enlace en index.html.
Pruebas de publicación: tests/pages.test.js. Evidencia: phase3-verification.json.

## Continuidad de publicación

El código de trabajo sigue en marketing/cineforge-3d-studio dentro de Game.
El clon independiente con origin público y rama main está en
working/github/cineforge-3d-studio (ignorado por Game). Las futuras modificaciones
se deben revisar y copiar únicamente desde CineForge a ese clon antes de hacer
commit/push allí. No cambiar el remoto ni publicar el repositorio padre Game.
El workflow se ejecuta en cada push a main, incluyendo cambios de documentación.

Comandos reproducibles:

```text
npm test
npm run build
npm run verify:pages
```

README de portafolio y su GIF de cabecera siguen pendientes de la Fase 4.
No se ha redactado esa fase sin confirmación.
