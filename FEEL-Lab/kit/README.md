# EverFeel for Three.js

> **No permanent objects or gameplay changes without the player’s explicit permission.** EverFeel adapts to the game’s existing art and sound. Temporary effects must clean up and leave gameplay unchanged. If a proposed change goes further, the agent must explain it and ask first.

Give your coding assistant the `everfeel` folder and one specific moment in your game. For example, ask it to do the following.

> Read everfeel/README.md. Give hard landings a quick squash, a dust burst and a quiet thump. Scale them by landing speed. Keep my movement and collision rules intact. Save an editable preset, hook it into the game and verify one landing produces one cue.

**Start with your timeline.** The editor puts the sequence you exported in `current.everfeel.json`. The ready-made kit starts with Impact burst. A second example pairs `landing.recipe.json` with its compiled `landing.everfeel.json`. Preserve source files when revising. For a later edit you only need to replace the preset or re-export the single script.

**Working in chat?** In EverFeel choose **AI kit → Chat only**, describe the event, copy the prompt and send it to your assistant. Check the prompt before sharing any private preset text. Paste its reply into the same panel. Open it in the timeline and play it. Save or export your edits from Presets. The editor stays offline. Nothing is sent automatically.

## Generate adapters for your game

All 205 effects have runtime implementations. The 71 marked `game` use adapters that translate a game’s actual objects, callbacks and assets into the effect inputs. The other 134 use the regular player inputs. The kit includes both sets.

**From EverFeel** open **AI kit → Inspect game files**, select relevant JS, TS or HTML source files, then review the suggested bindings. Download the kit or script while the panel is open. Source text stays in the browser. Only the reviewed variable paths, runtime and timeline are included in the export. The copied coding prompt also includes the binding paths. The script carries its profile in `EverFeel.profile`.

**From a coding assistant** inspect the game entry point, rendering setup, HUD and actor code. Substitute your game’s source directory for `src`. The generator writes a new module. Keep it beside runtime.mjs.

```sh
node everfeel/cli.mjs inspect src
node everfeel/cli.mjs generate src everfeel/connected.mjs
```

The inspector reads local source as text. It looks for declarations, constructor types, conventional names and event strings. It skips dependencies, hidden directories, generated bundles and oversized files. Inspect up to 256 files of 1.5 MB each and 8 MB total. Review the reported candidates and skipped files. It cannot prove lexical scope, asset readiness, or what an event means. Check results against the real code before connecting. A player selected per hit can be passed to `play` even if the scanner reports a missing target.

When names need correction, save just the returned `profile` object as a JSON file. Supply the updated file as a third argument to generate. Bindings use property paths on an explicit object passed by the game. Routes override a binding for a single effect. Here, only the launch effect uses a different mesh.

```json
{
  "version": 1,
  "bindings": {
    "scene": "world", "camera": "view", "renderer": "gl",
    "target": "hero.mesh", "element": "scoreLabel", "destination": "flag"
  },
  "routes": { "launch-body": { "target": "hero.ribbon" } }
}
```

```sh
node everfeel/cli.mjs generate src everfeel/connected.mjs my-profile.json
```

```js
import { connect } from './everfeel/connected.mjs'
import preset from './everfeel/current.everfeel.json'
const fx = connect({ world, view, gl, hero, scoreLabel, flag })
fx.bind('landing', preset)
// After a confirmed event, use fx.play('landing', { eventId }).
// Use fx.render(deltaSeconds) for the main frame and fx.dispose() on teardown.
```

If you inspected files in the editor, use the included `game-adapters.mjs` in place of `connected.mjs`. The module exports the required scope names as `inputs`, each effect’s role paths as `connections`, and a `createAdapters(scope)` factory for existing players. A null path means the input may be supplied at playback or use the fallback described below. Use `connect(scope)` for a new player. A blank profile accepts canonical names such as `scene`, `camera` and `renderer`. For one-file games call `EverFeel(THREE).connectGame(EverFeel.profile, scope)`. The profile never executes game source.

### What the game supplies

Use `node everfeel/cli.mjs describe <key>` for the role list. You can also pass role values under `game` when calling createEverFeel. Supply a visual target and any HUD element the chosen preset uses. Load assets before binding their references.

