# Kernel's Weapon Mastery — Changelog

## 3.0.0-dev.6 — Cleave/Nick repeat correctly outside combat

- Fixed free-play mastery tracking: `game.time.worldTime` does not advance for each attack, so the former free-play turn key permanently blocked repeated Cleave attempts.
- Cleave and Nick now impose once-per-turn restrictions **only when the actor participates in an active combat encounter**. Outside combat, each independent qualifying attack can trigger the mastery.
- In combat, Cleave remains limited to one use per encounter turn, including reactions, and resets when the round/turn changes.
- Regression tests cover three consecutive free-play Cleaves with world time unchanged, repeated free-play Nick attacks, same-turn combat blocking, new turns/rounds and unrelated combats.
- Existing Cleave secondary dice-only damage and SocketLib handling are unchanged.



## 3.0.0-dev.5 — Move general damage dialog chaining into Smart 5e

- Remove Weapon Mastery's duplicate attack-to-damage popup implementation and related world setting.
- Optionally await Smart 5e Automation's generic native damage dialog before showing Cleave/Push and other mastery decisions.
- Cleave and Nick mark their own secondary attack rolls to suppress generic duplicate damage prompts.
- Keep all eight native mastery rules and SocketLib-authorized NPC changes independent of Smart 5e.
- Update regression suite for optional delegation and secondary-attack suppression.


## 3.0.0-dev.4 — Native attack-to-damage workflow for D&D5e 6.0.6

- Verified active Foundry v14 D&D5e system is on `D:\Foundryvtt_node24\Data` (6.0.6), not the older 5.3.3 installation on `C:` or Node22.
- Uses core D&D5e 6 `dnd5e.postRollAttack` (after ammunition consumption) to offer the original native Damage dialog after the attack, avoiding an extra chat-card click.
- Damage dialog follows confirmed hits, skips confirmed misses and remains available for hidden/unknown AC; carries attack ability, attack mode, ammunition and critical-hit data.
- Preserves player-only Cleave attack and separate dice-only Cleave damage; no duplicate normal damage dialog on secondary Cleave/Nick attacks.
- Adds **Prompt Damage After Attack** setting (on by default), without imposing any combat automation dependency.
- Added automated checks for hit, miss, critical, unknown AC, opt-out, and secondary-attack suppression. Live Foundry UI testing remains required.


## 3.0.0-dev.3 — Cleave gets its own dice-only damage roll

- After a successful primary hit, the attacking player chooses an eligible second creature.
- Cleave's second attack uses the original D&D5e weapon activity, not a detached copy with a negative damage offset.
- On a second hit, a **separate D&D5e damage chat roll** contains only base weapon dice (e.g. greataxe 1d12, critical 2d12). No STR/DEX, magical flat bonus or situational damage modifier is included.
- No extra damage roll is created if the second attack misses.
- NPC labels remain masked where configured; Cleave uses no GM socket or authorisation.
- Regression tests cover hit, miss, critical dice, modifier exclusion and player ownership.
- Development only: live Foundry verification still required.


## 3.0.0-dev.2 — Native Push and player-owned combat dialogs

- Player rolls a qualifying attack and receives the **Push** distance dialog on their own Foundry client (5 feet, 10 feet, or Cancel).
- On confirmation, **SocketLib** uses a verified sender identity to request a native `TokenDocument.move()` on the GM client, respecting walls and occupied spaces.
- The original player receives the **actual GM-side result** and is warned if movement was blocked; cancellation never moves a token.
- **Cleave** target selection and second attack run directly for the attacker, without involving the GM in the attack roll.
- Added regression tests for confirmed movement, blocked movement, cancellation, forged sender denial, and player-side Cleave.
- No external combat automation dependency. SocketLib is used strictly for remote-authorised document changes.

## 3.0.0-dev.1 — Standalone QuestKernel Combat Core

- Built a new native D&D5e 6 combat implementation for all eight 2024 Weapon Masteries: Cleave, Graze, Nick, Push, Sap, Slow, Topple and Vex.
- Uses core D&D5e attack/damage hooks and documents, Foundry Active Effects, native saving throws and forced token movement.
- Supports normal PC weapon mastery selections, enchanted weapon identity, optional NPC mastery, and privacy-safe result cards.
- Created the isolated `feature/questkernel-native-core` development branch, leaving the published release untouched.

**Status:** Development branch, not a published or live-combat-verified release.
