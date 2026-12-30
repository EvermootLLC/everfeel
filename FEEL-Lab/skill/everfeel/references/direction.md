# Direct feedback for this game

## Read the game first

Before picking an effect, compare a quiet action and a high-priority one in the running game. Consult the project's art brief and inspect assets, palette tokens, materials, poses, UI type, camera limits and audio routing. Record two concrete observations with a file, scene or action as evidence. When the game cannot run, say which choices are inferred. Never classify art from genre, a filename or a lone color. Respect explicit player direction.

Write one short decision per surface. For example, “The painted boots hold contact for two frames and the HUD uses a berry accent. Keep a clean silhouette, borrow that accent and skip lens effects.” A sci-fi shooter can have a bouncy illustrated HUD and a grounded weapon. Decide independently for each. Where evidence is ambiguous, keep the existing cue and adjust its timing first. Do not force either example style on a different game.

| Observed direction | Start here | Reject when it breaks the look |
|---|---|---|
| Toony, illustrated | Match held frames, bold silhouettes, short overshoot and drawn contact shapes. Squash a soft body around its pivot. | Lens grime, photoreal debris or rubber motion on a solid anvil |
| Realistic, grounded | Match scale, mass, contact normal, material sound and camera mount. Move only loose parts. | Whole-body scaling, arbitrary emissive hits, floating scores or decorative rings |
| Pixel or stepped | Use existing atlas frames, native pixel increments, integer scale and the authored cadence. | Subpixel drift, smoothed sprites or unmotivated glow |
| Graphic or low-poly | Preserve hard edges, flat values, authored ramps and sparse shapes. | Noisy particles and image filters that obscure edges |
| Painterly, quiet or minimal | Reuse brush shapes, existing spacing and restrained local contrast. Let silence carry low-value actions. | Harsh flashes, repeated chimes and bouncing every button |
| Mixed | Use one branch for each surface. Let the highest priority cue lead. | Inferring the world style from a menu, or vice versa |

## Choose an event and an effect

Run from the game root. Substitute the skill folder for SKILL.

```sh
node "SKILL/scripts/everfeel.mjs" guide height-spring
node "SKILL/scripts/everfeel.mjs" recommend landing --style toony --genre platformer --budget mobile
node "SKILL/scripts/everfeel.mjs" recommend landing --style realistic --genre simulation --intensity subtle
node "SKILL/scripts/everfeel.mjs" recommend pickup --style realistic --reduced-motion --mute
```

`guide <key|id>` and `describe` return the exact parameter, range, choices, mode, available connections, two art treatments and a guardrail. `guide all` returns the 205 entries for an audit. Read individual entries as needed. Treatments describe a creative goal. Some require a game asset, a replacement adapter or omission. Inspect the actual runtime result. Never assume a preview or a fallback matches the game.

`recommend` returns a starting combination, the accepted trigger, target, host sound suggestion, static equivalent and resource limits. Run `recommend --help` for keys and switches. Use the nested `recipe` as one event value in the [editable plan](workflow.md). The switch `--recipe` prints only that value. Always review the full result first. For other styles, choose the closest response for the specific surface only if useful, or author directly from guide. No automatic art classification is needed.

| Event key | Lead beat at confirmation | Recovery and cancellation |
|---|---|---|
| weapon-fire | Local weapon action | Settle before the next shot. Never change aim. |
| enemy-hit | Victim response at confirmed contact | Coalesce pellet hits. Drop stale targets. |
| landing | Foot contact scaled by downward speed | Settle before the next takeoff. Cancel on jump. |
| pickup | Surviving badge or inventory icon | Collapse a chain of drops into the actual count. |
| vehicle-collision | Closest panel at first impact | Suppress continuous scrape contacts. Cancel on reset. |
| button-hover | Entry or keyboard focus | Cancel on exit or blur. Keep the hit box still. |
| quest-complete | Journal confirmation | One reward beat. Never replay on reconnect. |
| building-placement | Confirmed visual marker or fastening tool | Keep the footprint stationary. Clear preview on cancel. |