| Effects | Connection and behavior |
|---|---|
| Animation | Pass ordered AnimationClips or AnimationActions in `actions`. The runtime samples a private mixer on the target. It can use the model’s animations, then procedural movement. Order the first two clips for the intended crossfade. |
| Camera, clocks and transforms | Use `secondCamera`, `destination` and `carrier` for authored motion. Defaults are relative offsets. Pause, freeze and slow motion sample the presentation pose while game input and clocks continue. |
| Events, loops and pauses | Pass up to three Object3D values in `targets` and optional callbacks in `receivers`. A callback may return a stoppable handle. `onCue` and the scene's `everfeel` event receive local notifications. Sequence timing follows the clip, with A completing at 45% in Wait for completion. Use a custom adapter to await an external promise. |
| Physics and objects | `bodies` can hold visual fragments. `probe` can be a separate test mesh. Collision gates use bounding boxes and launch effects use local motion. Removal, layers and spawning are temporary visual changes. Authority over the physics engine, inventory and object lifetime stays with the host. |
| Materials and scenes | Supply `alternateMaterial`, `sprite`, `atlas`, `alternateMap` or a prepared Object3D `layer`. Fallbacks include copper, a generated pattern and a copy of the visual target. Loading mounts an existing layer for the draw. It does not fetch levels or destroy assets. |
| HUD and video | Route `element` to a dedicated HUD node and `overlay` to a positioned container. Text and styles are restored on stop. The video player uses a muted copy of a supplied video source or an embedded silent sample. |
| Haptics | A visual meter and pulse notifications work without vibration. Supply `haptics(amplitude, milliseconds)` for a device bridge. Only pass `haptics: true` after the player opts into browser vibration. Hardware and browser support vary. |

### Adaptive response

Keep the original version 1 clip fields. An optional `response` object works on both recipes and compiled clips. Durations start at 1 ms. Use stable event identity and a visible contact or threshold crossing. A normal game can stay with the defaults.

```json
{
  "name": "Piston contact",
  "clips": [
    {"effect":"height-spring","at":0,"duration":360,"value":36,
      "response":{"channel":"chassis","priority":70,"curve":"ease-out","ceiling":0.8,
        "spring":{"frequency":4,"damping":0.55,"limit":0.3}}},
    {"effect":"particle-burst","at":0,"duration":320,"value":35,
      "response":{"threshold":0.6,"range":20,"channel":"debris","cooldown":90}}
  ]
}
```

- `priority` is an integer from 0 to 100. The player prefers higher priorities, then higher input strengths under load. The default active run limit is 12. A low-priority rumble can be dropped to keep a quiet warning. Inspect rejected cues.
- `cooldown` and `gap` use 0–60000 ms. Set `repeat` to 0–32 extra plays. Use `reverse` to reverse the response curve. A recent discrete cue can cross a short frame gap once. A stale cue must stay silent. The game owns all actual rewards.
- Call `fx.play(name, {eventId, target, intensity, position, channel})` with intensity from 0 to 1. `range` uses world units, zero disables attenuation. Pass `distance` to override the distance to the listener. After falloff, `threshold` gates the layer, `curve` shapes the result and `ceiling` scales it. Choose linear, smooth, ease-in or ease-out. Threshold and ceiling use 0 to 1.
- A `wait` name anchors clip start to a confirmed signal. Save the handle returned by play and call `if (run) run.signal('apex')` when the game reaches the apex. Alternatively use `fx.signal('apex', {eventId})`. A timeout skips an unresolved gate after 5000 ms by default. Use `timeout` from 1 to 60000 ms. Call `run.stop()` on interruption. Use one handle per action and never stall input.
- `spring` uses frequency 0.1–30 Hz, damping 0–2 and a travel limit 0.01–5. A retrigger on the same target, effect and channel carries the current velocity forward. Use a compatible spring or transform, or read `frame.spring` and `frame.velocity` in a custom adapter. Apply it to the visual part only.
- `fx.setChannel('debris', {discover:'nearby'})` selects up to 64 scene objects by name or `userData.everfeel` tag for target, material and world responses. Use `fx.discoverTargets('nearby')` to check matches first. Each channel can select a particular camera, target or element. Use separate names for each recipient. A built-in audio channel accepts `{gain:0.6, muted:false, maxVoices:4, duck:'ambience', duckGain:0.3}`. Respect the host mixer for custom sounds.
- Use `createMeter({initial:1,threshold:0.25})` for a normalized display. Pass the confirmed value, elapsed seconds and current preferences to `meter.update(value, dt, {enabled,reducedMotion})`. Read value, trail, low, crossed and edge. Call reset on reuse. Use `createAudioSignal(analyser,{fromHz:40,toHz:180})` on an existing Web Audio analyzer. Sample the returned function with `(dt,{enabled,muted})` to read level and pulse. Route these values to presentation only.

