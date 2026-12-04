# Editor aislado de CineForge

URL pública: https://cineforge-studio.robertofalcon-social.chatgpt.site/

La fuente del editor sigue en la raíz del repositorio CineForge. `npm run build`
genera dos destinos: `dist/editor/` contiene el editor completo sin publicidad;
`dist/pages/` contiene la página de traslado para la dirección antigua.

Este manifest conserva la identidad del Site. Para actualizarlo, usar el flujo
oficial del plugin Sites con ese mismo project_id y su repositorio de fuentes;
copiar el contenido completo de `dist/editor/` (incluida `.codex/`) al `dist/`
de su checkout independiente, mantener `.openai/hosting.json`, empaquetar con
`site-workflow.mjs` y publicar la versión guardada. No crear un Site nuevo.

El checkout y el archivo de despliegue de esta sesión están en `working/sites/`,
excluidos del repositorio público. No guardar credenciales de publicación en
archivos ni en GitHub Actions. El workflow de GitHub Pages actualiza solamente
la página de traslado; las nuevas versiones del editor se publican con Sites.

No incorporar AdSense ni otro script externo al editor. La publicidad vive en
la portada de GitHub Pages. Cada origen tiene almacenamiento independiente;
los usuarios exportan/importan sus proyectos y vuelven a introducir sus claves.
