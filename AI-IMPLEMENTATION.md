> Documento histórico. La arquitectura vigente está en [PUBLIC-LAUNCH-PHASE-1.md](./PUBLIC-LAUNCH-PHASE-1.md); la conexión ChatGPT y el proxy de generación se retiraron en Fase 1.

# IA directa y borrado de recursos

## Especificación (antes del código)

Solicitud: borrar personajes; todas las descripciones de personajes, objetos y escenas deben pasar directamente a una IA que produzca la programación visual. El usuario confirmó OpenAI API. No se dispone aún de su clave; se introducirá en el estudio, nunca en el chat ni en archivos.

- Panel Conexión IA: clave tipo password, modelo editable, límite de salida, conectar/probar/desconectar y consumo real de tokens de la última generación. Clave solo en memoria de un servidor local Node, sin localStorage, logs, exportaciones o Git. No hay llamadas de pago automáticas al iniciar ni al configurar.
- Servidor localhost: sirve la app y llama a Responses API con Structured Outputs, store:false y timeout; sin ejecución de código del modelo ni endpoints remotos arbitrarios. Solo se envía el prompt y el contexto visual mínimo al generar. Errores de autenticación/cuota/modelo, rechazo y respuesta incompleta se muestran sin destruir el trabajo.
- La IA genera un programa visual JSON: apariencia explícita y piezas geométricas parametrizadas para personajes/objetos, con anclajes al rig; diseño pintado/iluminación/colocación/guion para escenas. Puede crear recursos que falten en el proyecto al dirigir una escena. El renderer interpreta estos datos con límites de piezas, tamaños y materiales. No se limita al antiguo selector de seis props ni al parser de colores, y no se hace eval de JavaScript recibido.
- El modo IA es el predeterminado para crear personajes, objetos y escenas. El modo procedural/local anterior sigue disponible explícitamente para trabajar sin clave y conservar compatibilidad. No se cambia a local silenciosamente si falla OpenAI.
- Vista previa automática al crear por IA, resumen de interpretación y programa visual inspeccionable/exportable en el proyecto. Generación asíncrona cancelable; no se aplica a otro proyecto/escena si el usuario cambia de contexto.
- Borrar personajes y objetos de la biblioteca limpia instancias y referencias de todas las escenas (acciones/objetivos/foco de cámara), conserva el resto, persiste y permite deshacer la última eliminación. Eliminar una instancia de la escena sigue siendo distinto de borrar el recurso.
- Proyectos antiguos siguen abriendo. Importación valida los programas visuales antes de renderizar. La skill describe el formato extendido.

## Plan

1. [x] Implementar borrado/deshacer como operación pura y conectarlo a la biblioteca.
2. [x] Definir esquemas compartidos de programa visual y plan de escena; validación y aplicación transaccional.
3. [x] Extender el dibujo 2D, rigs 3D, props y escenarios para ejecutar los programas de la IA.
4. [x] Implementar servidor local OpenAI y panel de conexión; enlazar formularios y dirección de escenas.
5. [x] Probar API con transporte simulado, errores/credenciales, geometría y flujos reales de navegador; regresión del estudio.
6. [x] Documentar límites y uso, abrir el estudio y guardar commit local. Una prueba real con OpenAI requiere que el usuario introduzca su clave; no inventar ni buscar credenciales.

Fuentes de integración consultadas: https://developers.openai.com/api/docs/quickstart y https://developers.openai.com/api/docs/guides/structured-outputs . Modelo inicial editable gpt-6.2-sol, documentado en https://developers.openai.com/api/docs/models/gpt-6.2-sol .


## Verificación realizada

- `npm test`: 15 pruebas aprobadas; incluye borrado multi-escena, validación de programas, aplicación transaccional, clave en memoria, rutas privadas/origen local, adaptación de Responses y errores/incompletos/rechazos.
- `npm run build`: motor/Tailwind compilados correctamente.
- `tests/verify_ui.py`: regresión completa del modo local aprobada con cero errores de JavaScript/consola; reproducción, acciones, controles, formatos, proyectos y exportaciones conservados.
- `tests/verify_ai_ui.py`: con transporte simulado separado (5195), creación de personaje 2D/3D, objeto personalizado y celda pintada; rediseño con contexto previo, consumo mostrado, borrado/deshacer en todas las escenas, persistencia y exclusión de clave en localStorage/JSON/ZIP; fallo de proveedor, programa inválido y cancelación conservan el proyecto.
- Capturas inspeccionadas en working/ai-review.jpg y fotogramas individuales. Skill validada con quick_validate.py; se exportan sus esquemas de programa visual y plan de escena.
- No se realizaron llamadas reales a OpenAI ni se obtuvo una clave del usuario. El servicio normal de 5192 queda listo para introducirla en Conexión IA; el servicio simulado no es el producto.
