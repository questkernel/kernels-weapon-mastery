# Kernel's Weapon Mastery — QuestKernel Core

Standalone implementation of the **eight 2024 D&D 5e Weapon Masteries** for **Foundry VTT v14.369 / D&D5e 6.0+**. There is **no external combat automation engine or fallback**. Foundry/D&D5e perform all combat and token movement; **SocketLib 1.1.4+** is the sole library dependency, used only for authenticated requests to the GM when players affect NPC tokens. QuestKernel owns attack detection, rule resolution, effects and secondary attacks.

## Development status

**3.0.0-dev.6 — isolated development branch `feature/questkernel-native-core`.** This is a native engine rewrite; not a tested production release. Keep your existing published version until live combat passes.

The module uses the stock system's `dnd5e.preRollAttack` and `dnd5e.postRollAttack` events, native `ActiveEffect` documents, native D&D5e saving throws, weapon activities and damage rolls, and SocketLib's verified caller identity for permissions. All secondary attacks use the D&D5e attack/damage activities.

## Native attack-to-damage dialog is provided by Smart 5e Automation

The independent **QuestKernel Smart 5e Automation** module (0.3.15-dev.1+) owns the generic attack-to-damage dialog. Weapon Mastery waits for its optional damage dialog before opening mastery decisions; with Smart 5e disabled, D&D5e's usual chat-card Damage button remains available.

The setting **Open Damage Dialog After Attack** lives exclusively in Smart 5e, enabled by default. Cleave's second attack uses its own separate dice-only damage card, without a duplicate normal damage popup. Weapon Mastery has no hard Smart 5e dependency.

## Masteries

| Mastery | Behaviour |
| --- | --- |
| **Cleave** | After a hit, the player chooses a second creature within 5 feet of the first and inside reach. A second attack roll uses the original weapon's D&D5e attack activity. **Only if that attack hits, a distinct D&D5e damage card rolls the weapon's base dice without any flat modifiers** (critical doubles dice). No GM socket or automatic damage activity. |
| **Graze** | On a miss, deals the nonnegative attacking ability modifier in weapon damage (no added magic bonuses). Auto-applied by the GM when connected. |
| **Nick** | While taking your Attack action, choose a different equipped Light weapon. Roll its additional attack as part of the action, once per turn, without a positive ability modifier to damage unless the actor has Two-Weapon Fighting. Requires an eligible Nick mastery and a selected target. |
| **Push** | After a qualifying hit, the attacker chooses **10 feet**, **5 feet**, or **Cancel**. SocketLib delegates only the authorised NPC movement to the GM; the GM uses Foundry v14 `TokenDocument.move()` with walls and token blocking enabled. The result is returned to the player, including blocked-movement failures. |
| **Sap** | On a hit, the target's next attack has disadvantage. |
| **Slow** | On a hit, all target movement speeds are reduced by 10 feet for the native effect duration. |
| **Topple** | On a hit, CON saving throw against DC 8 + attack ability modifier + proficiency; failure applies Prone if automatic effects are enabled. |
| **Vex** | On a hit, the attacker gains advantage on the next attack against that particular creature. |

Cleave and Nick are limited to once per combat turn when the actor participates in an active encounter. Out of combat, repeated independent attacks remain eligible even when Foundry world time is unchanged.

One target must be selected before attacking for hit-dependent mastery resolution. NPC weapon mastery is **optional and off by default**. Player characters must select their mastered weapons using their character sheet's **Configure Weapon Proficiencies → Mastery** controls. Enhanced or duplicated weapons retain their underlying weapon identity for mastery matching. Mastery alternatives selected in the stock attack dialog take priority.

## Settings

- **NPC Weapon Mastery** (off by default).
- **Hide NPC Information** (on): no enemy AC or names in player-facing mastery messages.
- **Public Cards**: brief result cards or off.
- **Auto-Apply Conditions**: create the native effect on the appropriate actor.
- **Auto-Move Push Targets**: request collision-aware token updates (or resolve manually).
- **Mastery Warnings**, **No-Target Warnings**, and **Debug Logging**.

## Multiplayer and permissions

**The attacking player receives the Cleave and Push dialogs.** Cleave rolls the additional attack on the attacker's client using the original D&D5e weapon activity, then creates a separate dice-only damage message if the second attack hits. It never asks the GM to roll it. On Push, the player chooses the distance and SocketLib makes a request to the active GM without opening a GM dialog. The GM validates the **socket-authenticated caller** (not an untrusted ID from request data), actor ownership, item/mastery, target size, and melee range before running Foundry's forced TokenDocument movement. SocketLib returns a success/failure result to the player; rejection does not claim success. A connected GM is required only for actions affecting creatures the player cannot directly modify.

## Installation for testing

Use the files from branch `feature/questkernel-native-core` as your working module, install/enable **SocketLib**, reload the Foundry world, and enable **Kernel's Weapon Mastery**. Do **not** enable the published version and the standalone rewrite simultaneously (they have the same module ID).

For live testing, verify each mastery against owned and non-owned targets, walls, large creatures, saving throws, attack mode overrides, concentration and turn transitions. The scripted checks do not replace this.

## Ownership

Developed as a self-contained QuestKernel module. Source and rules decisions are controlled within the QuestKernel repository.
