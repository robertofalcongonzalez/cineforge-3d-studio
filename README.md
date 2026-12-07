# CineForge 3D Studio


**Direct a 3D scene from text, refine its timeline, and play it in your browser.**

CineForge is a Three.js previs and scene-direction tool built around validated JSON. It combines illustrated characters and procedural 3D sets with timed acting, a director camera, and an editable script. Try the included scene immediately, or connect your own AI provider to generate characters, props, and scene plans.

**Live studio: hosted on AWS (see [deployment](./docs/aws-studio.md))** · [Source code](https://github.com/robertofalcongonzalez/cineforge-3d-studio) · [Build & deployment](https://github.com/robertofalcongonzalez/cineforge-3d-studio/actions/workflows/deploy.yml)

[![CineForge Demo](./docs/demo.gif)](./docs/aws-studio.md)

*A real Demo-mode capture: directed scene playback, free-camera orbit, and timeline editing. [Static preview](./docs/demo.png).*

## Try Demo mode — no API key

1. Open the live demo. **Lucas & Pedro · Primer rodaje** loads with the seven-second scene **El mensaje**.
2. Press Play, scrub the timeline, or switch between **Director** and **Libre** cameras. The free camera supports orbit controls.
3. Click a timeline block to change its start, duration, or dialogue. The complete script is validated before the edit is applied.
4. Inspect or copy **Guion estructurado**, edit its JSON, and choose **Validar y aplicar**. **Importar JSON** also validates imported scripts.
5. Use **Archivo** to import/export projects, **Skill de Codex** to download the agent package, or **Exportar vídeo** to record the active scene.

Playback, editing, JSON, and exports work without a key or AI requests. The local text interpreter recognizes the supported acting/camera vocabulary; broader natural-language generation is available in Studio BYOK mode. Projects are stored in this browser's `localStorage`; export JSON to keep a portable copy.

## Studio mode — bring your own key

1. Open **API Key** and select **OpenAI**, **Gemini**, or **Claude**.
2. Enter your provider's API key and the exact ID of a model available to your account that supports structured JSON output.
3. Choose an output-token limit and select **Guardar conexión**. Saving and reloading configuration do not call the provider.
4. Use **Estudio BYOK** to create or redesign assets and direct scenes from text. **Probar conexión** makes an explicit API request and consumes provider quota.
5. Select **Borrar clave** to remove the saved configuration and return to Demo mode.

In the hosted studio you sign in with Google and save your provider key once; it is stored encrypted with AWS KMS on the server and never returns to the browser. The session is an HttpOnly cookie, so page scripts (including the side ads) cannot read it. The local preview (`npm start`) keeps browser-only BYOK with no ads.

## Architecture

```mermaid
flowchart LR
    Text["Direction text"] --> Local["Deterministic local parser"]
    Text --> AI["BYOK provider adapter"]
    JSON["Imported or edited JSON"] --> Validate["Contract validation"]
    Local --> Validate
    AI --> Validate
    Validate --> Engine["Three.js scene, acting and camera"]
    Engine --> Exports["Editor playback and exports"]
```

The local parser produces ScriptIR from a fixed vocabulary. AI adapters translate each provider's protocol into shared JSON scene/asset contracts; AI interpretation itself is model-dependent. The renderer consumes validated data rather than executing generated JavaScript. Acting and director-camera states are evaluated at an absolute scene time, allowing scrubbing and replay without accumulating motion from previous frames.

| Component | Responsibility |
| --- | --- |
| [Local parser](./src/compiler.js) | Known text commands to ScriptIR; nine acting actions and four camera movements. |
| [Provider adapters](./src/ai-providers.js) | OpenAI Responses, Gemini generateContent, and Claude Messages; normalized results, cancellation, and errors. |
| [Scene contracts](./src/contract.js) and [AI contracts](./src/ai-contract.js) | Validate timing, resource references, scene plans, and generated visual programs before applying changes. |
| [Three.js engine](./src/engine.js), [acting](./src/acting.js), and [camera](./src/camera.js) | Procedural scene construction, animation, director playback, and free-camera inspection. |
| [Exports](./src/exports.js) | Project JSON, agent-skill ZIP, PNG frames, and WebM recordings. |

The stack uses JavaScript ES modules, Three.js r128, esbuild, and locally compiled Tailwind CSS. The hosted studio is a static site on S3 + CloudFront with a small Lambda API on the same domain (Cognito Google sign-in, DynamoDB, KMS).

## Work with Codex

**Skill de Codex** exports a ZIP containing the [direction skill](./.codex/skills/cineforge-director/SKILL.md), JSON schemas, an example, and the current project/scene context.

Extract the package into a workspace and ask Codex to use the skill with the included project. The agent produces ScriptIR using existing resource names, actions, and scene IDs. Paste the result into **Guion estructurado** and validate/apply it in CineForge. The fixed engine supplies geometry, acting, and camera behavior across productions.

## Run locally

Requires Node.js 22 and npm.

```sh
git clone https://github.com/robertofalcongonzalez/cineforge-3d-studio.git
cd cineforge-3d-studio
npm ci
npm run build
npm start
```

Open [the local preview](http://127.0.0.1:5192/). Serve the app over HTTP rather than opening `index.html` directly. BYOK requests still go directly to the provider when using the local preview.

## Build and deploy

```sh
npm test
npm run build
npm run verify:site
```

The build writes the local preview bundles to `dist/`, the publishable studio to `dist/site/` (checked by `npm run verify:site`), and the Lambda bundle to `dist/backend/`.

See the [AWS deployment guide](./docs/aws-studio.md). The [workflow](./.github/workflows/deploy.yml) runs tests on every push and, once the AWS variables are set, deploys the studio and API from `main` with GitHub OIDC. No AWS or AI-provider key is stored in GitHub.

The current suite includes 48 Node tests covering scene contracts, animation, provider adapters, and publication checks. Browser verification covers desktop/mobile layouts, the Pages subpath, playback, editing, imports, and exports. Provider responses in automated tests are simulated; live model behavior depends on the selected service.

## Scope and export formats

- Characters can be illustrated 2D figures within the 3D scene or articulated volumetric rigs. Generated assets use procedural shapes and materials.
- Acting uses the engine's supported actions; arbitrary mesh generation or an unlimited animation vocabulary is outside its current scope.
- PNG and WebM exports include active dialogue subtitles. WebM records the active scene in real time, without audio, at a nominal 30 fps in 16:9 or 9:16. Keep the tab active during capture.
- Local projects are scoped to the browser and origin. Import/export JSON to move work between browsers or devices.

## Community

Follow the creator's videos and updates on [YouTube](https://www.youtube.com/channel/UCEv6q5qtiFsw7xiVrvfkUMQ), [Facebook](https://www.facebook.com/profile.php?id=61596817665699), and [TikTok](https://www.tiktok.com/@ptecnol).

## Resumen en español

CineForge es un estudio de previsualización y dirección 3D en el navegador. El Modo Demo permite reproducir y editar la escena de Lucas y Pedro sin clave; el Modo Estudio BYOK genera personajes, objetos y escenas mediante tu API de OpenAI, Gemini o Claude. El motor interpreta JSON validado, permite editar el timeline y exporta proyectos, skills para Codex, fotogramas PNG y vídeo WebM sin audio.

Consulta el [contrato de escenas](./src/contract.js), los [esquemas de IA](./src/ai-contract.js) y el [workflow de despliegue](./.github/workflows/deploy.yml) para más detalles técnicos.
