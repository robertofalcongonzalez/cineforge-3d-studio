# CineForge 3D Studio

Estudio local de dirección con Three.js r128, OrbitControls y Tailwind CSS compilado. Reutiliza el dibujo aprobado de Lucas/Pedro y las texturas procedurales pintadas de los Shorts; los vídeos anteriores no se modifican. Los personajes ilustrados 2D permanecen en un mundo 3D. También incluye rigs volumétricos articulados para nuevos personajes.

## Abrir

Desde esta carpeta:

```powershell
npm ci
npm run build
npm start
```

Abre http://127.0.0.1:5192. `npm start` ejecuta el servidor Node con conexión a OpenAI; un servidor estático de Python ya no activa la IA. No abras `index.html` con file://. La reproducción y el modo local no requieren clave ni CDN; la generación con IA usa tu plan ChatGPT autorizado o, si lo seleccionas expresamente, una API key. `node_modules` y `dist` se reconstruyen y no se incluyen en Git.

## Flujo

1. El proyecto inicial incluye Lucas, Pedro, Móvil y Pala, y una escena dirigida de siete segundos. Pulsa Play o busca un tiempo en la línea.
2. Con OpenAI seleccionado, describe personajes/objetos en lenguaje natural. La IA genera apariencia y un programa de piezas visuales; se abre la vista previa del resultado. Usa **Editar con IA** para rediseñarlo conservando su ID y las escenas que lo usan, **JSON IA** para inspeccionar el programa y **+ Escena** para colocarlo. Los nombres deben ser únicos. **Borrar** elimina el recurso y sus referencias de todas las escenas; **Deshacer eliminación** lo recupera hasta el siguiente cambio del proyecto. Quitar una instancia de una escena no borra el recurso de la biblioteca.
3. En Escenas, crea/duplica una escena, selecciona studio/meadow/night/desert, duración y posiciones X/Y/Z/RotY. Selecciona una instancia para editarla o retirarla. No añadas dos copias del mismo recurso en una escena; crea recursos con nombres distintos para dobles.
4. Describe directamente el escenario, los personajes, las acciones, diálogos, luces y cámara. **Crear escena con IA** envía el texto y contexto mínimo a OpenAI, que devuelve diseño pintado, colocación, guion y recursos nuevos si faltan. Se valida todo antes de aplicar. El modo **Motor local · sin IA** conserva el parser procedural anterior y sus nueve acciones; nunca se activa silenciosamente cuando falla OpenAI. También puedes importar/pegar ScriptIR de Codex. Los errores y las cancelaciones conservan el trabajo anterior.
5. Cámara Director ejecuta el guion; Libre usa OrbitControls para inspeccionar. Formatos 16:9/9:16. PNG incluye los subtítulos activos. Exportar vídeo graba la **escena activa**, en WebM, 1280×720 o 720×1280, a 30 fps nominales, sin audio. La grabación es en tiempo real: mantén la pestaña activa; su fluidez depende del equipo. Puedes cancelarla.

Los proyectos se guardan en localStorage del navegador y origen/puerto usados. Exporta el JSON para tener una copia independiente; cambiar de navegador o puerto no traslada esos datos. Importar crea una copia con nuevo ID. Al generar con IA se envían a OpenAI la descripción y el contexto necesario (nombres, descripciones, reparto, duración y escena); no se envía todo el proyecto ni se usan herramientas externas. El modo local no hace peticiones externas. El almacenamiento local no es una copia de seguridad.

## Iniciar sesión con ChatGPT (Plus / Pro)

1. Abre **Conexión IA**, conserva **Mi plan ChatGPT** y pulsa **Iniciar sesión con ChatGPT**. En la pestaña oficial autoriza a CineForge a usar tu plan. No se necesita una API key ni saldo de la API para este modo; la elegibilidad y el permiso se comprueban en ChatGPT.
2. Vuelve al estudio y elige uno de los modelos disponibles para tu cuenta. Guarda la conexión y genera personajes, objetos o escenas desde sus descripciones. **Probar · usa tu plan** también consume los límites del plan.
3. El modo activo se muestra junto al cuadro de dirección. **Consultar uso del plan** abre https://chatgpt.com/settings/usage. El uso se comparte con ChatGPT y otras aplicaciones; alcanzar un límite no activa la API de pago. Si solo autorizas identidad, la generación permanece deshabilitada.
4. Puedes añadir otra cuenta, seleccionar un registro guardado, cancelar una autorización y desconectar. La identidad se valida antes de sustituir la cuenta activa. Un registro sin sesión requiere iniciar sesión de nuevo.
5. Los tokens permanecen en el servidor, en `.runtime/chatgpt-session.enc`, fuera de Git, navegador y proyectos. En Windows se cifran con DPAPI CurrentUser y se restringe la carpeta al usuario y SYSTEM; en Unix se usan permisos privados. La sesión se renueva al necesitarla. Desconectar elimina los tokens locales e intenta revocar la sesión remota; se avisa si no puede confirmarse esa revocación.