### Live inspection

Import `attachInspector` and `gameDirector` from the runtime module or read them from `EverFeel(THREE)`. After binding, enable the overlay only in a development session. For example, use `const tools = attachInspector(fx, {style:'realistic'})`. Press **I** to open. Apply changes, play the action again, solo a layer, export JSON and revert. Closing clears temporary solo. Dispose the tools before the player. Open the saved preset in Studio. To keep an edit in a game, replace that event's preset in the source plan, preview and regenerate.

`fx.inspect()` exposes a rolling 200-record history. `gameDirector(fx, {style:'toony', expected:['land','pickup']}).report()` returns coverage, suppressed actions, art-specific suggestions and an editable candidate. `.stress()` tests scheduling and each preset in isolation with inert adapters. Use a real replay to judge visual results and responsiveness. The tools never send game data anywhere.

## Choose a game integration

### One HTML file

Use **Download script** or take `standalone.js` from the kit. Load it once with `<script src="./everfeel/standalone.js"></script>` before the game code, or paste its contents into a script tag for a self-contained file. Pass the game's existing Three.js namespace. This version already contains the exported preset.

```js
const { createEverFeel, compile, validate, requirements, catalog } = EverFeel(THREE)
const preset = EverFeel.preset
```

### Existing module project

Place this directory beside the game source. Keep the game's existing `three` dependency. With a bundler that imports JSON, use these lines. Adjust relative paths to your source tree.

```js
import { createEverFeel } from './everfeel/runtime.mjs'
import preset from './everfeel/current.everfeel.json'
```

For native modules, resolve `three` with the project's import map and load the preset using the game's JSON loader. The runtime is tested with Three.js 0.186.1 and WebGL 2. No second renderer, scene or animation loop is required.

### Connect either version to the game

Use an event name from the host game. This example assumes a landing cue. Call each part from the indicated place in your game.

```js
// After creating the scene, camera and renderer
const fx = createEverFeel({ scene, camera, renderer })
fx.bind('player.landed', preset)

// Inside an existing start button or audio-enable gesture
function enableEffectsAudio() { return fx.unlockAudio() }

// On an accepted landing, once per event
function onLanded(player, event) {
  fx.play('player.landed', {
    target: player.visual,
    eventId: JSON.stringify([event.worldId, player.id, event.id]),
    intensity: Math.min(1, Math.abs(event.speed) / 12),
    unit: 0.5
  })
}

// After simulation and camera updates, replace the main renderer.render call
function drawGame(deltaSeconds) { fx.render(deltaSeconds) }

// On scene teardown
function leaveScene() { fx.dispose() }
```

Use a visual child with automatic matrices for `target`. Set `unit` to scale offsets, particle sizes and light reach in game units. Pass optional `position` in world coordinates for emitters detached from the target. Set `intensity` between 0 and 1. It scales continuous strengths and audio volume. At zero playback is skipped. Choices and thresholds may respond differently.

The player remembers the last 512 event keys per instance. Supply a fresh ID for each new event. By default 12 sequences may overlap, with the oldest stopped first. Choose `maxActive` when creating the player. Playback returns a handle with `stop()` or false when suppressed. Use `fx.stop()` for all runs, `fx.setEnabled(false)` for bypass, `fx.setMuted(true)` for sound and `fx.setReducedMotion(true)` for motion. Reduced motion defaults to the system setting at creation. Forward later preference changes. Call `fx.dispose()` before discarding a scene.

## Author and verify

Run in the project root with Node.js. The CLI and optional local tools have no package dependencies.

```sh
node everfeel/cli.mjs search --direct camera
node everfeel/cli.mjs describe sound-hit
node everfeel/cli.mjs compile everfeel/landing.recipe.json my-landing.everfeel.json
node everfeel/cli.mjs validate my-landing.everfeel.json
node everfeel/cli.mjs validate everfeel/current.everfeel.json
```

Compile writes to a new file or prints the preset when the output path is omitted. Use `-` to read JSON from standard input. Errors identify the clip and return a nonzero exit code. JavaScript tools can import `catalog`, `search`, `describe`, `compile`, `validate` and `requirements` directly from `author.mjs`.

