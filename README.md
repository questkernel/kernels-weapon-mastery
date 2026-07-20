# Kernel's Weapon Mastery

Foundry VTT v14 / dnd5e 5.3+ / Midi-QOL automation for the 2024 D&D Weapon Mastery rules.

This module is built to keep Weapon Mastery quick at the table without handing every mastery to every character by mistake.

## What it does

- Reads the mastery property from the weapon item, with PHB fallback inference for templated/magic/silvered copies.
- Checks that the actor has a Weapon Mastery / Weapon Master feature, or has actual mastery choices recorded on the sheet.
- Checks weapon proficiency when enabled.
- Checks the actor's selected mastery weapon choices when enabled.
- Automates or assists Cleave, Graze, Nick, Push, Sap, Slow, Topple, and Vex.
- Keeps player-facing chat cards clean and hides NPC names/AC where possible.
- Whispers useful detail cards to the GM.

## Important setup

For player characters, the dnd5e character sheet should have the correct Weapon Mastery choices recorded under weapon proficiencies/mastery choices.

Having a feature called Weapon Mastery is not enough on its own. The module checks the selected weapon choices so a character does not accidentally get every mastery from every weapon item they own. If dnd5e records mastery choices on the actor but does not create a separate feature item, those recorded choices are treated as proof that the actor has Weapon Mastery.

## Settings

Recommended release defaults:

- Require Weapon Mastery feature: on
- Require selected mastery weapon: on
- Require weapon proficiency: on
- Auto-apply conditions/effects: on
- Auto-move Push targets: on, unless the GM prefers manual movement
- Hide NPC names/AC from player-facing cards: on
- Public mastery cards: brief
- Startup notice: off

## Current release-pass focus

This build is a development release candidate for the public/free version. It focuses on:

- Renaming the package to `kernels-weapon-mastery`.
- Adding actor mastery-choice gating.
- Fixing Cleave damage so the ability modifier is removed before resistance is applied.
- Improving Topple's prone application.
- Exposing useful Foundry settings.
- Keeping the release package cleaner for GitHub/Foundry distribution.

## Requirements

- Foundry VTT v14
- D&D 5e system 5.3+
- Midi-QOL 14+

Dice So Nice is recommended but not required.

## Mastery access

The actor must have the weapon checked in **Configure Weapon Proficiencies → Mastery**. The module reads `system.traits.weaponProf.mastery.value` directly. It does not require a separate feature item named Weapon Mastery and does not use the unreliable `item.system.proficient` field.
