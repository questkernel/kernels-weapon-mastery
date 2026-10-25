# Changelog

## 2.2.2 — 2026-10-22

- Added an optional GM setting so NPCs can use their weapons' mastery properties without per-weapon mastery selections. Player characters still need their normal mastery choices.
- Cleave no longer offers defeated or dead tokens as follow-up targets.
- Updated the Foundry 14 Midi-QOL minimum to 14.0.12.
- Improved the README with a player-first overview, mastery reference, quick links and clearer setup instructions.
- Simplified routine source comments without changing combat behaviour.

## 2.2.1 — 2026-09-19

### Release

- Fixed Push distance on square grids so the selected distance is travelled in grid spaces, including diagonals; a 10 ft Push on a 5 ft grid now moves two squares while retaining Midi-QOL collision-aware movement.
- Fixed D&D 5e 6 Cleave damage-roll construction by passing damage type through the current DamageRoll metadata instead of embedding the type tag in the roll formula.
- Simplified Nick diagnostics so the detail card reports offered follow-up attacks without repeating internal weapon-key and actor-mastery-choice lists.
- Synced package/runtime version markers and README compatibility notes for Foundry 14.368, D&D 5e 6.0.3, and Midi-QOL 14.0.12.
- This remains the single maintained Kernel's Weapon Mastery package; there is no separate Free/Premium split.
