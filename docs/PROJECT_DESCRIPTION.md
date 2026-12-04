# CineForge 3D Studio — descripción verificada

Revisión: 4 de diciembre de 2026. Estado de la nueva landing: **implementada y verificada localmente, sin desplegar**.

Fuente: código local y documentación del repositorio. Esta revisión no verifica el estado desplegado, cuentas de proveedores, consentimiento en vivo ni aprobación de Google. Brief: [IMPLEMENTACION.md](./IMPLEMENTACION.md). Documentación de uso: [README](../README.md).

## Propósito y público

CineForge es un estudio de previsualización y dirección de escenas en el navegador. Permite organizar personajes, objetos y escenas, editar acciones y cámara, revisar la animación y exportar el proyecto o una captura de la escena. Está orientado a creadores, educadores y personas que experimentan con IA y animación. El resultado requiere revisión: no es un generador automático de vídeos finales con narración.

La demo incluye Lucas, Pedro y la escena de siete segundos «El mensaje». Puede reproducirse, editarse y exportarse sin clave API. Evidencia: [src/model.js](../src/model.js), [src/app.js](../src/app.js).

## Stack y comandos

Versiones declaradas en [package.json](../package.json): CineForge 3D Studio 1.0.0; JavaScript ES modules; Three.js 0.128.0; esbuild 0.25.12; Tailwind CSS 3.4.17. El README requiere Node.js 22 y npm.

Desde la raíz de este proyecto:

```powershell
npm ci
npm run build
npm start
npm test
npm run verify:pages
```

La vista local del editor usa `http://127.0.0.1:5192`. `PORT` es la variable de entorno del servidor local. No se necesita una clave IA en variables de entorno para construir el sitio. Evidencia: [build.mjs](../build.mjs), [server.mjs](../server.mjs).

## Sitios y arquitectura

| Destino | URL o ruta | Fuente |
|---|---|---|
| Portada pública | https://robertofalcongonzalez.github.io/ | [sites/adsense-root](../sites/adsense-root/README.md) |
| Editor aislado | https://cineforge-studio.robertofalcon-social.chatgpt.site/ | [sites/isolated-studio](../sites/isolated-studio/README.md) |
| Dirección antigua | `/cineforge-3d-studio/` en GitHub Pages | [sites/studio-moved.html](../sites/studio-moved.html) |
| Código fuente | https://github.com/robertofalcongonzalez/cineforge-3d-studio | README |

El build conserva bundles locales en `dist/`, crea el editor completo en `dist/editor/` y prepara la página de traslado en `dist/pages/`. No empaqueta la portada `sites/adsense-root/`. El servidor local es estático: acepta GET/HEAD y rutas expresamente permitidas; no es un backend de IA y no sirve la portada publicitaria por defecto.

| Módulo | Responsabilidad |
|---|---|
| [src/app.js](../src/app.js) | Interfaz, proyectos, bibliotecas, instancias y persistencia |
| [src/model.js](../src/model.js) | Modelo y proyecto de ejemplo |
| [src/compiler.js](../src/compiler.js) | Interpretación local del vocabulario compatible |
| [src/contract.js](../src/contract.js) | Contratos de proyectos y ScriptIR |
| [src/ai-client.js](../src/ai-client.js), [src/ai-providers.js](../src/ai-providers.js) | Configuración BYOK y llamadas directas |
| [src/ai-contract.js](../src/ai-contract.js), [src/response-schema.js](../src/response-schema.js), [src/visual-program.js](../src/visual-program.js) | Contratos IA y programas visuales declarativos |
| [src/engine.js](../src/engine.js), [src/acting.js](../src/acting.js), [src/camera.js](../src/camera.js) | Reproducción y dirección |
| [src/assets.js](../src/assets.js), [src/actor-illustrated.js](../src/actor-illustrated.js), [src/program-renderer.js](../src/program-renderer.js) | Construcción y presentación de recursos |
| [src/exports.js](../src/exports.js) | JSON, ZIP, PNG y WebM |
| [src/deployment.js](../src/deployment.js) | URLs y separación del origen antiguo |

Flujo: crear o abrir proyecto → crear o seleccionar recursos → añadir instancias a una escena → interpretar texto compatible, generar con IA o importar ScriptIR → validar → revisar animación/cámara/timeline → exportar. El [paquete de dirección Codex](../.codex/skills/cineforge-director/SKILL.md) permite trabajar con los contratos fuera del editor e importar después el resultado.

