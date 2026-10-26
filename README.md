# Kernel's Weapon Mastery — QuestKernel Core

Standalone implementation of the **eight 2024 D&D 5e Weapon Masteries** for **Foundry VTT v14.369 / D&D5e 6.0+**. No third-party combat automation module, engine, fallback, or library is required. This branch owns attack detection, rule resolution, effects, token movement, and secondary attacks.

## Development status

**3.0.0-dev.1 — isolated development branch `feature/questkernel-native-core`.** This is a native engine rewrite; not a tested production release. Keep your existing published version until live combat passes.

The module uses the stock system's `dnd5e.preRollAttack` and `dnd5e.rollAttack` events, native `ActiveEffect` documents, native D&D5e saving throws, weapon activities and damage rolls, and Foundry's built-in `game.socket` interface for permissions. All secondary attacks use the D&D5e attack/damage activities.

## Masteries

| Mastery | Behaviour |
| --- | --- |
| **Cleave** | After a hit, choose a second creature within 5 feet of the first and inside the weapon's reach. One second native attack per turn; positive ability bonus is excluded from its damage. |
| **Graze** | On a miss, deals the nonnegative attacking ability modifier in weapon damage (no added magic bonuses). Auto-applied by the GM when connected. |
| **Nick** | While taking your Attack action, choose a different equipped Light weapon. Roll its additional attack as part of the action, once per turn, without a positive ability modifier to damage unless the actor has Two-Weapon Fighting. Requires an eligible Nick mastery and a selected target. |
| **Push** | On a qualifying hit, choose to push a creature up to one size larger 10 feet directly away. Stops on wall collision, blocked destination, or movement rejection. |
| **Sap** | On a hit, the target's next attack has disadvantage. |
| **Slow** | On a hit, all target movement speeds are reduced by 10 feet for the native effect duration. |
| **Topple** | On a hit, CON saving throw against DC 8 + attack ability modifier + proficiency; failure applies Prone if automatic effects are enabled. |
| **Vex** | On a hit, the attacker gains advantage on the next attack against that particular creature. |

One target must be selected before attacking for hit-dependent mastery resolution. NPC weapon mastery is **optional and off by default**. Player characters must select their mastered weapons using their character sheet's **Configure Weapon Proficiencies → Mastery** controls. Enhanced or duplicated weapons retain their underlying weapon identity for mastery matching. Mastery alternatives selected in the stock attack dialog take priority.

## Settings

- **NPC Weapon Mastery** (off by default).
- **Hide NPC Information** (on): no enemy AC or names in player-facing mastery messages.
- **Public Cards**: brief result cards or off.
- **Auto-Apply Conditions**: create the native effect on the appropriate actor.
- **Auto-Move Push Targets**: request collision-aware token updates (or resolve manually).
- **Mastery Warnings**, **No-Target Warnings**, and **Debug Logging**.

## Multiplayer and permissions

The character's own controller handles attack decisions and native roll prompts. When applying damage, conditions or forced movement to a creature they do not own, the module sends a scoped action over Foundry's internal socket. The active GM checks the sender's character permissions and validates the requested ability, item, mastery and target before changing it. A connected GM must be present for remote creature updates.

## Installation for testing

Use the files from branch `feature/questkernel-native-core` as your working module, reload the Foundry world, and enable **Kernel's Weapon Mastery**. Do **not** enable the published version and the standalone rewrite simultaneously (they have the same module ID).

For live testing, verify each mastery against owned and non-owned targets, walls, large creatures, saving throws, attack mode overrides, concentration and turn transitions. The scripted checks do not replace this.

## Ownership

Developed as a self-contained QuestKernel module. Source and rules decisions are controlled within the QuestKernel repository.
