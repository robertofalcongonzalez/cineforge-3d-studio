# Iluminación y franjas del suelo

## Especificación y plan

La captura del usuario muestra bandas claras/oscuras sobre el suelo del estudio. Revisar el pase de sombras y las superficies del suelo, conservar la textura pintada, la legibilidad de los personajes 2D y los colores/intensidades de escenas existentes. Context Engine disponible vinculado a demo, no a este estudio de marketing. Skill aplicada: threejs-lighting; adaptar a r128 sin actualizar dependencias.

- [x] Reproducir el artefacto en navegador aislado y distinguir autosombra de superficies superpuestas.
- [x] Aplicar una corrección mínima a la iluminación/sombras, conservando las sombras de personajes y objetos.
- [x] Verificar visualmente estudio y escenario personalizado, cámara en movimiento y modo nocturno; compilar y ejecutar las regresiones pertinentes sin inferencia.
- [x] Documentar resultado, cargar la versión corregida y guardar commit local sin push.

## Diagnóstico y resultado

Se reprodujo el patrón de la captura añadiendo un setDesign con replaceDefault=false al estudio base: makeEnvironment y addSetDesign creaban cilindros de suelo con radio 5.1, altura .08, centro Y=-.02 y superficie superior coincidente. Las franjas son interferencia del búfer de profundidad (z-fighting). Desactivar la proyección de sombras del suelo no soluciona esa superposición.

makeEnvironment expone su suelo a addSetDesign. Los escenarios aditivos reutilizan esa geometría y actualizan su textura pintada con floorColor, liberando la textura anterior. Los escenarios de reemplazo conservan su suelo propio. Se mantienen las intensidades, exposición, colores de luces y sombras de personajes/objetos; no se modifica el proyecto guardado ni se vuelve a generar con IA.

Compilación correcta y 38 pruebas Node aprobadas. tests/verify_lighting_ui.py pasó en Edge aislado, con todas las rutas IA interceptadas: cinco variantes (estudio aditivo/reemplazo, noche, pradera y desierto), tres tiempos de cámara cada una, un solo suelo visible y receptor de sombras, luces configuradas conservadas y sin errores JavaScript. Capturas antes/después revisadas en working/. La escena original de la captura no se importó; la reproducción utiliza el mismo suelo base y ruta de composición. No se probó la eliminación de superficies coplanares arbitrarias introducidas como piezas personalizadas.

La corrección de renderer se sirve al recargar el estudio; no requiere reiniciar el servidor, tocar la sesión ChatGPT ni abrir la TestRoom de Godot.
