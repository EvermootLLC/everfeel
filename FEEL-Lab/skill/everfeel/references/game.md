# Game connections

### What the game supplies

Use `node "SKILL/scripts/everfeel.mjs" describe <key>` for the role list. You can also pass role values under `game` when calling createEverFeel. Supply a visual target and any HUD element the chosen preset uses. Load assets before binding their references.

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

