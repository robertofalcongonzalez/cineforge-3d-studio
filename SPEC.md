# CineForge 3D Studio

> Dirección vigente para la versión pública: [PUBLIC-LAUNCH-PHASE-1.md](./PUBLIC-LAUNCH-PHASE-1.md).
> La Fase 1 sustituye el backend de generación y el inicio de sesión ChatGPT por
> BYOK directo desde navegador. Banner y limpieza de exclusiones: [PUBLIC-LAUNCH-PHASE-2.md](./PUBLIC-LAUNCH-PHASE-2.md). Las secciones originales siguientes documentan
> la implementación local previa.
> Build y publicación Pages: [PUBLIC-LAUNCH-PHASE-3.md](./PUBLIC-LAUNCH-PHASE-3.md).
> Portafolio y documentación de uso: [README.md](./README.md) y [PUBLIC-LAUNCH-PHASE-4.md](./PUBLIC-LAUNCH-PHASE-4.md).

## Solicitud y decisiones

Implementar el documento `instrucciones_para_codex_cineforge_3d_studio.md` del usuario como aplicación local, reutilizando el lenguaje visual y el trabajo de Lucas/Pedro y las texturas pintadas. La integración Context Engine disponible corresponde a `demo`, no a este directorio; no se usa para marketing.

Aplicación HTML + Tailwind compilado + Three.js r128 y OrbitControls según el documento. La ampliación de IA directa está descrita en AI-IMPLEMENTATION.md: servidor local OpenAI, clave personal en memoria, programas visuales declarativos para recursos y escenarios. Se conserva explícitamente el modo local de reglas sin llamadas externas y la importación de JSON de Codex.

Personajes ilustrados 2D por defecto, conservando Lucas/Pedro; opción de rig volumétrico 3D y accesorios parametrizados para satisfacer ambos modos del documento. Texturas Canvas y sombras suaves en dioramas studio/meadow/night/desert. Los nuevos módulos derivan del actor y las texturas anteriores sin modificar los Shorts entregados.

## Aceptación

- Proyectos persistentes localmente: crear/cambiar, renombrar, exportar/importar JSON validado.
- Personajes y objetos por nombre/descripción, lista, vista previa y añadir a escena; colores/ropa/armadura/capa/gafas/sombrero/casco/corona; móvil/pala/cofre/mesa/espada/caja.
- Escenas: crear/duplicar/seleccionar, entorno/duración, instancias con X/Y/Z/RotY editables y eliminación. Assets e instancias conservan IDs estables.
- Visor real Three.js, reproducción/pausa/stop/scrub, subtítulos, cámara director/libre con OrbitControls y encuadre de recurso en preview.
- Motor fijo: VisualEngine, ActingLibrary, CameraDirector, PromptCompiler; nueve acciones y cuatro movimientos especificados. Evaluación absoluta determinista, sin acumular desplazamientos al buscar tiempos. Objetos sujetos a mano y reiniciados correctamente entre escenas.
- IR editable, copiar/importar y validar sin ejecutar JavaScript ni aceptar actores/objetos desconocidos, tiempos inválidos o campos ajenos al contrato. Los errores no destruyen el guion anterior.
- Skill de dirección con esquema y ejemplos; exportar ZIP utilizable con SKILL.md/esquema/ejemplo/contexto del proyecto. Producciones futuras generan JSON y reutilizan el motor.
- Exportar PNG y vídeo WebM de la escena desde el navegador (sin voces sintetizadas ni MP4 implícitos); cancelar captura devuelve controles. No publicar ni apagar PC.
- Pruebas de contrato/compilador/animación y pruebas Playwright de flujos reales, persistencia, importación, preview, timeline, exportaciones, consola y tamaños de pantalla. Inspección visual. Commit local exclusivo del trabajo.

## Plan y tareas previas a código

1. [x] Preparar dependencias fijas y estructura modular con ejemplos/contrato.
2. [x] Implementar modelos de proyecto, validadores y compilación local con diagnósticos.
3. [x] Adaptar actor ilustrado y texturas, generar rigs/props/dioramas y actuación/cámara puras.
4. [x] Construir interfaz y persistencia, importación/exportación y ZIP de skill.
5. [x] Escribir skill y guía; verificar motor y UI; corregir hallazgos visuales.
6. [x] Guardar evidencia, abrir el estudio y realizar commit sin push.


## Resultado verificado

- Diez pruebas de Node aprobadas: contrato estricto, compilador (acentos, decimales, diálogo y actores desconocidos), caminar sin deriva, sujeción persistente, excavación, cámara y metadatos.
- Playwright en Edge: nueve acciones, seis tipos de prop y cuatro dioramas renderizados; personajes ilustrados y volumétricos; OrbitControls; crear/renombrar/cambiar proyectos y conservarlos tras recarga; duplicar escenas sin compartir transformaciones; coordenadas y retirada de instancias; JSON inválido conserva el guion anterior.
- PNG de 720x1280, proyecto JSON reimportado como copia, ZIP con CRC correcto y skill/esquema/contexto, WebM y cancelación de grabación verificados.
- Igualdad PNG al buscar tiempos en distinto orden, manos/props registrados dentro de 1e-6, anchuras 1536/1280/390 sin desbordamiento y formato real del monitor comprobado.
- Cero errores de JavaScript/consola y cero peticiones remotas. Capturas inspeccionadas en working/; evidencia resumida en verification.json. Skill validada con quick_validate.py.
- Correcciones de la revisión: retorno de preview sin perder la vista libre, compatibilidad de liberación de Object3D con r128, separación del color de ropa/pelo, cámara que respeta el formato y parser que distingue mirar a cámara de dirigir la cámara.

La versión procedural local conserva su vocabulario de reglas. La generación OpenAI interpreta lenguaje natural y dibuja programas visuales validados; necesita una clave del usuario. Su prueba automatizada usa transporte simulado, sin afirmar una llamada real. El WebM de la escena activa se graba en tiempo real y sin audio; la tasa efectiva depende del equipo. No hay montaje automático de todas las escenas ni instalación global de la skill. El motor reutilizable y la importación de ScriptIR permiten producir vídeos siguientes sin regenerar el renderer.
