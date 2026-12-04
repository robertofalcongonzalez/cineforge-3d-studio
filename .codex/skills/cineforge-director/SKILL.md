---
name: cineforge-director
description: Dirige escenas en CineForge 3D Studio convirtiendo ideas en ScriptIR JSON para su motor Three.js fijo. Úsala para nuevos guiones o cambios de actuación/cámara en CineForge; no para reimplementar el renderer ni para otros motores.
---

# Dirección CineForge

Usa el proyecto exportado `cineforge-project.json` o el proyecto indicado por el usuario para conocer escenas, nombres y recursos disponibles. Cada escena contiene su reparto en `instances`; resuelve `assetId` en `characters`/`objects`. Los nombres del guion deben coincidir exactamente, incluidos acentos. No inventes recursos ni referencias a instancias que no estén en esa escena.

Lee [el contrato](references/script-ir.schema.json) para producir o validar un guion y [el ejemplo](references/example.json) para una escena con acciones superpuestas. Entrega únicamente JSON ScriptIR cuando el usuario pida un guion. Si pide guardarlo, escribe un `.json` en el destino autorizado. Para varios planos o entornos usa escenas independientes, cada una con su IR.

## Motor fijo

Conserva `engine: CineForge-ThreeJS-v1`, el `sceneId` real y los nombres del proyecto. El estilo, geometrías, texturas, bucle de render y bibliotecas residen en el estudio: no los reescribas para producir otro vídeo. Si la idea necesita una acción/recurso inexistente, explica la limitación y propone una acción existente o la incorporación explícita del recurso. No alteres el motor implícitamente.

Las coordenadas están en unidades del diorama; Y es altura y el suelo es Y=0. Personaje de aproximadamente 2.2 unidades de alto. RotY de las instancias se edita en grados. `walk.to` es una posición absoluta [x,y,z] entre -20 y 20. En personajes ilustrados evita RotY de perfil (90°): el dibujo es una superficie plana.

## Actuación

Todos los eventos requieren `start`, `duration`, `actor`, `action`. `dialogue` es opcional, texto o null; muestra subtítulo y anima la boca durante ese evento, sin generar voz.

| Acción | Campos propios | Dirección |
|---|---|---|
| hold_object | prop | Sube un objeto a la mano derecha. La sujeción permanece hasta terminar la escena o cambiar de objeto. |
| swipe_device | prop, count (1–12) | Desliza con la izquierda. Requiere hold_object del mismo objeto iniciado antes. |
| look_at | target | Mira a otro recurso o a `camera`. |
| raise_eyebrow | intensity (0–1) | Reacción con ceja derecha y cabeza. |
| point_at | target | Señala un recurso o `camera`. |
| explain | intensity (0–1) | Palmas abiertas y asentimiento. |
| shrug | intensity (0–1) | Hombros, manos y cabeza. |
| walk | to [x,y,z] | Desplazamiento con paso, apoyos y balanceo; conserva la posición final. |
| dig | prop, count (1–12), intensity (0–1) | Agarra la pala con ambas manos y excava; usa un objeto tipo pala. |

Combina mirada/ceja con una acción de manos; evita acciones simultáneas que compitan por los mismos brazos. No hagas caminar dos veces al mismo actor en intervalos superpuestos. Un objeto no puede pertenecer a dos actores en la misma escena. Una pala o móvil sujeto ignora las coordenadas estáticas de su instancia; las recupera cuando se inicia otra escena sin esa sujeción. Todo se evalúa por tiempo absoluto, también al retroceder.

## Cámara

Un movimiento por escena: `dolly_in`, `dolly_out`, `pan_follow` o `static_breath`. Define inicio, duración y un `focusTarget` existente o `scene` para el conjunto. `easing` siempre `easeInOutCubic`. Planos: `wide`, `medium`, `medium_close_up`, `close_up`. El seguimiento acompaña al actor caminando; el dolly mantiene el objetivo inicial. La cámara libre es solo para inspección y no modifica el guion. El motor adapta el encuadre a 16:9 o 9:16.

Sella cada movimiento con principio/final y una intención legible; deja asentarse el gesto importante antes de cambiar de acción. Mantén la geografía de los personajes y la zona de subtítulos. Los tiempos de todas las acciones y la cámara deben caber en `totalDuration` (1–300 s); no recortes diálogo para resolver un intervalo inválido.

## Entrega y comprobación

El estudio admite importar JSON o pegarlo en Guion estructurado → Validar y aplicar. Comprueba reparto, intervalos, sujeción y composición con play/scrub antes de exportar. La exportación del navegador es WebM sin audio; no afirmes que genera voces, música, MP4 o un montaje de todas las escenas. La exportación JSON conserva el proyecto completo. No se publica automáticamente.


## IA directa y programas visuales

El estudio dispone de Conexión IA con inicio de sesión oficial ChatGPT para un plan autorizado Plus/Pro, o una clave personal OpenAI API seleccionada expresamente. El plan comparte sus límites; nunca cambia automáticamente a facturación API. No leas credenciales de Codex ni cookies del navegador. El usuario autoriza la conexión en ChatGPT. La clave solo vive en memoria del servidor local y no pertenece al proyecto ni a los archivos de esta skill. No la solicites por chat ni la incluyas en JSON o código. Configurar conexión no consume API; generar o pulsar Probar sí llama al modelo.

Los recursos pueden tener `blueprint`, un programa visual de apariencia y piezas ancladas al rig. Consulta [el esquema visual](references/visual-program.schema.json) únicamente cuando necesites crear o modificar esos programas. Las escenas pueden tener `setDesign` para geometría pintada e iluminación. [El plan de escena](references/scene-plan.schema.json) documenta el resultado de la IA, con recursos nuevos, instancias, diseño y ScriptIR; el servidor/cliente normaliza a ausencia los campos null de acciones que no se usan antes de validar.

La UI importa ScriptIR en Guion estructurado; los programas completos de recursos/diseño se conservan al exportar/importar el proyecto. No pegues un plan de escena completo en el editor de ScriptIR. El renderer consume datos y no ejecuta JavaScript del modelo. Conserva nombres/IDs existentes al editar proyectos. Borrar un recurso de biblioteca limpia sus instancias y referencias en todas las escenas; no lo confundas con quitar una instancia.
