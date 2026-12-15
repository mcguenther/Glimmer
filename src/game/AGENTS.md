# Game

- Keep Vue components thin. Use the Options API and the existing reactive store.
  Keep game rules in pure engine modules. See the [engine guide](../engine/AGENTS.md)
  when changing state. Keep the existing linear mission playable.
- Use the existing UI translation keys and localized routes, including mission slugs.
  English is the default. Respect German browser preferences and saved language choices.
  Use natural spoken German and review both versions in their scene context.
- Use mission theme variables and Tailwind utilities. Manifests use hex colors, display
  names for fonts and Tailwind radius steps. Mission fonts use fonts.bunny.net with
  bundled collection fonts as fallback.
- Preserve the [room and menu requirements](../../docs/REQUIREMENTS.md). Test mouse
  and touch, the named hint target, inventory glow or other-room message and uncropped labels.
- Keep scene, masks, patches, highlights and hit testing aligned after resizing. A changed
  list must preserve earlier removals. Check inactive targets and hints together.
- For adventure work, distinguish visiting, replaying and resetting. Visiting leaves prior
  finds and consumed items intact. Review automatic completion timers before changing flow.
  Stop pending speech and callbacks on exit. Never tie progress to audio playback.
- For a prototype, use the approved [playable increment](../../docs/ADVENTURE-ROADMAP.md#playable-increments)
  and the [preview checks](../../tests/AGENTS.md). Keep spoilers out of first-run instructions.
