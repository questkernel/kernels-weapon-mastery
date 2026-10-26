# Kernel's Weapon Mastery — Changelog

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
