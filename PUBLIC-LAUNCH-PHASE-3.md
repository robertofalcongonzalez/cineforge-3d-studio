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
2. [ ] Generar paquete estático cerrado y validador de contenido/rutas/secretos.
3. [ ] Crear workflow Pages y comprobar build/pruebas/subruta local.
4. [ ] Revisar copia publicable; crear repositorio nuevo y habilitar Pages.
5. [ ] Añadir URL real al banner, publicar código y verificar Actions y web real.
6. [ ] Documentar evidencia, revisar cambios y commits, detenerse antes de Fase 4.

## Fuentes

- https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages
- https://github.com/actions/starter-workflows/blob/main/pages/static.yml
- https://github.com/actions/upload-pages-artifact/blob/v5.0.0/action.yml
- Versiones comprobadas mediante la API oficial: checkout v7.0.1, setup-node
  v7.2.0, configure-pages v6.0.0, upload-pages-artifact v5.0.0, deploy-pages v5.0.1.

## Resultado

Pendiente de implementación y verificación.