Recipes use a name of 1–64 characters and up to 512 clips. Each clip names an `effect` key or numeric ID. Optional fields are `at` (default zero), `duration`, `value`, `ease`, `muted` `text` and `response`. All times are integer milliseconds, with a minimum duration of 1 and maximum sequence length of 600000. Omit `length` to use the latest end time. Describe a key for its control bounds, choice strings, defaults and text support. Text is limited to 48 characters. Ease defaults to Linear. Other curves are Ease in, Ease out, Ease in-out, Quick rise and Pulse unless the effect is linear only. The compiler converts choices to indexes, keys to IDs and `at` to `start`. The editor opens the resulting version 1 JSON.

## Match the game to the effects

Use an existing game color token for `accentColor` at creation or override it per play. Accepts a numeric RGB value or a six-digit sRGB string such as `#498fb5`. This replaces the sample palette on point-light, particle-burst, surface-glow, flicker, color-spring, floating-text and element foreground, border and glow accents. An explicit foreground color holds steady for the cue. Omit it to keep the sample defaults. Other effects such as background fills, filters, sprite adapters, rich typography and fountain particles can have their own colors. Check the result and supply a host adapter or omit a mismatched effect. Use a suitable host material or emitter for realistic surfaces. Respect existing color management and UI contrast.


All 205 effects have stable IDs. Use `requirements(preset)` or CLI validation to check active keys by mode. The editor demonstrates some effects with sample objects and audio. Tune their scale and appearance against the real game.

| Mode | Host connection |
|---|---|
| target | Pass an Object3D as `target`. The runtime restores its pose after drawing. |
| material | Pass a mesh or group with compatible color or emissive materials. Shared materials also affect other visible users during the draw. Clone them on the intended model if needed. |
| world | Supply a target or world position. Temporary lights and emitters belong to EverFeel. |
| camera | Use the game camera. Field of view needs perspective. Orthographic zoom needs an orthographic camera. |
| sound | Unlock from user input. The included effects use synthesized sounds and their own mix. Optionally supply an existing Web Audio gain node as `audioBus`. |
| post | Requires a direct WebGLRenderer draw to the main canvas. Use an adapter for a custom compositor, render targets or XR. Without native post clips, `fx.render(seconds, () => composer.render())` wraps your existing draw. |
| element | Pass a real HUD element as `element` to play. The runtime uses cancellable Web Animations. Choose an element with the relevant CSS, e.g. a positioned element for anchor changes. |
| overlay | Pass a positioned HTML container over the game as `overlay` at creation. Optional play context `text` supplies a fallback label. |
| game | Automatic adapters use the profile, `game` bindings or playback context. |

### Override an automatic adapter

Custom handlers take priority over the automatic adapters. Presets contain data only. If a game already owns the blend between two running Three.js AnimationActions, it can override **Crossfade** this way.

```js
const fx = createEverFeel({
  scene, camera, renderer,
  adapters: {
    crossfade({ context, clip }) {
      const { idle, hop } = context.actions
      const before = [idle.getEffectiveWeight(), hop.getEffectiveWeight()]
      return {
        draw({ m }) {
          idle.setEffectiveWeight(1 - m)
          hop.setEffectiveWeight(m)
          context.mixer.update(0)
        },
        dispose() {
          idle.setEffectiveWeight(before[0])
          hop.setEffectiveWeight(before[1])
          context.mixer.update(0)
        }
      }
    }
  }
})
// Supply { target, actions: { idle, hop }, mixer, eventId } when playing.
// Start both actions in the host before blending.
```

A factory receives `{clip, effect, context, scene, camera, reducedMotion}` once when a clip starts. Use the factory for one-shot cues. The optional draw function receives normalized progress `t`, eased progress `u`, scaled strength `power`, smoothed strength `m`, an envelope `env`, seconds `age`, and motion preference `reduce`. Dispose runs on completion, stopping or eviction. Frames that skip an entire clip do not fire it late. Use adapters to present confirmed game state. Keep scoring, spawning, physics, input, scene loading and network authority in the game.

## Optional local assistant tools

The project prompt and CLI work without configuring an assistant. The six local MCP tools accept JSON and return data. They neither write to your project nor make network requests.

| Tool | Input |
|---|---|
| everfeel_search | Optional query string and direct boolean |
| everfeel_describe | key |
| everfeel_compile | recipe object |
| everfeel_validate | preset object |
| everfeel_inspect_game | source string containing relevant game code |
| everfeel_generate_adapters | profile object with bindings and optional routes. Save the returned code beside runtime.mjs. |

In the assistant's local server settings, name the connection `everfeel`, select the stdio transport and set the command to `node`. Use the absolute path to `everfeel/mcp.mjs` as its only argument. The assistant needs access to the game project to change its files.