## Datos y persistencia

El proyecto v1 contiene identificador, nombre, `characters`, `objects` y `scenes`. Personajes y objetos son recursos reutilizables identificados mediante `assetId`. Las escenas contienen entorno, duración, instancias con posición/rotación, prompt y `compiledScript`; pueden incorporar `setDesign`. No se localizó una biblioteca independiente de archivos de referencia visual subidos por el usuario.

Los proyectos se guardan en `localStorage`, clave `cineforge.projects.v1`. La configuración de proveedor, clave API, modelo y límite de tokens se guarda por separado en `cineforge.byok.v1`. El almacenamiento depende del navegador y del origen; no hay sincronización entre dispositivos. **La clave API no está cifrada.** Exportar JSON permite conservar una copia portable; borrar el almacenamiento elimina los datos locales.

Límites del contrato: hasta 64 personajes, 64 objetos y 64 escenas; hasta 64 instancias por escena; duración de 1 a 300 segundos; hasta 200 eventos de actuación. La validación actual impide duplicar un mismo recurso como dos instancias en una escena. Evidencia: [src/contract.js](../src/contract.js), [src/app.js](../src/app.js), [src/ai-client.js](../src/ai-client.js).

## IA y costes

El modo BYOK admite OpenAI Responses, Gemini `generateContent` y Claude Messages. Claude requiere una cuenta que permita peticiones directas desde navegador. El usuario introduce el ID exacto de un modelo compatible con JSON estructurado disponible en su cuenta: el producto no fija una versión de modelo. La configuración admite 1024–24000 tokens de salida y un timeout de 180 segundos.

La petición incluye tarea, descripción, nombre/estilo cuando corresponde y contexto de recursos e instancias. Los tipos admitidos son prueba de conexión, personaje, objeto y escena. La generación de escena puede devolver recursos, instancias, diseño visual y guion para la escena seleccionada, que se validan antes de aplicarse. No se localizó un orquestador multipaso que cree un Short completo con varias escenas, montaje y audio.

Los programas visuales son datos JSON: `box`, `sphere`, `cylinder`, `cone`, `torus` y `plane`, con propiedades limitadas. No se ejecuta JavaScript generado. Los recursos generados no son mallas arbitrarias ni modelos importados ilimitados.

Las llamadas van directamente desde el navegador al proveedor. Guardar configuración no prueba la conexión; probar o generar consume la cuota API del usuario. Tarifas, acceso al modelo, permisos y límites dependen del proveedor. La reutilización está implementada, pero no hay medición que permita afirmar porcentajes de ahorro. Evidencia: [src/ai-client.js](../src/ai-client.js), [src/ai-providers.js](../src/ai-providers.js), [src/ai-contract.js](../src/ai-contract.js), [src/visual-program.js](../src/visual-program.js).

## Renderizado, animación y salida

El motor usa Three.js, personajes ilustrados o volumétricos y escenarios procedurales. «2D» describe la apariencia ilustrada dentro del estudio; no se localizó un editor vectorial 2D independiente.

El guion admite nueve acciones: `hold_object`, `swipe_device`, `look_at`, `raise_eyebrow`, `point_at`, `explain`, `shrug`, `walk` y `dig`. La cámara admite `dolly_in`, `dolly_out`, `pan_follow` y `static_breath`, con cuatro tipos de plano. Los entornos base son `studio`, `meadow`, `night` y `desert`. La evaluación por tiempo absoluto permite recorrer el timeline sin acumular transformaciones.

Exportaciones implementadas:

- Proyecto JSON.
- ZIP de la skill Codex con contratos, ejemplo y contexto del proyecto/escena.
- Fotograma PNG.
- Vídeo WebM de la escena activa, en tiempo real y sin audio: 1280×720 o 720×1280, 30 fps nominales. Requiere compatibilidad con `MediaRecorder`/`captureStream` y mantener la pestaña activa.

Los diálogos activos se dibujan en PNG/WebM. No se localizó una opción para desactivar esa incrustación o exportarlos como subtítulos separados. No se localizó exportación MP4, mezcla de audio, TTS o montaje de todas las escenas. Evidencia: [src/exports.js](../src/exports.js), [src/engine.js](../src/engine.js), [src/contract.js](../src/contract.js), [src/app.js](../src/app.js).

