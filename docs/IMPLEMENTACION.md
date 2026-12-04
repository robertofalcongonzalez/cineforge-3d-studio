# Brief de implementación para Codex — Estudio de animación 2D/3D con IA

Fecha: 4 de diciembre de 2026. Instrucciones técnicas en español; interfaz pública y contenido editorial en portugués de Brasil (pt-BR), salvo que el repositorio ya tenga internacionalización, en cuyo caso conservarla.

## 1. Objetivo y contexto confirmado por el propietario

El producto es un estudio 2D y 3D para navegador desarrollado con Three.js, orientado principalmente a YouTube Shorts, pero potencialmente útil para vídeos largos. Permite crear animaciones y reutilizar objetos, personajes y escenas/entornos. La IA puede ayudar a generar cada una de esas tres clases de recursos y a construir un Short completo desde el proyecto, delegando la creación de recursos cuando sea necesario. Se pretende preservar la consistencia visual y evitar regeneraciones y consumo innecesario de tokens. La reducción efectiva de costes debe medirse; no prometer porcentajes de ahorro.

El canal de YouTube abarca tecnología general, inteligencia artificial práctica, divulgación y proyectos propios, no únicamente noticias sobre empresas. Primeros Shorts: precio de las GPU NVIDIA, consumo de agua de la IA, economía de OpenAI. Hay un vídeo largo sobre cómo se crearon esos Shorts con el estudio, y un Short promocional relacionado. La página pública debe captar ese tráfico, explicar el valor del estudio y llevar al usuario a utilizarlo. Se quiere monetizar la página inicial mediante Google AdSense, **nunca la interfaz del estudio**.

## 2. Primera tarea obligatoria: descubrir el estado real del repositorio

Antes de modificar archivos, leer AGENTS.md aplicables, README, package.json, configuración, rutas, componentes, esquemas, servicios de IA, almacenamiento y flujo de renderizado/exportación. No asumir framework, backend, proveedores de IA, formato de exportación, autenticación, costes ni nombre del producto. Mantener cambios existentes y no revertir modificaciones del propietario.

Crear o actualizar `docs/PROJECT_DESCRIPTION.md` (si existe un equivalente, conservarlo como fuente canónica y enlazarlo) con:

- Nombre real del proyecto, propósito, audiencia y casos de uso.
- Stack y versiones verificadas, comandos de instalación, desarrollo, build y pruebas.
- Mapa de rutas públicas y del estudio; módulos, componentes y flujo de trabajo real.
- Modelo de datos de proyectos, objetos, personajes, escenas, referencias y persistencia; indicar dónde se almacenan.
- Cómo se generan los recursos y el proyecto completo mediante IA; proveedores/modelos configurados, orquestación, entradas, salidas y límites reales.
- Renderizado 2D/3D, animación, audio y exportación: solo lo que esté implementado.
- Estado de cada capacidad: implementada, parcial, planificada o no localizada; referenciar rutas de archivos como evidencia.
- Variables de entorno por nombre, sin valores secretos; controles de seguridad, privacidad, costes, limitaciones y deuda técnica.
- Fecha de revisión y discrepancias entre este brief y el código. No inventar características para rellenar el documento.

Usar ese documento como fuente de verdad para redactar la web. Si el sitio ya tiene una landing, mejorarla en lugar de reconstruirla sin motivo. Si la arquitectura no permite una función, dejarla documentada como pendiente; no fingir que existe.

## 3. Landing pública en pt-BR

Objetivo: explicar el producto aun cuando el visitante llegue sin haber visto YouTube. Una sola página con título y botón no es suficiente. El contenido debe ser original, útil, accesible sin abrir el editor y ajustado a las funcionalidades constatadas.

### Estructura y texto base (adaptar al nombre y las funciones verificadas)

