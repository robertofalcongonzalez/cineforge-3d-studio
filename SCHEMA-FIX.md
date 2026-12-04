# Corrección de Structured Outputs

## Especificación y plan previos al código

OpenAI rechazó `cineforge_asset.properties.blueprint.properties.version`: faltaba `type`. El contrato utilizaba constantes y enums sin tipos explícitos, aceptables en JSON Schema general pero insuficientes para el esquema enviado al proveedor. Revisar el contrato completo para evitar errores consecutivos en otros campos.

1. Declarar el tipo de todas las constantes y enumeraciones de recursos, escenas y referencias exportadas; usar enums de un solo valor para literales de API.
2. Añadir una comprobación local recursiva de estructura de Structured Outputs, ejecutada antes de fetch: ramas concretas tipadas, objetos cerrados con todos los campos requeridos, arrays con items y uniones anyOf válidas.
3. Probar tanto los esquemas anidados como el payload real de Responses interceptado; verificar que un esquema defectuoso falla antes de enviar una petición. Regenerar referencias y compilar.
4. Reiniciar el servidor actualizado, avisando de que la clave en memoria debe introducirse otra vez; sin recuperar credenciales ni realizar llamadas reales de pago. Guardar commit local.

Referencia: https://developers.openai.com/api/docs/guides/structured-outputs . Una comprobación local no sustituye la validación definitiva de la API; no afirmar una llamada real que no se haya realizado.


## Resultado verificado

- Se corrigieron version, engine, easing y todas las enumeraciones de tipos, anclajes, apariencia, props, acciones y cámara, también en los programas anidados del plan de escena.
- Las constantes de la API usan type explícito y enum de un elemento. Las ramas anyOf conservan sus tipos explícitos en cada alternativa.
- assertResponseSchema se ejecuta antes de fetch para prueba de conexión, recursos y escenas.
- npm test: 24 pruebas aprobadas. Las cinco nuevas comprueban los contratos completos, reproducen version sin type y un enum anidado sin type, rechazan estructura defectuosa, comparan referencias exportadas y verifican el payload de Responses con fetch interceptado. Un contrato defectuoso provoca cero peticiones adicionales.
- npm run build y regeneración de esquemas completados. No se hizo ninguna llamada real a OpenAI ni se leyeron credenciales.
