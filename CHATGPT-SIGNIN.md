> Documento histórico. La arquitectura vigente está en [PUBLIC-LAUNCH-PHASE-1.md](./PUBLIC-LAUNCH-PHASE-1.md); la conexión ChatGPT y el proxy de generación se retiraron en Fase 1.

# Iniciar sesión con ChatGPT

## Especificación y tareas antes del código

Solicitud: generar personajes, objetos y escenas con el plan Plus mediante el inicio de sesión oficial, sin facturación de API key. La integración se limita a esta aplicación personal alojada en localhost. El Context Engine disponible está vinculado a demo, no a marketing.

1. [x] OAuth público oficial: host ID estable, PKCE S256, state/nonce aleatorios, callback HTTP 127.0.0.1/auth/callback, registro dynamic_agent_client y conservación del client_id emitido. Reutilizar registros existentes y validar firma JWKS, issuer, audience, nonce, expiración e identidad antes de activar una sesión.
2. [x] Persistir perfiles y tokens en almacenamiento local protegido: DPAPI CurrentUser + ACL en Windows, permisos 0600 en Unix. Mantenerlos fuera de Git, navegador, logs y exportaciones. Renovación serializada, selección de cuenta, cancelación y cierre/revocación de sesión.
3. [x] Separar modos Plan ChatGPT / API key. Predeterminado Plan ChatGPT. Requerir chatgpt.tokens.use.direct; identidad sola no habilita generación. No cambiar a API key ni comprar créditos automáticamente. Modelos del catálogo de la cuenta autenticada.
4. [x] Responses con OAuth: store:false, stream:true, sin max_output_tokens ni campos no admitidos; consumir SSE hasta response.completed. Rechazar streams interrumpidos/incompletos, manejar límites/inelegibilidad y conservar datos. Reutilizar los contratos visuales tipados.
5. [x] UI: botón Iniciar sesión con ChatGPT, selector de cuenta, modo activo visible, bienvenida inicial, enlace a uso y modelos disponibles. Mantener API key explícita como opción. Autorizar el plan consume sus límites compartidos; no prometer uso ilimitado ni recurrir a saldos adicionales.
6. [x] Pruebas de OAuth, persistencia, refresh, SSE, separación de facturación y regresión UI con proveedores simulados. Compilar, documentar, guardar commit y abrir el panel; el usuario completa personalmente la autorización real. No leer credenciales de Codex/Chrome ni realizar llamadas de pago de prueba.

Fuentes oficiales consultadas: https://developers.openai.com/siwc/token-sharing-open-source/sign-in , /profiles-and-sessions , /models-and-inference , /preview-limitations , /errors-and-recovery y https://developers.openai.com/siwc/ui-ux-guidelines .

## Resultado y verificación

- Implementado el flujo oficial de registro público para CineForge local, sin extraer credenciales de otras aplicaciones.
- 34 pruebas Node aprobadas: JWT firmado, PKCE/state/nonce, registro retenido tras fallo, scopes, refresh concurrente, rotación, persistencia DPAPI y carrera entre renovación/cierre de sesión; SSE con UTF-8 fragmentado y fallo tardío; ausencia de fallback API.
- Compilación local aprobada. Edge/Playwright aislado: login y catálogo simulados, generación de personaje/objeto/escena, bienvenida y uso visible, almacenamiento sin tokens, escritorio y móvil. Regresiones de API key y diagnósticos de cuota aprobadas, sin errores JavaScript.
- Evidencia visual y datos de prueba en working/, excluidos de Git. Los servidores de pruebas usan solo credenciales ficticias.
- Pendiente: el usuario debe completar la autorización real de su cuenta Plus. No se ha comprobado inferencia real, elegibilidad de la cuenta ni aceptación del contrato visual por el servicio OAuth real. Ninguna prueba consumió saldo API ni uso real del plan.
- Sesión Windows verificada con DPAPI CurrentUser; no se guarda texto plano como alternativa. En otros sistemas se usan archivos privados 0600, sin afirmar cifrado del sistema.
- El estudio es independiente de Godot; no se modificó una funcionalidad central de demo ni procede abrir TestRoom.
