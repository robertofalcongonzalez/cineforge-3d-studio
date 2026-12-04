# Lanzamiento público — Fase 1

## Especificación acordada

- Alcance autorizado: solo Fase 1. No publicar, crear repositorio, añadir banner,
  modificar assets, preparar Pages ni reescribir el README de portafolio.
- Una demo: Lucas & Pedro · Primer rodaje / El mensaje, sin robot.
- Editor estático: reproducción, cámaras, JSON y edición de tiempos del timeline
  disponibles sin clave. Ninguna petición API al arrancar ni durante la demo.
- Solo BYOK: OpenAI Responses, Gemini generateContent y Claude Messages, con
  adaptadores separados. El usuario indica el modelo disponible en su cuenta.
- Configuración personal exclusivamente en localStorage de este origen; nunca en
  proyectos, exportaciones, servidor, bundles ni registros. Guardar no consume API.
- Las peticiones externas solo se hacen al generar o probar explícitamente.
- El servidor Node pasa a ser un visor estático local, sin generación ni OAuth.
- Mantener contratos JSON existentes y rechazar respuestas inválidas sin alterar
  proyectos. Cancelación, timeout y errores específicos del proveedor.
- Menú Archivo para importar/exportar; Skill de Codex y Exportar vídeo destacados.
- Edición de bloques mediante formulario accesible: inicio, duración y diálogo;
  validar el guion completo antes de aplicar cualquier cambio.

## Plan y tareas previas al código

1. [x] Extraer instrucciones de dirección y añadir adaptadores HTTP por proveedor.
2. [x] Implementar configuración local y validación de respuestas sin backend.
3. [x] Sustituir OAuth en UI por BYOK; demo predeterminada sin llamadas API.
4. [x] Agrupar archivo y añadir edición accesible de bloques del timeline.
5. [x] Retirar autenticación/servidor de generación y actualizar pruebas afectadas.
6. [x] Verificar contratos, tres protocolos simulados, persistencia y aislamiento
       de claves, cancelación, errores, demo sin red y pantallas desktop/móvil.
7. [x] Compilar, inspeccionar capturas, revisar diff y secretos, documentar y commit.

## Fuentes de protocolos

- https://developers.openai.com/api/reference/resources/responses/methods/create
- https://ai.google.dev/api/generate-content
- https://platform.claude.com/docs/en/build-with-claude/structured-outputs
- https://platform.claude.com/docs/en/manage-claude/authentication

Claude requiere la cabecera de acceso directo desde navegador. Su esquema de
salida omite restricciones numéricas/longitudes no soportadas, conservándolas
en descripciones; la validación local aplica el contrato original completo.
El acceso real depende del modelo, permisos, saldo y restricciones del proveedor.
No se usarán credenciales reales en las verificaciones automatizadas.

## Resultado

Fase 1 implementada y verificada. No se ha comenzado la Fase 2 ni se ha
creado/publicado ningún repositorio.

- Build correcto; 42 pruebas Node aprobadas.
- Edge/Playwright: 21 peticiones simuladas entre OpenAI, Gemini y Claude;
  conexión explícita, creación/rediseño de objetos y generación de escenas.
- Guardar y recargar configuración no realiza peticiones. Clave ausente de
  estado público, JSON exportado, ZIP de skill y mensajes de error. Borrar clave
  restaura Modo Demo. No se utilizan credenciales ni cuota reales.
- Demo reproducible sin conexión después de cargar archivos estáticos; edición
  de bloques validada, copia de JSON y persistencia tras recarga.
- Errores de cuota, respuestas incompletas y cancelación conservan el proyecto.
- Regresión: nueve acciones, cuatro entornos, cámaras/orbitado, CRUD/importación,
  ZIP válido, PNG 720×1280, WebM y cancelación; 1536/1280/390 px sin desbordamiento,
  sin errores de JavaScript/consola ni peticiones externas.
- Capturas desktop y móvil inspeccionadas visualmente en working/phase1/.
- Búsqueda de secretos en 66 archivos de texto/configuración, incluidos bundles:
  ninguna coincidencia candidata. En Fase 0 también se revisaron las versiones
  de archivos de los siete commits previos de CineForge, sin claves reales.
- Se retiraron OAuth, almacenamiento de sesiones ChatGPT, la dependencia jose y
  pruebas del proxy sustituidas por cobertura BYOK. El servidor solo sirve los
  archivos estáticos permitidos. Los archivos privados locales anteriores no
  se abrieron ni modificaron.

Evidencia reproducible: phase1-verification.json, tests/byok.test.js,
tests/verify_byok_ui.py y tests/verify_ui.py. Los archivos generados y capturas
permanecen en working/ y dist/, excluidos de Git.

Comandos de verificación:

```text
npm run build
node --test --test-reporter=dot tests/*.test.js
python <webapp-testing>/scripts/with_server.py --server "node tests/fixture-server.mjs" --port 5193 -- python tests/verify_byok_ui.py
python <webapp-testing>/scripts/with_server.py --server "node tests/fixture-server.mjs" --port 5193 -- python tests/verify_ui.py http://127.0.0.1:5193
```

Limitación: la compatibilidad real depende del modelo seleccionado, permisos,
cuota y políticas del proveedor para llamadas desde navegador; no se ha probado
con claves reales. Pendientes, fuera de esta fase: banner y .env* en gitignore,
empaquetado de Pages, repositorio nuevo, despliegue y README de portafolio.
