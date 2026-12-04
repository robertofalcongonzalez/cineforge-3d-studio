# CineForge 3D Studio

Public homepage source: [pt-BR landing](./sites/adsense-root/index.html).
The landing includes a textual tutorial, FAQ and legal pages, with advertising
disabled. See [verified project description](./docs/PROJECT_DESCRIPTION.md) and
[landing implementation and checks](./docs/landing-plan.md).

**Direct a 3D scene from text, refine its timeline, and play it in your browser.**

CineForge is a Three.js previs and scene-direction tool built around validated JSON. It combines illustrated characters and procedural 3D sets with timed acting, a director camera, and an editable script. Try the included scene immediately, or connect your own AI provider to generate characters, props, and scene plans.

**[Open the live demo](https://cineforge-studio.robertofalcon-social.chatgpt.site/)** · [Source code](https://github.com/robertofalcongonzalez/cineforge-3d-studio) · [Build & deployment](https://github.com/robertofalcongonzalez/cineforge-3d-studio/actions/workflows/deploy.yml)

[![CineForge Demo](./docs/demo.gif)](https://cineforge-studio.robertofalcon-social.chatgpt.site/)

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

The selected provider configuration is stored only in `localStorage` for this browser and the isolated editor origin. Advertising scripts are confined to the separate [project homepage](https://robertofalcongonzalez.github.io/). The old editor address removes its saved BYOK configuration and offers individual project downloads for import into the new editor; enter API keys again there. API calls go directly from the browser to the chosen provider. Stored API configuration is excluded from project JSON and skill ZIP exports. Provider billing, model access, quota, and browser-request permissions apply. Claude accounts must permit direct browser requests.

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

The stack uses JavaScript ES modules, Three.js r128, esbuild, and locally compiled Tailwind CSS. The editor runs as a static application on its own Sites origin, separated from the advertising homepage on GitHub Pages; the optional local Node server only serves preview files.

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
npm run verify:pages
```

The build preserves local preview bundles in `dist/`, produces the full isolated editor in `dist/editor/`, and prepares the old-address migration page in `dist/pages/`. The public package contains only HTML, JavaScript, CSS, `.nojekyll`, and the five downloadable skill files. Relative paths support the repository subpath on Pages.

The [isolated editor deployment guide](./sites/isolated-studio/README.md) preserves the existing Site identity. The [deployment workflow](./.github/workflows/deploy.yml) for the old GitHub Pages address runs on every push to `main` and can also be started manually. It installs dependencies, runs tests, builds and checks the package, then deploys it in a separate job. No AI-provider key is needed in GitHub Actions.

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
