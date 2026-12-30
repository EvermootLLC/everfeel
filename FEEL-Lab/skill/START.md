# Install EverFeel

> **No permanent objects or gameplay changes without the player’s explicit permission.** EverFeel adapts to the game’s existing art and sound. Temporary effects must clean up and leave gameplay unchanged. If a proposed change goes further, the agent must explain it and ask first.

Extract the archive into a separate folder. Open a terminal beside install.mjs. With Node.js 18 or newer, run the following once for your user account.

```sh
node install.mjs
```

By default the installer targets Codex and Claude. Run `node install.mjs --grok` for Grok Bot or `node install.mjs --all` for all three. Grok Bot uses `~/.grok/skills/` for personal skills. It keeps existing files and stops on conflicting versions. For a single game, use `node install.mjs --project "/path/to/game"`. Append `--codex` to install only in `.agents/skills` or `--claude` for `.claude/skills`. Use `--grok` for `.grok/skills` in projects that support local skills. For manual installation, copy the complete everfeel folder into the appropriate skills directory.

Open a fresh session in your Three.js game. Ask **“Add game feel to my game. Match my existing art direction and sound. Inspect the code, integrate the effects and test on, off and reduced motion.”** For explicit selection, use `$everfeel` in Codex, `/everfeel` in Claude Code, or “Use EverFeel” in Grok Bot.

For an extra-thorough game feel pass, say **xqc mode** or **go xqc mode** in the game project. The installer includes the `xqc-mode` shortcut alongside `everfeel`. The [four effort levels](everfeel/references/workflow.md#xqc-mode) control how much the agent investigates, tunes and tests. The editor animations illustrate the process. The finished work uses your game's existing style and ordinary FEEL control.

For an update, keep a backup of your old everfeel directory outside the skills folder, then install the new folder intact. Carry over any custom timelines and bindings deliberately.

For a visual A/B test, ask “Compare three landing treatments in my game, show matching frames, and select the best fit without replacing the original.” The [comparison workflow](everfeel/references/workflow.md#visual-ab-comparison) uses a local Playwright browser. Studio’s **AI kit → Visual A/B** offers a ready-to-copy prompt.

The [agent guide](everfeel/references/direction.md) covers style, timing, accessibility and performance. The skill includes a local toolkit for all 205 effects. It uses the game’s own Three.js. Browser checks need an available browser runner. No extra AI service or separate editor is required. If you exported a timeline from the studio, mention “use my bundled timeline” in the request. Source code from a selected game is not included in this archive.