## Privacidad y publicidad

El editor no incorpora código publicitario y usa otro origen. La portada elimina primero la configuración BYOK antigua y bloquea Google si no puede comprobar su eliminación. Los proyectos antiguos se conservan para descargarlos desde la página de traslado. La configuración BYOK no forma parte de las exportaciones JSON/ZIP. `AIClient` impide configurar o recuperar claves en el origen publicitario. No se localizó autenticación propia ni backend de cuentas: «API Key» configura un proveedor.

Al iniciar esta revisión las fuentes tenían `data-adsense-ready="true"` en portada y privacidad, con identificadores existentes de publisher y slot. La nueva implementación local **deja publicidad OFF por defecto y cargador limitado a la homepage**. El cambio está verificado localmente y no implica modificación del sitio público. No se deben activar servicios ni cambiar configuración externa como parte de esta entrega.

La documentación anterior afirma un mensaje de consentimiento publicado, pero reconoce que su renderizado en vivo no se verificó. No debe confundirse esa afirmación con prueba de aprobación de Google. No se verificaron aprobación AdSense, tarifas ni cumplimiento jurídico, y no se afirma cumplimiento LGPD global.

Evidencia: [docs/adsense-isolation.md](./adsense-isolation.md), [sites/adsense-root/README.md](../sites/adsense-root/README.md), [storage-cleanup.js](../sites/adsense-root/storage-cleanup.js), [adsense.js](../sites/adsense-root/adsense.js), [src/deployment.js](../src/deployment.js), [tests/isolation.test.js](../tests/isolation.test.js).

## Estado, discrepancias y deuda

| Capacidad o requisito | Estado verificado |
|---|---|
| Demo, recursos reutilizables, timeline y cámaras | Implementados con vocabulario y contratos limitados |
| Generación IA de personaje, objeto o escena | Implementada; depende de proveedor/modelo/cuenta del usuario |
| Short completo automático con montaje y audio | No localizado; generación de escena es parcial respecto al brief |
| Aplicación 2D independiente | No localizada; existe apariencia ilustrada en el motor 3D |
| Referencias visuales subidas | Biblioteca independiente no localizada |
| JSON, ZIP, PNG y WebM | Implementados; WebM sin audio y diálogo incrustado cuando existe |
| MP4, TTS, audio y subtítulos externos del editor | No localizados |
| Landing editorial pt-BR | Implementada en pt-BR y verificada localmente; antes estaba en español |
| AdSense OFF por defecto, homepage solamente | Implementado y probado localmente; estado previo habilitado en portada y privacidad |
| Ahorro de tokens/costes cuantificado | No medido |
| Despliegue de la nueva landing | No realizado en esta entrega |

La landing debe mantener contenido útil sin WebGL, ejemplos propios, FAQ y un tutorial textual. Los enlaces a tutoriales de YouTube solo deben presentarse como disponibles tras verificar su publicación. El build y `verify:pages` verifican el paquete del editor/traslado, no la portada independiente.

## Verificación

Pruebas existentes: `npm test`, `npm run build` y `npm run verify:pages`. El README describe 48 pruebas Node; el número efectivo y el resultado deben confirmarse al ejecutarlas. Pruebas de navegador: `tests/verify_ui.py` y `tests/verify_lighting_ui.py` con editor local en 5192; `tests/verify_byok_ui.py` con `node tests/fixture-server.mjs` en 5193. Las respuestas de proveedores en estas comprobaciones son simuladas. Requieren Playwright y Edge disponibles.

Esta auditoría no ejecutó esas pruebas. La nueva portada requiere además verificar escritorio/390 px, navegación por teclado, lectura sin JavaScript/WebGL, enlaces y metadatos, dimensiones de imágenes y ausencia de solicitudes publicitarias cuando está desactivada.

## Resultado de la implementación local

49 pruebas Node correctas; build y verify:pages correctos. La prueba específica
`python tests/verify_landing.py` pasó en Edge: 1440px y 390px sin desbordamiento,
lectura sin JavaScript, foco de teclado, imágenes y legales accesibles, cero
solicitudes externas y cero errores JavaScript. Capturas inspeccionadas en
`working/landing-1440.png` y `working/landing-390.png`. Publicidad desactivada.
Sin despliegue, activación de anuncios ni push. Los binarios de build no se incluyen.