| Sección | Contenido propuesto |
|---|---|
| Navegación | Início · Como funciona · Exemplos · Perguntas frequentes · Abrir estúdio |
| Hero | H1: **Crie animações 2D e 3D para seus vídeos, direto no navegador**. Subtítulo: **Organize objetos, personagens e cenas reutilizáveis, conte com a inteligência artificial para criar recursos e mantenha a consistência visual do seu projeto.** CTA: **Abrir estúdio**. CTA secundario: **Veja como funciona**. |
| Qué es | Explicar qué es un estudio de animación en navegador, a quién sirve (criadores de conteúdo, educadores, pessoas interessadas em IA e animação) y qué problema resuelve. No presentarlo como generador de vídeo instantáneo si requiere intervención. |
| Tres bibliotecas | **Objetos**: elementos reutilizables. **Personagens**: conservar identidad visual y reutilizar. **Cenas**: entornos y composición reutilizables. Describir los controles reales de cada biblioteca. |
| IA y consistencia | Explicar la generación asistida de recursos y la composición desde el proyecto; priorizar reutilizar recursos existentes frente a recrearlos. No afirmar ahorro cuantificado ni gratuidad ilimitada. |
| Cómo funciona | 1. Crie um projeto. 2. Crie ou selecione objetos, personagens e cenas. 3. Organize e anime os recursos. 4. Revise o resultado e use las opciones reales de salida/exportación. |
| Ejemplos | Vídeos auténticos propios, capturas reales y explicación de cómo se produjeron. Incluir los Shorts publicados solo si sus enlaces se verifican. No generar testimonios ni métricas ficticias. |
| Tutorial | Guía textual original, con imágenes reales cuando estén disponibles; enlazar al vídeo largo cuando exista URL pública. Añadir transcripción o explicación útil, no solo un iframe. |
| FAQ | ¿Preciso instalar algo? ¿Posso reutilizar personagens? ¿Como a IA ajuda? ¿Funciona em 2D e 3D? ¿Quais são os limites? ¿É gratuito? Responder solo con hechos verificados; costes, privacidad y compatibilidad deben reflejar el código. |
| Cierre | CTA **Comece seu próximo projeto** y enlaces a ayuda, contacto, privacidad, términos. |

La portada debe transmitir creatividad y funcionamiento real: preferir una captura auténtica del editor con una composición de ejemplo, frente a ilustraciones genéricas. Si no hay imágenes reales, utilizar contenido textual y marcadores de desarrollo no visibles en producción. Mantener consistencia visual con el diseño existente.

## 4. Monetización y políticas

- AdSense solo en la landing inicial (ruta real que se identifique). No en el estudio, editor, canvas, rutas de proyectos, pantalla de generación, render/exportación ni páginas adicionales sin autorización.
- Cargar el script publicitario únicamente en la ruta autorizada, también al navegar en SPA; comprobar que Auto ads no introduzca anuncios en rutas excluidas. Preferir slots manuales controlados, sin interferir con botones o navegación.
- AdSense desactivado por defecto hasta configurar identificadores reales, consentimiento aplicable y aprobación. No inventar publisher ID, ads.txt ni credenciales. Documentar variables de configuración. No mostrar placeholders que parezcan anuncios reales al público.
- Posibles ubicaciones: tras una sección informativa sustancial, alejadas de CTAs y controles; reservar espacio cuando se habiliten para evitar saltos de diseño. Nunca pedir que se haga clic en anuncios ni bloquear el acceso al estudio.
- Contenido editorial real: manuales, ejemplos, artículos útiles. No publicar páginas de relleno producidas en masa; no existe una cantidad mínima de artículos que garantice aprobación.
- Crear/actualizar privacidad, términos y contacto según comportamiento real. Identificar cookies, proveedores, datos enviados a IA, conservación y eliminación. Revisar LGPD y consentimiento publicitario según regiones aplicables, sin declarar cumplimiento jurídico sin revisión. Confirmar requisitos actuales de Google antes de activar anuncios.
- Si existen costes por uso de IA, distinguir tokens de entrada/salida, generación de medios, almacenamiento, transferencia y cómputo. Determinar quién paga realmente (servidor o clave propia del usuario). No exponer claves en cliente si son del operador. Si el operador paga, evaluar autenticación/cuotas/rate limiting/presupuesto y abuso antes de abrir acceso público. No cambiar el modelo de acceso ni introducir pagos sin aprobación.

## 5. SEO, accesibilidad y rendimiento

