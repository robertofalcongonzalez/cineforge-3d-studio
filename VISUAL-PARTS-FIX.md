# Rechazo de piezas visuales al generar una mesa

## Especificación

El usuario recibió «Pieza visual 11 inválida. Pieza visual 12 inválida.» al pedir una mesa marrón de cuatro patas. No se conservó la respuesta del proveedor, por lo que no se conoce qué campos fallaron en esas dos piezas. El código sí muestra una discrepancia: el esquema de IA acepta cualquier número para posición, tamaño y rotación, mientras el motor exige rangos concretos. Además, el error no identifica el campo rechazado. Los objetos se renderizan en 3D, aunque la petición de la UI envía el estilo illustrated del personaje.

## Plan y tareas

- [x] Compartir los límites numéricos entre esquema y validador, conservando la validación estricta.
- [x] Informar del campo y componente inválidos sin guardar respuestas ni credenciales; entradas malformadas deben devolver errores, no excepciones.
- [x] Explicitar objetos volumétricos en el contexto de generación; documentar dimensiones mínimas para adornos finos.
- [x] Añadir regresiones de límites, diagnóstico de piezas 11/12 y mesa válida; regenerar contratos, compilar y verificar UI simulada sin consumir el plan.
- [x] Documentar la limitación de la reproducción, reiniciar el servidor y guardar un commit local.

## Resultado

38 pruebas Node aprobadas y compilación local correcta. La prueba Edge aislada `tests/verify_table_ui.py` verifica una mesa simulada con cinco BoxGeometry texturizadas (tablero y cuatro patas), petición con style=volume, diagnóstico exacto de size[0] y conservación del proyecto al fallar. No se hizo inferencia real ni se consumió el plan/API. No se reconstruyó la respuesta original de las piezas 11/12: la regresión numérica usa casos sintéticos explícitos. Servidor local reiniciado con los límites compartidos y sin alterar el almacén ChatGPT. El estudio es independiente de Godot.

La corrección no recorta dimensiones ni convierte grados a radianes silenciosamente. La IA recibe el rango en su esquema y las instrucciones; toda respuesta sigue validándose en servidor y navegador.
