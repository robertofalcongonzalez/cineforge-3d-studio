# GIF de demostración del README

## Especificación

Crear docs/demo.gif a partir del editor público real y sustituir la captura
estática de la cabecera del README por el GIF enlazado a la demo. Publicar en
el repositorio independiente de CineForge, sin modificar el editor ni Game.
Conservar docs/demo.png como captura estática disponible.

Captura en un perfil temporal de navegador, sin claves ni proyectos personales.
No realizar peticiones de generación ni simular respuestas de IA. Usar el motor
real con tiempos de escena reproducibles y controles reales de la interfaz.

GIF horizontal en bucle, aproximadamente 14 segundos, 10 fps durante movimiento,
anchura aproximada de 1120 px y objetivo inferior a 8 MiB. Mantener texto legible,
colores estables, pausas para leer y la interfaz sin desplazamientos de pantalla.

## Secuencia

| Momento | Propósito | Encuadre y acción | Inicio → fin | Pausa |
| --- | --- | --- | --- | --- |
| 0–8 s | Mostrar actuación, cámara Director y búsqueda temporal | Captura fija de la interfaz; avanzar la escena real de Lucas/Pedro de 0 a 7 s | Escena completa → aproximación de cámara y gestos | 0,6 s al abrir y 0,4 s al cerrar |
| 8–11 s | Mostrar inspección 3D | Pulsar Libre y arrastrar suavemente; órbita frontal limitada, sin cruzar el eje ni poner las figuras planas de perfil | Encuadre Director → vista ligeramente lateral | 0,4 s antes y después |
| 11–15 s | Mostrar edición validada | Volver a Director, abrir el bloque de Lucas, cambiar su duración de 2,5 a 2 s y aplicar | Bloque original → formulario → timeline actualizado | Pausas en formulario y resultado |

Sin música ni flashes. Primer fotograma útil, sin negro inicial. La escena y
el tamaño de la interfaz permanecen constantes; solo cambian los controles y
la cámara dentro del canvas. El GIF demuestra reproducción temporal mediante
muestreo del motor y controles de búsqueda, no una generación con IA.

## Plan y tareas previas a producción

1. [x] Revisar estado de fuente/clon público y herramientas de captura/codificación.
2. [ ] Capturar fotogramas reales de las tres partes con Playwright.
3. [ ] Codificar GIF con paleta común y duraciones explícitas; revisar muestras.
4. [ ] Sustituir imagen de cabecera y revisar enlaces/tamaño/bucle.
5. [ ] Commit local y público, push y verificación anónima del GIF y README.
6. [ ] Comprobar el despliegue final y documentar el resultado.

## Resultado

Pendiente de producción y verificación.