- HTML semántico, H1 único, títulos y descripciones pt-BR específicos, canonical según dominio real, Open Graph, favicon y sitemap/robots acordes a rutas públicas. Ejemplo de title: `Estúdio de animação 2D e 3D com IA | [nome real]`.
- Hacer indexable el contenido editorial; no indexar proyectos privados. `noindex` no sustituye controles de acceso.
- Responsive, contraste, foco, teclado, textos alternativos y preferencias de movimiento reducido. No exigir WebGL para leer la landing.
- Carga diferida del editor y del contenido pesado; evitar importar Three.js en la landing sin necesidad. Reservar dimensiones de imágenes y anuncios; usar imágenes optimizadas. Comprobar rendimiento móvil sin sacrificar utilidad.
- Embeds de YouTube y analítica solo con configuración/consentimiento adecuados. No exponer contenido de proyectos, prompts o claves en eventos de analítica.

## 6. Integración editorial y medición

- Mantener tres pilares: divulgação tecnológica; IA na prática; ferramentas e projetos próprios. Proporción de ensayo 50/30/20, no obligación ni dato validado.
- Publicar vídeo largo antes del Short que lo promociona. En YouTube Studio añadirlo como vídeo relacionado si está habilitada esa función. No confiar en enlaces de descripción de Shorts como ruta principal. Incluir URL real de la web en descripción del vídeo largo y en enlaces de perfil cuando estén disponibles.
- CTA sugerido para el Short promocional: `Quer ver como eu fiz essas animações? Assista ao vídeo relacionado.` En vídeo largo: `O link do estúdio está na descrição. Experimente criar seu próprio projeto.` Ajustar a disponibilidad real.
- Enlaces opcionales UTM: `utm_source=youtube&utm_medium=video&utm_campaign=studio_launch`; variar campaña/contenido sin identificar usuarios. No codificar dominio inexistente.
- Si hay sistema de analítica autorizado, medir visitas, clic CTA, apertura efectiva del estudio, creación de proyecto, reutilización de recursos, generación IA, errores y exportación cuando exista. No registrar contenido creativo ni datos personales innecesarios.
- Indicadores: CTA/visitas, apertura/CTA, activación/aperturas, uso recurrente, coste variable por proyecto activo, ingresos publicitarios reales. Margen = ingresos atribuibles menos costes variables; no asumir que AdSense los cubre.
- Comparar Shorts a las 24h, 72h y 7 días: vistas interesadas (engaged views), personas que siguieron viendo, duración media, porcentaje medio visto, suscriptores y preguntas en comentarios. Para vídeos largos, impresiones, CTR por fuente, duración, retención, tráfico al sitio. Los umbrales de retención son hipótesis, nunca reglas oficiales.

## 7. Instrucciones de ejecución y criterios de aceptación

1. Inspeccionar repositorio y escribir/actualizar PROJECT_DESCRIPTION.md.
2. Identificar rutas, componentes compartidos y restricciones. Implementar landing original usando arquitectura existente, sin reescribir el motor del estudio.
3. Configurar monetización opcional aislada, SEO, accesibilidad y contenido de soporte coherente con el producto. No activar servicios externos con credenciales inventadas.
4. Añadir o adaptar pruebas a las herramientas existentes: landing pública, CTA a ruta real, ausencia de script/slots publicitarios dentro del estudio (incluida navegación cliente), configuración sin credenciales, build y flujo esencial no roto. Comprobar móvil y escritorio cuando sea posible.
5. Ejecutar lint, tipos, tests y build según scripts existentes; no declarar éxito sin ejecución. Si algo bloquea las pruebas, reportar comandos y errores reales.
6. Entregar resumen de archivos modificados, decisiones, limitaciones, pasos manuales (AdSense, contenido real, enlaces, consentimiento), y rutas para probar. No desplegar, publicar anuncios ni modificar servicios externos sin autorización explícita.

### Fuentes oficiales a revisar

- Google AdSense, preparación del sitio: https://support.google.com/adsense/answer/7299563
- Google AdSense, políticas y ubicación: https://support.google.com/adsense/answer/23921
- YouTube, vídeo relacionado en Shorts: https://support.google.com/youtube/answer/14075157
- YouTube, títulos y miniaturas: https://support.google.com/youtube/answer/12340300
- Skills de OpenAI: https://developers.openai.com/plugins/concepts/skills