Implementación del [flujo público oficial para aplicaciones locales](https://developers.openai.com/siwc/token-sharing-open-source/sign-in): PKCE, state, nonce y validación JWT/JWKS; catálogo de cuenta, Responses `store:false`, `stream:true` y aplicación del resultado solo tras `response.completed`. No se utilizan cookies ni credenciales de Codex o Chrome. La autorización real y la elegibilidad de esta cuenta quedan pendientes de que completes el inicio de sesión; las pruebas automatizadas usan proveedores simulados.

## Conectar tu OpenAI API

1. Abre **Conexión IA**, selecciona **API key · facturación aparte** e introduce la clave en el campo password. No la pegues en el chat ni en un archivo del proyecto.
2. Elige el modelo al que tu cuenta tenga acceso; el inicial es `gpt-6.2-sol`, editable. Puedes ajustar el límite de salida de 1024 a 24000 tokens (inicial 12000).
3. **Guardar conexión** configura la sesión sin llamar al modelo. **Probar · usa API** hace una petición mínima; consume tu API. Después cierra el panel y crea desde texto.
4. La clave solo permanece en memoria del servidor Node hasta **Desconectar** o detenerlo. No se guarda en localStorage, JSON, ZIP, logs o Git, y no vuelve en las respuestas al navegador. Tras reiniciar el servidor hay que introducirla otra vez. Los proyectos se guardan por separado.
5. La interfaz muestra tokens de entrada y salida de la última generación. No hay solicitudes de pago al iniciar, reintentos automáticos ni llamadas reales de verificación sin tu clave.

La integración usa [Responses API](https://developers.openai.com/api/docs/quickstart) con [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), `store:false` y validación adicional. El modelo inicial está documentado [aquí](https://developers.openai.com/api/docs/models/gpt-6.2-sol). El servidor escucha solo en 127.0.0.1, permite el origen local y llama a la URL fija de OpenAI. No expone archivos privados; la API key permanece en memoria y las sesiones OAuth se guardan protegidas.

## Qué programa genera la IA

Los recursos pueden incluir `blueprint`: apariencia explícita y hasta 64 piezas de formas box/sphere/cylinder/cone/torus/plane, con tamaños, posiciones, rotaciones, colores, opacidad y acabado. Las piezas del personaje se anclan al cuerpo, cabeza o manos. En modo ilustrado se dibujan sobre el personaje 2D; en modo volumétrico se convierten en geometría Three.js. Los objetos pueden construirse desde cero con `baseProp: custom`, sin limitarse a las seis bases anteriores.

Las escenas pueden incluir `setDesign`: fondo, suelo, niebla, iluminación y hasta 100 piezas pintadas, con opción de reemplazar el diorama base. El plan también coloca recursos y genera ScriptIR. Son programas visuales declarativos JSON, no JavaScript ejecutado con eval. La fidelidad depende del modelo y de las formas/rig disponibles: no es un generador de mallas fotorealistas. Si el resultado requiere ajustes, refina la descripción en Editar con IA.

## Skill y ahorro de tokens

La skill solicitada está en `.codex/skills/cineforge-director/SKILL.md`. Invócala indicando esa ruta en Codex junto con el proyecto JSON. El botón **Skill de Codex** descarga un ZIP con la skill, su esquema, un ejemplo y el contexto del proyecto/escena activos; no instala ni modifica la configuración global de Codex.

Para otro vídeo, Codex produce `ScriptIR` y el motor mantiene geometría, personajes, luces y actuación. Así se reduce el código que hay que generar por producción. No se promete una cifra de ahorro sin medir sesiones reales.

Ejemplos compatibles con el modo local (también sirven como ideas para IA):

```text
Pedro sostiene el Móvil.
Pedro desliza dos veces durante 2 segundos.
Pedro mira a Lucas.
Pedro levanta una ceja.
La cámara se aproxima durante 5 segundos.
```

```text
Lucas sostiene la Pala.
Lucas excava dos veces durante 4 segundos.
La cámara se aproxima a Lucas durante 5 segundos.
```

En el modo local, los eventos sin tiempo explícito se encadenan por actor; actores distintos pueden actuar simultáneamente. `en 2 segundos` indica inicio, `durante 1.5 segundos` duración. El parser de frases no resuelve todas las combinaciones del lenguaje; para coordenadas o superposiciones precisas usa el IR. Diálogos entre comillas después de `explica`/`dice` conservan su idioma.

## Archivos

- `src/engine.js`: VisualEngine, iluminación hemisférica cálida, direccional con PCFSoftShadowMap, contorno frío y niebla exponencial; carga y libera escenas.
- `src/assets.js`, `actor-illustrated.js`, `textures.js`: cuatro dioramas, rigs, accesorios y props. El actor deriva de `../short-ia-sede/actor.js`; las texturas de `../prisoner-test/textures.js`, adaptadas al encoding de r128.
- `src/acting.js`: ActingLibrary pura de nueve acciones y contactos compartidos.
- `src/camera.js`: CameraDirector y encuadre adaptable.
- `src/compiler.js`, `contract.js`, `model.js`: PromptCompiler, validación y modelo. `dialogue` son subtítulos/boca, sin síntesis de voz.
- `src/app.js`, `ai-client.js`, `exports.js`: UI, conexión, persistencia y exportación PNG/WebM/ZIP.
- `server.mjs`: servidor local y cliente Responses, clave en memoria, errores y cancelación.
- `src/ai-contract.js`, `visual-program.js`, `program-renderer.js`: esquemas, borrado, validación/aplicación transaccional y renderer de programas visuales.
- `.codex/skills/cineforge-director/references/`: esquema ScriptIR y ejemplo.
- `tests/`: contratos, motor puro y pruebas Playwright reales. `verification.json` y `ai-verification.json`: evidencia. La segunda indica explícitamente que el transporte OpenAI fue simulado; no prueba acceso real de tu cuenta.

## Verificar

```powershell
npm test
```

Con el servidor en 5192, ejecuta `python tests/verify_ui.py` (requiere Playwright para Python y Microsoft Edge). Las capturas, ZIP y WebM de verificación se guardan en `working/`, fuera del commit. El estudio es independiente de Godot; no requiere abrir la TestRoom de la demo.

Para probar la integración de IA sin gastar saldo, ejecuta `node tests/fixture-server.mjs` (puerto 5195) y `python tests/verify_ai_ui.py`. Ese servidor es exclusivamente de pruebas y no se usa con tu clave real. Las pruebas de Node cubren contratos, borrado, programas visuales, servidor y adaptación de Responses.


## Cuota y límites de OpenAI

Los errores 429 conservan `code`, `type`, request ID y `Retry-After` cuando están disponibles, además del detalle saneado de OpenAI. `credit_balance_exhausted` indica saldo prepago agotado; los códigos de gasto identifican organización, proyecto o clave; `insufficient_quota` requiere revisar crédito y límites sin asumir qué se agotó. `rate_limit_exceeded`/`slow_down` son temporales y el panel muestra la espera indicada. Un 429 desconocido no se presenta como falta de saldo confirmada. El enlace Revisar cuenta abre la página correspondiente; no se reintenta automáticamente ni se modifica la cuenta. [Referencia oficial](https://developers.openai.com/api/docs/guides/error-codes).

`python tests/verify_quota_ui.py` intercepta todas las rutas API y comprueba estos mensajes sin usar una clave real. Evidencia en `quota-verification.json`.


Antes de enviar una petición, `assertResponseSchema` comprueba la estructura del contrato de Structured Outputs (tipos explícitos, enums tipados, objetos cerrados, campos requeridos, items y uniones). Los literales de la API usan enums de un valor. `node scripts/schema.mjs` regenera las referencias de la skill y `npm test` incluye regresiones para los errores reales de esquema. Estas comprobaciones locales no equivalen a una llamada real validada por OpenAI.


Para verificar el modo ChatGPT sin una cuenta real: `node tests/fixture-chatgpt-server.mjs` (5196) y `python tests/verify_chatgpt_ui.py`. Esta prueba intercepta la navegación OAuth y simula identidad, catálogo e inferencia; cubre personajes, objetos, escenas, bienvenida, uso visible y vista móvil. Ver [CHATGPT-SIGNIN.md](CHATGPT-SIGNIN.md) para especificación y resultado.


Los rangos de piezas visuales proceden de `PART_LIMITS`, compartido por el contrato de la IA y la validación del motor: posición [-12,12], tamaño [0.005,20], rotación en radianes [-2π,2π]. Si una pieza no cumple, el error indica su número, campo y componente (por ejemplo `size[2]`), sin modificar el proyecto ni reintentar. Los objetos se solicitan como `volume` y se dibujan con geometría 3D pintada. `tests/verify_table_ui.py` verifica el caso de una mesa de cuatro patas con el proveedor simulado en 5195; véase [VISUAL-PARTS-FIX.md](VISUAL-PARTS-FIX.md).


Los escenarios generados con `replaceDefault:false` reutilizan el suelo del entorno y aplican `floorColor` a su textura pintada. Así se evitan dos superficies coincidentes y las franjas que parecían errores de luz. `tests/verify_lighting_ui.py` verifica composición aditiva/reemplazo, sombras y cámara en cinco variantes sin llamadas IA; véase [LIGHTING-FIX.md](LIGHTING-FIX.md).
