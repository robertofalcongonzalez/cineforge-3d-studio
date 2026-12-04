> Documento histórico. La arquitectura vigente está en [PUBLIC-LAUNCH-PHASE-1.md](./PUBLIC-LAUNCH-PHASE-1.md); la conexión ChatGPT y el proxy de generación se retiraron en Fase 1.

# Diagnóstico de errores OpenAI

## Especificación y plan previos al cambio

El usuario recibió el mensaje genérico de cuota/límite. El servidor descartaba el cuerpo de errores HTTP 429 y devolvía 502, impidiendo distinguir el motivo real. El mensaje antiguo no permite recuperar retroactivamente el error original ni conocer el estado de facturación de la cuenta.

1. Leer el código/type/mensaje del error del proveedor y distinguir crédito agotado, cuota genérica, límites de gasto por organización/proyecto/clave y límites temporales de peticiones/tokens.
2. Conservar HTTP 429, código, request ID y Retry-After sin mostrar credenciales. Dar instrucciones y enlaces específicos; no reintentar ni llamar a OpenAI automáticamente.
3. Verificar con respuestas simuladas, actualizar documentación, guardar commit y activar el servidor actualizado. Al reiniciar, la clave en memoria se pierde y el usuario debe volver a introducirla.

Referencia oficial: https://developers.openai.com/api/docs/guides/error-codes . La causa real requiere el código de una nueva respuesta o revisar la cuenta; no inferir saldo cero a partir del mensaje anterior.


## Resultado

- 19 pruebas de Node aprobadas, incluidas causas específicas de cuota/gasto, códigos desconocidos, Retry-After, request ID, ocultación de claves y conservación HTTP 429 en el proxy.
- Prueba Playwright con cuatro errores simulados: muestra código y enlace contextual, conserva el proyecto, cero reintentos y cero errores JavaScript.
- No se consultaron facturación ni credenciales ni se enviaron peticiones reales a OpenAI. El mensaje anterior no conserva suficiente información para identificar su causa exacta.
- Servidor actualizado reiniciado; la clave anterior en memoria se descarta. Nueva introducción de clave y una prueba explícita del usuario permiten ver la causa real si persiste.