The style selects the actual effect and attachment. Genre guides priorities. Use `--genre rpg` for reward hierarchy, `shooter` to protect aim and fire cadence, `platformer` for contact timing, `racing` for road readability or `simulation` for measured travel. Omit genre for other games. Shooter fire and simulation cap layers and reduce strength. Check the frame of contact and the next actionable frame. Keep input and authoritative results immediate. A clip duration includes its recovery, with a 100 ms minimum. Offset a secondary accent by about 15–45 ms if it improves separation. Cancel the handle returned from play on interruption. Do not delay gameplay to wait for a cue.

Use `--intensity subtle` for frequent interactions, `balanced` as the default, `arcade` for occasional crisp emphasis or `cinematic` for a longer staged payoff. These change gains, layer limits and duration within the selected style. Scale continuous gains only. Preserve choices, thresholds and event order. Reference the actor's real peak speed or load for per-play intensity. Keep a single response per property. Avoid stacked camera kicks, repeated full-screen cues, simultaneous competing text or more than one lead sound.

## Match the host

- Pass `target` for an independent Three.js visual, `position` for a contact in world units, or `element` for a decorative HTML child with Web Animations. Camera, collider, interaction region and shared materials must remain safe. Set `unit` to game scale. If a plausible target is missing, drop the layer or use a host adapter. Never shake a building for lack of a movable fitting.
- Reuse an approved sRGB token with `fx.play(name, {target, position, accentColor: palette.reward})` or supply the default in startFeedback options. Use a number or #RRGGBB. Set the foreground token for a label or border explicitly. Check [supported colors and connections](game.md). A palette change cannot make graphic rings look like dust. Replace the emitter or skip it.
- The recipe is silent by default. Keep suitable existing audio, choose a matching surface variant and cap voices. Use `--audio` only to audition a synthetic sample on compatible toony events with room for a layer. It takes the second layer ahead of particles. `--mute` wins and suppresses any added sound. Honor mute on host adapters too. Avoid firing a second sound when one exists. Always supply visible confirmation.
- No starting recipe shakes the camera or uses a full-screen flash. Use `--no-flash` to drop the bright particle accent too. Respect flash sensitivity independently of motion. Avoid flicker, abrupt exposure shifts and rapid repeat highlights. Vibration requires explicit consent, a supported device, a cutoff and an equivalent visible cue.
- `--reduced-motion` provides a separate steady foreground treatment for an existing secondary status label. Pass an accessible host accent and the label as element. Keep essential text and glyphs in the game even with feedback off. If there is no suitable label, retain the native static indication. Respect system and game settings at startup and when they change. Stop active runs, call setReducedMotion and select the alternate event at the trigger. The runtime motion guard alone does not replace a recipe. The runtime deduplicates by event name and ID together. Deduplicate at the host by action, world, actor and confirmed ID **before** choosing the normal or static name. Preserve that receipt across setting changes, even while feedback is disabled. Skip stale snapshots and historical rewards on reconnect.

## Set a budget and verify

Start with these ceilings, then profile the actual device. Intervals throttle optional presentation per source, never state changes. Use `--budget` to constrain a recipe.

| Budget | Active runs | Layers per cue | Voices | Simultaneous bursts | Repeat interval |
|---|---:|---:|---:|---:|---:|
| mobile | 4 | 2 | 2 | 1 | 120 ms |
| desktop | 8 | 3 | 4 | 2 | 75 ms |
| crowd | 3 | 1 | 1 | 0 | 250 ms |

Set maxActive at creation. The generator limits recipe layers and excludes bursts for crowds. Enforce total voice, emitter and repeat limits in the host. Rank the local player and meaningful contacts first. Cull off-screen actors, pool frequently reused visuals, merge distant reactions and stop expired handles. Profile comparable off and on runs after warmup, including a burst and a restart. Check slow frames against the game's target, for example 16.7 ms at 60 fps. Compare draw calls, active voices and lingering objects. Drop secondary particles, lights and passes first if the host budget is exceeded.

Check readability at game speed and paused on the contact and recovery frames. Repeat with feedback off, on, reduced, muted and under rapid input. Compare game results, controls, focus, reconnects, cleanup, warnings and worst observed interruption. Report what you saw, which decisions came from the art and any untested devices. Treat these limits as starting points until measured.
