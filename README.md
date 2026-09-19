# Kernel's Weapon Mastery Free

Weapon Mastery Free is a QuestKernel module for Foundry Virtual Tabletop. It automates or assists the 2024 D&D 5e Weapon Mastery rules through Midi-QOL while keeping hidden NPC information out of player-facing cards.

This repository is the free edition. Its existing feature set remains usable without premium access. Future or expanded QuestKernel features are outside this package; visit [QuestKernel](https://questkernel.com) for project information.

## Features

- Reads the mastery property from the weapon item, with 2024 PHB fallback inference for templated, magical, and silvered weapon copies.
- Requires the weapon to be selected under the actor's **Configure Weapon Proficiencies → Mastery** choices.
- Automates or assists Cleave, Graze, Nick, Push, Sap, Slow, Topple, and Vex.
- Uses Midi-QOL for attack workflows, adjusted damage, collision-aware Push movement, and resistance or immunity handling.
- Provides concise public chat cards and optional GM-only detail cards styled to follow the current D&D 5e chat-card presentation.
- Avoids exposing NPC names and AC in player-facing mastery UI when the privacy setting is enabled.

## Requirements

Weapon Mastery Free runs on top of Midi-QOL. For Foundry to activate the module, the complete required module chain must be installed and enabled:

- Foundry Virtual Tabletop 14.367 or newer compatible v14 release (verified on 14.368)
- D&D 5e system 5.3.3 or newer (verified on 6.0.3)
- Midi-QOL 14.0.9 or newer compatible v14 release (verified on 14.0.12)
- DAE (Dynamic Active Effects) 14.x
- libWrapper
- socketlib

DAE, libWrapper, and socketlib are required by Midi-QOL. They are also declared directly in this package manifest so Foundry shows the complete dependency chain instead of only reporting an unresolved dependency.

The official D&D Player's Handbook module and Dice So Nice are recommended only; neither is required for Weapon Mastery Free to load.

## Installation

In Foundry's **Add-on Modules** screen, choose **Install Module** and paste this manifest URL:

```text
https://github.com/questkernel/kernels-weapon-mastery/releases/latest/download/module.json
```

For a manual installation, extract the release archive so `module.json` is located at:

```text
Data/modules/kernels-weapon-mastery/module.json
```

Enable DAE, libWrapper, socketlib, Midi-QOL, and Weapon Mastery Free in the world, then reload.

## Actor setup

The actor must have the weapon checked under **Configure Weapon Proficiencies → Mastery**. The module reads `system.traits.weaponProf.mastery.value` directly. A feature item named “Weapon Mastery” is not required, and merely owning a weapon with a mastery property does not grant access.

On D&D 5e 6.x, the mastery selected for the individual attack roll is preferred when available. This allows alternate mastery choices such as Tactical Master to resolve the mastery actually used for that attack rather than always falling back to the weapon's default property.

## Settings

The module registers these settings:

- Warn when mastery is blocked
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

Report reproducible free-edition issues through the [GitHub issue tracker](https://github.com/questkernel/kernels-weapon-mastery/issues). Include Foundry, dnd5e, and Midi-QOL versions plus relevant console errors.

## Licence

Weapon Mastery Free is proprietary QuestKernel software made available under [LICENSE](LICENSE). Free availability does not make the software open source and does not grant permission to redistribute, modify, or incorporate it beyond the licence terms.
