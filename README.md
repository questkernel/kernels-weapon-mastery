# Kernel's Weapon Mastery

Weapon Mastery is a QuestKernel module for Foundry Virtual Tabletop. It automates or assists the 2024 D&D 5e Weapon Mastery rules through Midi-QOL while keeping hidden NPC information out of player-facing cards.

This repository contains the complete QuestKernel Weapon Mastery module. There is no separate premium edition.

## Features

- Reads the mastery property from the weapon item, with 2024 PHB fallback inference for templated, magical, and silvered weapon copies.
- Requires the weapon to be selected under the actor's **Configure Weapon Proficiencies → Mastery** choices, except for NPCs when the optional world-level NPC mastery grant is enabled.
- Automates or assists Cleave, Graze, Nick, Push, Sap, Slow, Topple, and Vex.
- Uses Midi-QOL for attack workflows, adjusted damage, collision-aware Push movement, and resistance or immunity handling.
- Keeps Graze and Cleave damage-only results inside Midi-QOL workflows so D&D 5e 6 manual damage-application controls remain available.
- Measures Push by Foundry square-grid spaces, so a 10 ft diagonal Push on a 5 ft grid moves two diagonal squares rather than being shortened by Euclidean pixel distance.
- Provides concise public chat cards and optional GM-only detail cards styled to follow the current D&D 5e chat-card presentation.
- Avoids exposing NPC names and AC in player-facing mastery UI when the privacy setting is enabled.

## Requirements

Weapon Mastery runs on top of Midi-QOL.

- Foundry Virtual Tabletop 14.367 or newer compatible v14 release (verified on 14.368)
- D&D 5e system 5.3.3 or newer (verified on 6.0.3)
- Midi-QOL 14.0.9 or newer compatible v14 release (verified on 14.0.12)

Only Midi-QOL is declared as a direct hard dependency of Weapon Mastery. DAE, libWrapper, and socketlib belong to Midi-QOL's own dependency chain and are deliberately not duplicated here, because duplicating transitive dependency/version constraints can cause Foundry to reject an otherwise active compatible setup.

The official D&D Player's Handbook module and Dice So Nice are recommended only; neither is required for Weapon Mastery to load.

## Installation

In Foundry's **Add-on Modules** screen, choose **Install Module** and paste this manifest URL:

```text
https://github.com/questkernel/kernels-weapon-mastery/releases/latest/download/module.json
```

For a manual installation, extract the release archive so `module.json` is located at:

```text
Data/modules/kernels-weapon-mastery/module.json
```

Enable Midi-QOL and Weapon Mastery in the world, then reload. Midi-QOL's own required dependencies must of course also be satisfied.

## Actor setup

Character actors must have the weapon checked under **Configure Weapon Proficiencies → Mastery**. The module reads `system.traits.weaponProf.mastery.value` directly. A feature item named “Weapon Mastery” is not required, and merely owning a weapon with a mastery property does not grant access to characters.

For NPCs, a GM can enable **Grant Weapon Mastery to NPCs** in the module's world settings. This lets all NPC actors use the recognised mastery property of each weapon they attack with, without adding mastery selections to their sheets. Weapons with no recognised mastery receive none; character actors continue using their existing selected weapon masteries. This setting is off by default to preserve existing worlds.

On D&D 5e 6.x, the mastery selected for the individual attack roll is preferred when available. This allows alternate mastery choices such as Tactical Master to resolve the mastery actually used for that attack rather than always falling back to the weapon's default property.

## Settings

The module registers these settings:

- Warn when mastery is blocked
- Grant Weapon Mastery to NPCs (world setting, off by default)
- Hide NPC names/AC from player-facing mastery UI
- Whisper mastery detail to the GM
- Public mastery cards: brief or off
- Auto-apply conditions/effects
- Auto-move Push targets
- Show startup notice
- Warn when no valid Cleave target is available
- Debug logging

The release defaults enable automation and privacy protections while leaving the startup notice and debug logging off.

## Limitations

- The module implements its existing 2024 Weapon Mastery feature set; it is not a general weapon automation framework.
- Homebrew weapons without a recognizable base weapon need valid dnd5e mastery data and a matching actor mastery selection.
- Wall, token, permission, and workflow edge cases should be checked by the GM when automation reports that manual resolution is required.

## Support

Report reproducible issues through the [GitHub issue tracker](https://github.com/questkernel/kernels-weapon-mastery/issues). Include Foundry, dnd5e, and Midi-QOL versions plus relevant console errors.

## Licence

Weapon Mastery is proprietary QuestKernel software made available under [LICENSE](LICENSE). Public availability does not make the software open source and does not grant permission to redistribute, modify, or incorporate it beyond the licence terms.
