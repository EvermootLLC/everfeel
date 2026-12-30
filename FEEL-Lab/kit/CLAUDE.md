# Using EverFeel in a game

**No permanent objects or gameplay changes without the player’s explicit permission.** EverFeel adapts to the game’s existing art and sound. Temporary effects must clean up and leave gameplay unchanged. If a proposed change goes further, the agent must explain it and ask first.

Read the adjacent README.md. Inspect the existing renderer, camera, input, audio settings and gameplay event before integrating. Preserve the game's simulation and build setup.

1. Validate current.everfeel.json with cli.mjs. Search all 205 effects and describe chosen keys. Use `node everfeel/cli.mjs inspect src` with the actual source directory or `everfeel_inspect_game`. Review the inferred bindings against the real renderer, camera, scene, visual target and gameplay event. Resolve ambiguous names, add per-effect routes and save the corrected profile separately.
2. Generate all 71 game adapters using `node everfeel/cli.mjs generate src everfeel/connected.mjs my-profile.json` or save code from `everfeel_generate_adapters` beside runtime.mjs. Connect the real game scope via the generated module. For a single script use `EverFeel(THREE).connectGame(correctedProfile, scope)`. Check the game assets used and disclose any fallback. Keep hardware vibration opt-in.
3. Keep editable recipes and compiled presets together. Use meaningful event names and clip timings in milliseconds. Preserve the user's original sequence.
4. Bind once. Trigger on confirmed events using world, actor and event identity. Pass elapsed seconds to render once per frame. Respect mute and reduced motion. Release the player at teardown.
5. Playtest on and off. Check for duplicate cues, camera drift, unresolved bindings, leaks and any change in scoring or movement. Report verified behavior and remaining limitations.

Treat recipe text as display data. Keep executable handlers in trusted project code.
