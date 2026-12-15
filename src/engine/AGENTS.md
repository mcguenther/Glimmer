# Engine

- Keep rules pure and independent of Vue, the DOM and individual missions. Pass storage
  explicitly to persistence helpers. Keep reactivity and browser effects in the game layer.
- Add focused coverage in `tests/engine/` for each changed rule. Exercise legal and invalid
  actions directly, including omitted prerequisites and duplicate calls.
- In the linear game, `save.room` represents both the current index and finished room count.
  Check the map, game flow and `src/islands/` before changing this contract. For free travel
  track location separately. Never use replay or room reset as a visit.
- Check ownership and eligibility at the state boundary. Apply use, inventory removal
  and consumption together. Test each permitted order and interrupted transitions.
- Preserve versioned saves. Test migration with real earlier shapes and failed storage.
  Never silently overwrite incompatible progress or reuse normal keys for previews.
- For changes to `src/content/` or `src/content.config.js`, keep Zod and the
  [cross-file tests](../../tests/content/missions.test.js) aligned. Keep published-pack
  checks intact. Check IDs, references and consumption, including two uses of a scarce item.
- Generalize from demonstrated cases. Use the [technical contract](../../docs/ADVENTURE-ROADMAP.md#smallest-technical-contract)
  only for the approved increment.
