# Kernel's Weapon Mastery — Changelog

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
