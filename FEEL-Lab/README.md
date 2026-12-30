# EverFeel

> **No permanent objects or gameplay changes without the player’s explicit permission.** EverFeel adapts to the game’s existing art and sound. Temporary effects must clean up and leave gameplay unchanged. If a proposed change goes further, the agent must explain it and ask first.

Open [EverFeel.html](../EverFeel.html) in a modern browser. The standalone build contains the scene, shaders, audio generators, media and all 205 feedbacks. No installation or server is required. If you already have a preview open, reload it to see the updated editor.

## Adaptive sequences and live game tools

Select a clip in **Studio → Inspector → Adaptive response**. Set the channel, priority, input curve and timing. **Apply** commits one undoable edit. **Clear** removes the response settings. **Test inputs** simulates intensity and distance across the preview. Assign a signal name, apply it, then set a simulated signal time or use the playhead. The gold flag shows the signal. Dashed spans show repeats. Test inputs stay in the editor. Preset JSON carries the response rules into a game. [Response options](kit/README.md#adaptive-response) include bounds, defaults and an editable example.

To try a game integration, open [Shard Relay](../EverFeel-example.html). Compare the same action with feedback on and off. For a game with the live inspector enabled, press **I** to inspect events and adjust a layer. Apply, replay and save a preset. Revert restores the original.

Open **AI Kit → Director** for an instant timeline check. Copy the prompt to analyze game bindings and run stress tests with Codex, Claude Code, or Grok Bot. An optional alternative opens as a separate timeline. Compare it in the game before adopting it.

## Visual A/B comparison

In Studio, choose **AI kit → Visual A/B** and copy the prompt into Codex, Claude Code, or Grok Bot in the game project. The assistant runs the [local replay workflow](skill/everfeel/references/workflow.md#visual-ab-comparison) with the current skill. It compares full game frames, including the HUD, across bypass, the original plan and proposed combinations. The report includes synchronized frame controls, reduced-motion checks and an editable selected plan when the result is conclusive. No original plan is overwritten. This needs an instrumented local game and Playwright with browser clock support.

## Preview compatibility

Stations and Studio try WebGL 2 first. If the preferred context fails, EverFeel retries with default graphics settings and no antialiasing. If both requests fail, or a running context is lost, the preview uses Canvas 2D. The Canvas renderer projects the same scene meshes, textures, camera and animations. It uses simpler lighting and approximate image effects, and limits resolution to manage CPU load. Large crowds and stacks of overlapping effects may run more slowly. Reloading retries WebGL 2.

This fallback applies to the editor and Stations. The separate game example and exported game integrations still use their own renderers. If startup fails for another reason, the preview reports the error message.

## Use the skill with a coding assistant

Select **Download** in Stations or Studio. Choose **Codex**, **Claude**, or **Grok Bot**, download the ZIP, and use the installation steps and sample prompt shown for that assistant. On smaller screens, look for the downward arrow in the header. The download works offline. Select **Include current timeline** in Studio to bundle your own sequence.

- **Codex** — Extract the `everfeel` folder into your game’s `.agents/skills/` directory. Start a new session in the game and use `$everfeel`.
- **Claude Code** — Extract the `everfeel` folder into your game’s `.claude/skills/` directory. Start a new session in the game and use `/everfeel`.
- **Grok Bot** — Copy the `everfeel` folder into `~/.grok/skills/` for personal use, or `.grok/skills/` in a project that supports local skills. Start a new session and ask “Use EverFeel to add game feel to this game.”
- **Claude in a browser** — Upload the intact Claude ZIP through Plugins or Customize → Skills. Enable the skill and provide the game files in your chat.

All three downloads include the [art direction guide](skill/everfeel/references/direction.md), individual guidance for 205 effects, and editable combinations for eight events. Ask the assistant to match the existing materials, palette, sound and animation. The [Codex ZIP](../EverFeel-Codex.zip), [Claude ZIP](../EverFeel-Claude.zip), and [Grok Bot ZIP](../EverFeel-Grok.zip) contain the same workflow.

To see the plan before installation into the game, ask your assistant to preview the integration. The skill lists proposed file changes, editing conflicts and bindings to check. Once integrated, ask for the same input replayed with FEEL off, on and reduced motion. File verification and gameplay tests check different parts of the work.

The local scripts require Node.js 18 or newer. To install all three skills at once, use **AI kit → Install for multiple assistants** or download [EverFeel-Skill.zip](../EverFeel-Skill.zip), extract it and run `node install.mjs --all` from the folder containing the installer. The [setup guide](skill/START.md) also covers installing for one project. In a fresh session opened on the game, ask “Add game feel to my Three.js game and playtest it.” Use `$everfeel` in Codex, `/everfeel` in Claude Code, or “Use EverFeel” in Grok Bot to select it explicitly.

Choose **AI kit → Get skill** to package the current timeline and optional game bindings. The skill includes the runtime. It works independently of the editor. See [the skill](skill/everfeel/SKILL.md) for the inspection, integration and verification workflow.

## Make effects for a Three.js game

Choose **AI kit** in the editor. Download the project folder or single script, describe the gameplay moment and copy the prompt into a coding assistant. **Chat only** includes the catalog in the prompt and accepts a JSON reply directly on the timeline. Check preset text before sharing. The editor runs locally.

The [integration guide](../everfeel/README.md) covers the [portable kit](../EverFeel-kit.zip), CLI, optional local assistant tools and runtime. Try [Shard Relay](../EverFeel-example.html) with the FEEL switch on and off. Its [source](example/game.js) uses a [collection recipe](example/charge.recipe.json) and a profile generated from the game source. All 205 effects have runtime playback, including 71 automatic game adapters. Use **AI kit → Inspect game files** to suggest role bindings locally, or let the coding assistant inspect the game with the CLI or MCP tools. Check inferred paths in the actual game scope.

## Make a sequence

Choose **Stations** or **Studio** in the header. Stations remembers your last station in this tab. Studio restores the draft and playhead when browser storage is available. Exit an expanded preview with **Exit preview** or Escape to see the header.

All 22 Feedbacks categories start collapsed in Studio and Stations. Click or tap a category to toggle it, or focus it and press Enter or Space. Several categories can stay open together. Search reveals matching feedbacks and clearing the search restores the previous layout.

1. Try **Impact burst**. Five tracks are already arranged. Space plays from the beginning on first launch. Choose Presets → New sequence to start empty.
2. Search with **/** or expand a category. Click a feedback or press Enter on the first search result to insert it at the playhead. The new clip is selected and its start time appears in the preview. Drag a result to the timeline to place it at a particular time. Each addition is independent, including repeated uses of the same feedback.
3. Select a clip. Drag its center to move it and its edges to change its in and out points. Drag the ruler to scrub. The magnet snaps to 50 ms. Hold Shift to bypass snapping. The timeline zoom controls change the editing scale, not playback speed.
4. In the inspector, set the start and duration in seconds, tune the effect parameter and choose a timing curve where available. Some typography and interface clips accept custom text. The arrow buttons change track order. The eye toggles a track. Reset restores its defaults and retains its start.
5. Choose **Preview clip** to play the selection alone without moving the playhead. Choose **Play all** to restart the full sequence from zero. Press Space to play from the playhead or pause. Enable looping for continuous playback. The FEEL switch bypasses the stack. Click the total duration in the transport to change the sequence length. The length cannot pass the end of the last clip. Adding or extending a clip in the inspector automatically extends the sequence.
6. Use Save preset to name and save a sequence locally. In Presets, click a name to open it or use + to insert a copy of its clips at the current playhead. The five starter presets are always available.

Small screens use the + button to open the library. Tap a track name to open its inspector. Dragging a clip changes timing even on touch screens. Use the top folder and disk buttons to manage presets.

### Keyboard controls

| Key | Action |
|---|---|
| Space | Play or pause |
| Home / End | Jump to a boundary |
| Left / Right | Step 50 ms |
| Shift + Left / Right | Move the selected clip 50 ms |
| Ctrl or Command + D | Duplicate selection |
| Delete | Remove selection |
| Ctrl or Command + Z / Shift + Z | Undo / redo |
| Ctrl or Command + S | Save preset |
| F / M / L / S | Bypass effects, mute, loop or toggle snapping |
| E / Escape | Expand or close preview |
| / | Find a feedback by name, number or group |

### Storage and interchange

The draft and named presets are kept in browser storage on this device. Local file storage rules differ between browsers. Moving the HTML, using a different profile or clearing storage can make presets unavailable. Export a JSON copy before moving projects. The Presets dialog supports individual downloads, export of the current sequence and import of validated files. Imported presets open as editable sequences. Save them to add them to the local list.

The file uses format EverFeel, version 1, name, length in milliseconds and an ordered clips array. Each clip contains a stable numeric ID, start and duration in milliseconds, parameter value, easing name and muted flag. Optional text is plain text. The editor supports up to 512 clips, a 1 ms minimum clip duration and a 10 minute timeline. A preset stores the effect choices and timing. It does not store sound permissions, vibration consent, viewing angle or preferences.

[Browse all 205 effects](feedback-index.md) or [inspect an example preset](Impact-burst.everfeel.json).

## Playback behavior

- Transform and spring tracks compose on a shared subject. Camera, lights and full-screen effects apply to the stage. Image passes run in track order using shared color buffers and a depth texture. Multiple independent model demonstrations are arranged on the same deck. Separate interface layers share the preview area.
- Timing curves change progress through an effect. Audio, haptic and video clips use direct time. One-shots play on a forward start. Scrubbing is silent. The sample visual curves and waveform shapes on timeline clips indicate their family and timing. They are not measurements of recorded audio or editable spline handles.
- Playback controls affect this local preview only. Debug pause operates on its demonstration clock. Groups, chains, loops and waits are miniature examples with their own receivers. Use timeline placement and the transport loop to arrange the full composition. The reference example includes a consumer.
- Audio is synthesized locally. The audio mix memory lasts for this page session. The video example uses an embedded silent WebM pattern. Haptics show the intended pattern. Sending device vibration requires explicit opt-in in settings and compatible hardware. Hardware feedback is capped at two seconds. Reduced motion suppresses vibration and decorative motion. Avoid the flash, shake and blink examples if sensitive to these effects.
- Very large overlapping stacks, especially full-screen effects, can be costly. The editor does not promise a particular frame rate. The editor is a preview and preset tool. It does not export rendered video or install a runtime in other projects.

## Stations

[Stations](../EverFeel.html#demos) opens 25 complete stations and the single-feedback browser. Returns to the studio restore its draft. Use B to switch between Stations and Feedbacks and / to search. The feedback index links directly to these individual examples.

## Station guide

Use **1 | 2 | 3** below the scene or the matching number keys to choose an example. Each of the 25 stations has three playable actions. Press Space or click the gold action button, then use F to compare with FEEL off. Auto-loop follows the active example. Changing examples stops the previous action. The lab keeps separate controls for each example until you leave the page. Reset restores only the selected example. The tab remembers your selection when you visit Studio.

| Station | 1 | 2 | 3 |
|---|---|---|---|
| Impact | Drop cube | Land pod | Forge ingot |
| Spring | Release weight | Rev engine | Trip target |
| Camera Impulse | Fire pulse | Fire cannon | Detonate |
| Hit | Strike shield | Shoot arrow | Punch bag |
| Material | Strike sample | Step across | Drill sample |
| Destruction | Break wall | Shatter urn | Topple tower |
| Character Motion | Jump | Dash | Vault |
| UI | Collect item | Heal | Earn coins |
| Lighting | Power up | Run beacon | Light lantern |
| Particles | Emit burst | Celebrate | Stoke fire |
| Spatial Audio | Play sweep | Fly past | Echo call |
| Sequence Editor | Play sequence | Launch | Open vault |
| Environment Reaction | Open door | Roll across | Send gust |
| Crowds | Send wave | Start cheer | Clear path |
| Dynamic Intensity | Drop load | Bounce ball | Drive punch |
| Chain Reactions | Tip tiles | Relay signal | Wake crystals |
| Procedural Motion | Slide lamp | Brake rover | Swing lamp |
| Audio Reactivity | Drive woofer | Read spectrum | Pulse dial |
| Adaptive Interface | Take damage | Charge cell | Drain shield |
| Combat Readability | Evade | Guard | Strike |
| Feedback Priority | Collect cache | Raise alarm | Route signal |
| Living World | Run train | Send wind | Start rain |
| Firearms | Fire pistol | Fire burst | Fire shotgun |
| Vehicles | Boost | Run trail | Drift |
| Casino | Spin reels | Roll dice | Spin wheel |

Click the chevrons beside the number or press **←** and **→** to cycle through the 25 stations or 205 feedbacks. Both lists wrap at either end. Search and category filters limit the arrows to matching feedbacks. Collapsed categories open as you reach them. Focused sliders and dropdowns keep their normal arrow key controls.

| # | Station | Try this |
|---|---|---|
| 01 | Impact | Set rebound to zero to isolate impact compression and camera shake. |
| 02 | Spring | Increase mass, then damping. The crossbar marks equilibrium. |
| 03 | Camera Impulse | Vary frequency and decay independently. High shake can be uncomfortable. |
| 04 | Hit | Compare the blade's arrival with the shield reaction and flash. |
| 05 | Material | Cycle wood, steel, stone and glass under the same blow. |
| 06 | Destruction | Watch the wall break and reset. Debris follows scripted trajectories. |
| 07 | Character Motion | Compare the robot's preparation, jump and landing posture. |
| 08 | UI | Collect crystals. The count advances once per action. |
| 09 | Lighting | Compare the core with and without light spilling onto nearby surfaces. |
| 10 | Particles | Adjust the burst from 10 to 800 particles. The white pellet is the baseline. |
| 11 | Spatial Audio | Reverse the source path or rotate the camera. Stereo pan follows camera orientation. Distance attenuates sound. |
| 12 | Sequence Editor | Set three cue start times in milliseconds. Click any timeline row to mute or re-enable it. Run with FEEL on to audition the cues. |
| 13 | Environment Reaction | Watch the door, lantern and tabletop vessel during the swing and closure. |
| 14 | Crowds | Run a full wave in each mode without changing the view or settings. Up to 2,500 figures use instanced geometry. |
| 15 | Dynamic Intensity | Tune the threshold, force and response curve. |
| 16 | Chain Reactions | Vary how far an impulse travels. |
| 17 | Procedural Motion | Compare opposing impulses and spring recovery. |
| 18 | Audio Reactivity | Inspect frequency response with sound on and muted. |
| 19 | Adaptive Interface | Follow delayed fill and threshold crossings. |
| 20 | Combat Readability | Compare evade, guard and direct contact. |
| 21 | Feedback Priority | Limit simultaneous reactions while protecting warnings. |
| 22 | Living World | Watch passing trains, wind and rainfall affect the scene. |
| 23 | [Firearms](../EverFeel.html#station-23) | Compare the pistol slide, three-shot burst and shotgun pump. Listen for the plate on the right and the ejected casing landing on the left. |
| 24 | [Vehicles](../EverFeel.html#station-24) | **1** shifts through four gears on flat asphalt, boosts and skids to a stop. **Brake test** jumps to the last 0.4 seconds of boost to show the front springs compress and rebound. **2** runs the pickup over dirt ridges and a small ramp, then brakes to a stop. **Run bumps** skips to the ridges. **3** builds speed for 1.5 seconds before drifting around a smooth bend. **Start slide** skips the straight. **Flip view** changes sides without restarting. |
| 25 | [Casino](../EverFeel.html#station-25) | Replay fixed reel, dice and wheel results while tuning their feedback. |

The FPS indicator measures frames in this browser. Crowd readings average the start of each uninterrupted wave through roughly 3.2 seconds. The station uses two instances per agent. Draws include the environment. This measures a rendering workload. Autonomous agents, navigation and network performance are outside the test. Compare the same browser window, device, visibility and zoom. FEEL off retains the primary station action and suppresses feedback audio.

## Development and checks

Use Node.js 24 and pnpm 11.25.0. From the repository root run `pnpm --dir FEEL-Lab install --frozen-lockfile --ignore-scripts`, then `pnpm --dir FEEL-Lab run build`. The lockfile pins the renderer, bundler and test runner. The build regenerates the reference, starter preset, offline pages, integration modules and both ZIP files. The silent test pattern in video.js is a fixed input. Run make-clip.cjs only when replacing the pattern, since browser recordings vary between runs.

The lab shares its graphite and gold palette through palette.js, brand.css and samples.css. The category colors live in categories.js. The cube, wall and header use the same infinity.svg outline. The survey scripts below generate local preview sheets.

The editor lives in studio.js, studio.html and studio.css. playback.js owns the preview graph. presets.js defines the interchange schema and example data. catalog.json has 205 stable names in 22 categories. Preserve ID order when editing. The feedback implementations are registered through library.js. The Stations view uses main.js, stations.js, station-examples.js, advanced-stations.js, action-stations.js and vehicle-station.js. vehicle-road.js provides the moving surface and suspension response in Station 24. rig.js owns the shared renderer.

The firearm and vehicle stations use original, locally synthesized effects. Tune the discharge, plate and casing in `firearm-audio.js`, the sports engines and tire squeal in `car-audio.js`, and the pickup in `truck-audio.js`. All use `audio-synthesis.js` and the shared playback bus in `sound.js`. The engine and exhaust layers resume at the current action time after unmuting. All three vehicles use `vehicle-timing.js`. The pickup ramp lives in `truck-ramp.js` and the paved roads in `drift-road.js`.

The browser checks use the installed `msedge` channel through Playwright. Run the following from the repository root.

Edit kit sources in FEEL-Lab/kit, game-runtime.js, shared.js, zip.mjs and package-kit.cjs. The builder regenerates the top-level everfeel folder, example HTML and ZIP. Run `node FEEL-Lab/kit-test.cjs` to test authoring and the local protocol.

| Script | Scope |
|---|---|
| node FEEL-Lab/startup-test.cjs | Graphics negotiation, disabled contexts, context loss, recovery and diagnostics |
| pnpm --dir FEEL-Lab run test:canvas | Exercises all station examples, the catalog and Studio with WebGL disabled |
| node FEEL-Lab/download-test.cjs | Offline Codex, Claude, and Grok Bot downloads, installer paths, 205-effect catalog, prompt copy, timeline and game bindings, keyboard and compact layouts |
| node FEEL-Lab/direction-test.cjs | Check all 205 art treatments in both styles and compile 15,360 combinations of event, art, genre, intensity, budget and preference flags |
| node FEEL-Lab/skill-test.cjs | Extract the skill archive, install both project copies, build module and script examples, compare gameplay, reject a duplicate-trigger fault and protect local edits |
| node FEEL-Lab/game-check.cjs | Game integration, offline ZIP and script downloads, AI recipe round trip, active effects, adapter dispatch and cleanup |
| node FEEL-Lab/studio-flow-test.cjs | Header navigation, clip insertion and preview, mobile drawers, timeline gestures, camera stacks and model tint |
| node FEEL-Lab/studio-test.cjs | Real browser edits, timing drags, multiple image passes, storage, file round trip, preset insertion, mobile controls and stress fixture |
| node FEEL-Lab/catalog-test.cjs | Paired activation, routing and color samples for all 205 entries. Channel mixing and color splitting can produce green pixels during playback. |
| pnpm --dir FEEL-Lab run test:vehicles | Tire contact, arch clearance, independent compression and rebound at all four wheels, pickup audio, road test controls and both camera sides in WebGL and Canvas |
| pnpm --dir FEEL-Lab run test:actions | Render the five firearm and sports car mixes and individual sources. Check peaks, tails, mute, FEEL OFF, live gain changes, repeated triggers and station controls. |
| node FEEL-Lab/truck-audio-test.cjs | Render the pickup mix through AudioLab, check individual sounds and silence, then test mute, replay, backgrounding and unavailable audio in the offline build. Writes the mix and measured levels to the review folder. |
| node FEEL-Lab/action-stations-test.cjs | Direct links for stations 23–25, all 27 slider responses and wraparound in both lists |
| node FEEL-Lab/examples-test.cjs | All 75 example actions, paired audio and visual samples, selector placement, reset and switching |
| node FEEL-Lab/test.cjs | Paired station checks, sampled accent colors, keyboard repeats, zoom, camera, small-screen navigation and remount |
| node FEEL-Lab/browser-check.cjs | Demo filters, UI pointer behavior, video advancement and responsive layout |
| node FEEL-Lab/preview.cjs | Editor screenshot |
| node FEEL-Lab/survey.cjs | Desktop, mobile and demo contact sheet |
| node FEEL-Lab/survey.cjs --feedbacks | One triggered preview for each of the 22 categories |

The JSON reports include the standalone file digest. The 205-track stress case uses a deliberately low parameter value for most clips and checks simultaneous activation while paused and scrubbing, including all 32 image passes. It is not a performance benchmark. Automated checks use a desktop browser with resized viewports and software rendering. They do not validate physical touch, speaker quality or hardware vibration.
