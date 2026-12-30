# Working in a game project

Follow the [player permission rule](../SKILL.md#player-permission) throughout inspection, integration, comparison and testing. A winning comparison does not authorize new game content or changes to gameplay.

Paths in commands are relative to the game's working directory. Use a dedicated output folder inside it. Choose the treatment using the [art direction guide](direction.md). This example assumes a soft, illustrated character, a matching synthetic footfall and a desktop budget with three layers available. The example below assumes the game calls its objects world, cam, gl and player. Substitute actual objects and confirmed event names.

## Editable plan

```json
{
  "output": "src/everfeel",
  "format": "module",
  "profile": {
    "bindings": { "scene": "world", "camera": "cam", "renderer": "gl" },
    "routes": {}
  },
  "events": {
    "hero.land.static": {
      "name": "Landing status",
      "clips": [{ "effect": "text-color", "duration": 350, "value": 20 }]
    },
    "hero.land": {
      "name": "Landing",
      "clips": [
        { "effect": "squash-and-stretch", "duration": 290, "value": 35 },
        { "effect": "particle-burst", "duration": 440, "value": 19 },
        { "effect": "sound-hit", "duration": 240, "value": "Thump" }
      ]
    }
  }
}
```

Event values can be recipes, full EverFeel v1 presets or the string `"@current"` for the bundled timeline. Times are integer milliseconds. Optional fields include `at`, `ease`, `muted` and supported `text`. Omit length to end after the last clip. Use clip durations of 1–600000 ms. For a fast attack, use a quick rise and match recovery to the animation. Check choices with describe. Review suggested bindings against the actual project, especially any exported profile originating in another game. You can also use canonical keys such as scene, camera and renderer in scope with an empty profile.

Run `node "SKILL/scripts/everfeel.mjs" preview everfeel.plan.json` from the game root. It validates the plan without writing, lists changed files, warns about conflicts and suggests the next command. Check each role in `reviewAtRuntime`. Roles without an explicit binding may already come from canonical names, per-play data or a fallback. Check those in the live game. Inspect lists intact generated files separately under `generated` so they do not influence host detection.

Run prepare and verify with the same plan path from the game root. Generated files include the executable event list, compiled preset JSON and a file manifest. Modify recipes in the plan, then regenerate with prepare and `--update`. If local edits conflict, reconcile them before changing the output. The tool does not delete stale files. Keep the editable plan and test with the project.

## Wire it into the host

```js
import { startFeedback } from './everfeel/feedback.mjs'
const fx = startFeedback({ world, cam, gl }, { muted: settings.muted })
// Run from the game's audio enable gesture.
function enableAudio() { return fx.unlockAudio() }

// Insert at the accepted landing transition after state updates.
const presented = new Set()
function presentLanding(player, event) {
  const eventId = JSON.stringify([event.worldId, player.id, 'land', event.id])
  if (presented.has(eventId)) return
  presented.add(eventId)
  if (presented.size > 512) presented.delete(presented.values().next().value)
  if (settings.reducedMotion) {
    if (player.statusLabel) fx.play('hero.land.static', { eventId, element: player.statusLabel, accentColor: palette.status })
    return
  }
  fx.play('hero.land', {
    target: player.visual,
    position: event.contactPoint,
    accentColor: palette.landing,
    eventId,
    intensity: Math.min(1, Math.abs(event.impactSpeed) / 12),
    unit: 0.5
  })
}

// Use nonnegative seconds. When deriving deltas from frame timestamps,
// initialize the first frame to zero to avoid mixing clock origins.
function draw(deltaSeconds) { fx.render(Math.max(0, deltaSeconds)) }
function leaveScene() { fx.dispose() }
```

Replace palette.landing with the game's sRGB token and event.contactPoint with an actual world point. Drop any layer that does not fit. For example, in a grounded game use the landing recommendation on a loose gear visual with a surface-specific host footstep. Skip synthetic sounds, elastic body motion and graphic rings there. For a static variant, bind the recipe from `recommend landing --style realistic --reduced-motion --mute` as `hero.land.static`. Choose only one event per confirmed landing. Pass the existing secondary status label as `element` and its legible foreground token as `accentColor` for the static variant. If the label is absent, rely on the existing grounded indication. Use an effective reducedMotion setting that includes the system preference. Prefer the host’s confirmed event stream or high-water marks to the bounded recent-ID example when handling historical replays.

Use the player's actual scene scale. `unit` scales offsets, lights and emitters. `position` can anchor emitters in world space. Pass an HTML `element` to target an existing HUD component and `overlay` at creation for overlay effects. Use `fx.setEnabled`, `fx.setMuted` and `fx.setReducedMotion` for host preferences. The initial reduced motion setting follows the system. Subscription cleanup belongs to the host. A custom draw such as `fx.render(dt, () => composer.render())` is supported without native post effects. For custom post chains or XR, use a host adapter or choose compatible cues.

For a plain HTML file use `"format": "script"`, load the generated feedback.js before the game script and call `EverFeel.startFeedback(THREE, { world, cam, gl })`. Inline the generated script once if the artifact must remain a single file. Avoid duplicating libraries. Keep a clear insertion marker and refresh the embedded copy after plan changes. TypeScript projects may need a typed wrapper for the generated module. In a component-based game, create and dispose the player with its component and use the renderer's existing frame loop.

## Exercise real input

Set the test URL to a local HTML path or a running loopback server. Use a deterministic start state. The game should be ready before the first step. Keep tests short and prefer predictable outcomes. Select a stable gameplay value such as score or inventory count that feedback should never change.

```json
{
  "url": "index.html",
  "ready": "canvas",
  "settleMs": 650,
  "steps": [
    { "key": "Space", "expect": ["hero.land"], "expectReduced": ["hero.land.static"], "waitMs": 1200,
      "state": { "selector": "#jumps", "value": "1" } },
    { "key": "ArrowLeft", "expect": [],
      "state": { "selector": "#jumps", "value": "1" } }
  ]
}
```

When reduced motion selects a different event, add `"expectReduced": ["hero.land.static"]` on the corresponding step. For a native static indication without a play call use `"expectReduced": []`. If omitted, the runner uses `expect` for both modes.

Use one of `key`, `click` (CSS selector) or `point` ([x,y] in viewport pixels) per step. Omit the action to wait. A step can check a DOM attribute by adding `attribute` under state. At least one step must exercise a cue and one must observe a gameplay result. The helper injects a temporary local test probe before navigation, checks accepted cue names in order and looks for successful frames with active feedback. Bypass must stay quiet. Browser console errors, unexpected requests that fail, and divergent outcomes fail the test. The test does not judge aesthetics, audible quality or hardware feedback. Also look at a real frame. Use the game's own harness for canvas-only state without DOM observables.

The runner resolves Playwright from the project or Node module path. Use the optional `channel` field to select an installed browser. Keep tests within the two-minute bound. An unavailable browser is a test limitation. An ignored input can leave an on-demand renderer idle. Use an empty expected list to check it, and include a real accepted action in the same test.

## Director and stress testing

Start with the existing art direction review and list confirmed event names. Run `node "SKILL/scripts/everfeel.mjs" director game.plan.json --style realistic --expected launch,land,pickup,complete`. Use the observed style for the game. The local analysis checks event coverage, overlapping layers, response ceilings, burst risks, signal waits and routing. Use the [adaptive controls](game.md#adaptive-response) and [live inspector](game.md#live-inspection) when tuning individual responses.

A report saved by the inspector can be supplied using `--trace everfeel-report.json`. Unobserved events may be outside the captured window. Check suppressed or missing layers against actual inputs. When an adjustment is suggested, `--candidate proposed.json` writes a new plan and never overwrites an existing file. Treat this as an alternative for visual A/B. Keep the prior plan when gameplay, cost, readability or recovery gets worse. Retest the selected plan in ordinary play with sound.

For a reproducible stress run, add `"stress":{"mute":"#sound","maxActive":12}` to a real playtest file. Add `"burst":3` to at least one step to send three real inputs before advancing the clock. Use a deliberate repeat on an idempotent action or state exactly how many cues should be accepted. Add `"gapMs":180` on another step to simulate a frame interruption before its normal wait. Include a rejected input, another action, a reset, then enough time for all effects to finish. Up to 60 steps are accepted. Run `node "SKILL/scripts/playtest.mjs" test.json` with the current generated bridge. It checks bypass, full feedback, the game's actual mute button and reduced motion. Reports include the event trace, active count, peak and counted audio sources. Mute testing requires a control that silences all Web Audio sources in this sample. Use the game's own audio checks for ambient sources that remain intentionally active. Software rendering for a headless test host can be selected with `"software":true`.

Run the same input stream across modes. Separate a weak effect from a missing event. Correct the binding or candidate at its source, regenerate, and verify again. Keep score, physics, contacts and inputs identical. Check every additional outcome in the brief, including nonvisual ones.

## Visual A/B comparison

Run from the game root with a local Playwright Chromium installation that supports `page.clock`. Use one EverFeel player, a deterministic start and a local file or loopback server. Rebuild games using an older generated bridge once with the current skill, after previewing the plan. Refresh any inline copies. The runner checks the live bindings against the plan before testing. It injects candidate data only in clean browser contexts. It does not patch source files.

1. Watch the actual action. Identify the material, art cues and visual property that can change. Pick one hypothesis. Select the same accepted input, a rejected repeat and a measurable result such as inventory or score. Include a reduced-motion expectation. Use a normal gameplay playtest as the starting point.
2. Set the viewport, shot times, area and desired amount of change before testing. Capture a visible effect, follow-through and a rest frame before the next action. Include dependent cues in the recovery deadline. Only compare candidates that respect the host art, motion and sound requirements.
3. Run `node "SKILL/scripts/everfeel.mjs" compare everfeel.compare.json`. Open the returned HTML, alternate the two columns, compare with OFF and inspect reduced motion. Review full frames for blocked sight lines, silhouette, readability and exposure. Look at the PNGs directly if the viewer is unavailable.

```json
{
  "name": "Landing",
  "hypothesis": "A short spring should read at touchdown and leave the platform clear.",
  "plan": "everfeel.plan.json",
  "test": "everfeel.test.json",
  "viewport": {"width": 1120, "height": 760},
  "focus": [0.3, 0.32, 0.4, 0.48],
  "shots": [
    {"step": 1, "ms": 408, "label": "Contact", "target": 9},
    {"step": 1, "ms": 552, "label": "Follow-through", "target": 4},
    {"step": 1, "ms": 1120, "label": "Recovery", "rest": true}
  ],
  "suggest": {"event": "hero.land", "recipe": "landing", "style": "toony", "budget": "mobile", "mute": true},
  "rules": {"maxSpill": 2, "minLead": 3, "maxRecovery": 0.12}
}
```

Replace the illustrative names and numbers. Paths resolve from the game root. `test` accepts the playtest JSON above or a filename. Steps are numbered from 1. Shot times are milliseconds since that step’s input, ordered within its wait. Use 2–12 frames, up to 30 steps and 45 seconds of game time. A focus rectangle is [left, top, width, height] in viewport fractions and can vary by shot. Optional `crop` in the same format changes only report framing.

The current plan is always A. `suggest` proposes distinct subtle, balanced and arcade recipes for the named event, using the same options as recommend in camelCase. For custom adapters, supply `variants` in place of suggest, or alongside it, with up to five challengers in total. Each replacement is a full event recipe or preset. Unmentioned events are preserved. Use the actual game event keys. Every changed event must fire in the replay.

```json
{
  "variants": [
    {"name": "Short spring", "events": {
      "hero.land": {"name": "Quick bounce", "clips": [
        {"effect": "scale-spring", "value": 22, "duration": 210, "ease": "Pulse"},
        {"effect": "particle-burst", "value": 6, "duration": 240, "at": 20}
      ]}
    }}
  ]
}
```

The runner replays bypass twice with a controlled animation clock. The real keyboard, pointer and game handlers run. Audio output is muted in the test browser. Off-origin HTTP requests are blocked. Use local assets. The virtual clock controls page timers and animation frames. It cannot make network responses, GPU scheduling, randomness, workers or CSS animations deterministic. Pause ambient content through an existing game test mode if necessary.

A changed pixel differs from bypass by at least `threshold` (default 24 of 255) in an RGB channel. `target` is the desired percentage of changed pixels within the focus area. Fit falls linearly with relative error, with a penalty up to 15 points for outside changes. It averages the action frames. Defaults are 3% maximum outside change, 0.12% maximum recovery and repeat noise, 40/100 minimum fit, and a 3-point lead. The optional `maxP95Ms` sets a measured draw-call budget. This is elapsed time around the host draw, excluding screenshots. Use normal device profiling for frame rate. Do not use the pixel metric to judge sound, taste or art direction.

A candidate must pass gameplay state, event, draw, spill, recovery and reduced-motion checks. The provisional choice must replay consistently. The command prints `select`, `keep`, `review` or `blocked`. Only a confirmed choice produces `selected.plan.json` in the fresh run folder. If blocked, investigate the first divergence. For review, leave the original in place. Never relax a guard solely to make an alternative win. Report the actual frame evidence, limits and decision. When implementing a selection, preview and verify the plan, rebuild, then test the ordinary game outside the controlled clock, including sound, resets, repeated inputs and reduced motion.

## xQc mode

**“xqc mode”** and **“go xqc mode”** ask for the most thorough EverFeel pass. Treat the four names as cumulative levels of agent effort. Accept a specific level when the player names one in an EverFeel request. Keep the requested scope throughout. A full pass on one weapon still focuses on that weapon.

| Effort level | Work included |
|---|---|
| **Hyper Swarm** | Play the core loop, identify its most important moments, implement the responses and test them. |
| **Zerg Swarm** | Add breadth. Cover relevant action families, surface and equipment variants, success, failure and recovery. Verify how they interact. |
| **Ragemaxxing** | Add iteration. Challenge the first version, compare alternatives in the real game, fix weak timing and simplify distracting combinations. |
| **Tokenmaxxing** | Add a final coverage and quality review. Look for missed cases, stress dense sequences, profile cost, fix regressions and verify the finished build. This is the default for xQc mode. |

The agent can obtain the work brief with `node "SKILL/scripts/everfeel.mjs" xqc mode` or append a level such as `Zerg Swarm`. Players can simply give the prompt. Never ask them to select a level first.

### Apply effort within the brief

1. Observe the game and its existing cues. Run `node "SKILL/scripts/everfeel.mjs" xqc game src` using the real source path. Read the possible hooks in context and confirm them through play. Use the editable plan, preview, integration and verification steps above at every level. Test FEEL on, off, mute and reduced motion. Keep gameplay, accessibility, frame budgets and existing user settings intact.
2. For broader coverage, map each relevant action to its accepted transition, target, frequency, interruption rule and repeatable input. Check actual variants, including different materials, weapons, vehicles, jobs, enemies, tools or objectives where present. Reuse shared logic and tailor the details. Keep existing responses that already work. Treat scanner suggestions as examples.
3. For deeper iteration, use the [visual A/B comparison](#visual-ab-comparison) with the current plan as A. Try different timing, placement and recovery. Include restrained alternatives, such as removing a redundant layer. A grounded machine can benefit most from a shorter piston stroke. A painted character may need an extra held frame. Inspect the frames and listen in ordinary play. Integrate verified improvements into the same `events` map.
4. For maximum effort, audit the finished experience for gaps. Stress overlapping events, rapid and rejected inputs, mode changes, pause, cancellation and restarts. Check camera stability, object counts, sound overlap and frame costs. Fix regressions and replay the affected cases. Report what changed, what was already effective, evidence and remaining gaps. Finish when the requested scope has been covered and verified as far as practical.

### Separate effort from effect strength

Choose intensity using the game's art, materials, animation, audio and readability. A thorough pass can result in a smaller movement, fewer particles or an unchanged cue. Use `xqc landing --style toony --budget mobile` for a range of candidate strengths. Only if a stronger response is worth testing, `xqc mix everfeel.plan.json --style toony --events launch,land` can prepare optional challengers for related events. Replace these examples with actual event keys and the appropriate style and budget. Inspect the needed anchors and simultaneous cost before comparing. The level itself never selects a recipe, raises a budget or calls for extra agents.

The four stages, creatures, props, agent counts and token meter are marketing illustrations in the editor. `xqc demo` exports that ten-second score only when specifically requested. Keep the regular game plan and FEEL control. Do not add xQc branding, triggers, alternate event sets, hidden switches or demo scenes to a player's game. A request to stop using xQc mode returns to ordinary working depth and leaves completed edits intact unless the user asks to undo them.
