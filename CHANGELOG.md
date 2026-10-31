# Kernel's Weapon Mastery — Changelog

## 3.0.1-dev.6 — Whole-square Push only (development)

- Replaced dev.5's unintended fractional-cell Push displacement. **Push may move only complete grid squares and must never round a shorter movement upward.**
- On 5ft grids, Push 5ft = one square and Push 10ft = two squares; on 10ft grids, Push 5ft is rejected with an explanatory player toast and Push 10ft = one square.
- On scenes with grid distances greater than 10ft (including Otari's 50ft grid), both Push distances are rejected without attempting any movement, with the exact player toast: “Push failed as grid scale exceeds 10ft.”
- If the selected distance does not resolve to whole grid squares, reject it with an explicit reason. Keep a single native Foundry movement operation and its wall constraints for valid moves.
- Revised regression tests cover the 5ft-on-10ft rejection, 10ft-on-10ft movement, 5ft/10ft-on-50ft rejection and actual toast contents; syntax and tests passed on RIG. Live multiplayer test still outstanding.

## 3.0.1-dev.5 — Push on 50-ft and other large-scale scene grids (development)

- Reproduced the failure using the exported Otari scene's settings: 100 px cells, 50 feet per cell, no scene walls or movement regions.
- Stop forcing every 5/10-foot Push through grid snapping. When Push is shorter than a cell or otherwise a fractional number of cells, send its real pixel displacement as an **unsnapped** waypoint to native Foundry movement.
- Retain normal token-aware snapping for whole-cell pushes on conventional 5-ft combat maps; retain native wall constraints for either mode.
- Added Otari-scale regression coverage for 5-foot (10 px) and 10-foot (20 px) pushes alongside existing socket, permission, and movement tests.
- Tests pass on RIG. Live in-world test on Otari remains outstanding; no changes to the scene or its grid settings.

## 3.0.1-dev.4 — Rebuilt Push execution path (development, not released)

- Replaced the preceding Push movement/partial-move step loop with a single Foundry v14 TokenDocument.move call; core alone constrains walls, terrain and path completion. No direct position updates or separate collision algorithm.
- Removed the second weapon-reach/ranged-distance validation after a confirmed hit, including the false rejection of slightly off-grid adjacent tokens.
- Resolve the attacking token when the attack starts using its synthetic token or the unique controlled/active token; do not choose an arbitrary first token when multiple copies of an actor are present.
- Retained SocketLib's authenticated GM-side movement, legal target-size validation, user-selectable 5/10 feet, and explicit failure reasons.
- Replaced accumulated Push mocks with focused tests for unobstructed movement, native wall clipping, fully blocked movement, ambiguous attacker, synthetic token identity, range-independent confirmed hits, and unauthorised socket clients.
- Syntax and automated regression tests pass; **live Foundry player/GM wall-movement validation remains outstanding** before the change can be considered fixed.

## 3.0.1-dev.3 — Push diagnostics and collision handling (development patch)

- Corrected GM range validation for ranged Push weapons, including the Heavy Crossbow. Ranged attacks no longer fail a hard-coded 5-foot melee reach check.
- A 10-foot Push uses two native 5-foot moves, so a wall blocking the second square does not cancel the first; walls remain enforced by Foundry's movement engine.
- Push operations now return structured rejection reasons over SocketLib and show a specific message to the attacking player, instead of the unhelpful generic blocked/rejected warning. Other mastery operations keep their existing boolean result contract.
- Kept native TokenDocument snapping, which is supported in Foundry v14 through BaseToken; no wall-bypassing document updates.
- Added regressions for ranged Push, GM permission rejection, partial/blocked movement, and user-visible diagnostic reasons. JavaScript syntax and mocked tests pass. Live Foundry multiplayer and wall tests remain required.

## 3.0.1-dev.2 — Native Push movement reliability (development patch)

- Changed Push to use committed token-document positions and native token-aware snapping, rather than rendered positions and generic grid snapping.
- Removed obsolete/unsupported forced movement and token-collision parameters. Native Foundry v14 wall and surface constraints remain active.
- Recognise a wall-clipped movement as a partial Push if the token was actually displaced; report a blocked Push when it was not.
- Added optional GM debug details and regression tests for movement, snapping and collision outcomes.
- **Not publicly released:** requires live Foundry testing before release.

## 3.0.1-dev.1 — Nick reminder not appearing (development patch)

- Fixed a Nick reminder that was silently suppressed if the actor had not pre-equipped another eligible Light weapon.
- Nick now posts on the attacker's successful or missed roll with a mastered Nick weapon, even with no target or alternate equipped weapon; it explains that another Light weapon must be used for the extra attack.
- Nick's reminder posts **before** Smart 5e's optional native damage dialog; the reminder no longer depends on the player completing that damage dialog.
- Corrected equipped-weapon enumeration for Foundry `Collection` objects.
- Nick remains reminder-only: no weapon picker, automatic attack, damage roll or action consumption.
- Added regression coverage for the exact no-second-weapon scenario, pre-damage message ordering, and no duplicate messages.
- **Not publicly released:** pending live Foundry verification. `main` / public `v3.0.0` remain unchanged.



## 3.0.0 — Standalone native combat release (26 October 2026)

- **Removed Midi-QOL completely**: all eight mastery handlers use D&D5e 6 and Foundry v14 native attack rolls, damage cards, saves, Active Effects and movement.
- **SocketLib is the only required module**, for authenticated GM-side updates to NPC HP, effects and movement. QuestKernel Smart 5e Automation is optional.
- **Nick is now a chat-only reminder** when a qualifying Light-weapon attack occurs. It names available different Light weapons and explains action economy and damage modifiers. No automatic weapon selection, attack, damage or extra-action usage.
- Cleave: player selects a legal second target and makes a separate native attack, with a distinct weapon-dice-only damage card after a hit. Once per combat turn and repeatable on independent attacks outside combat.
- Push: player chooses 5/10 feet or Cancel, and core Foundry v14 collision-aware movement returns success/failure. No GM confirmation dialog.
- Graze, Sap, Slow, Topple and Vex use QuestKernel-native D&D5e damage, saves and effect resolution.
- NPC mastery remains optional **and is included with the free module**, not gated behind Patreon.
- Added comprehensive updated README, revised module page/wiki source and regression checks.
- **Breaking change:** requires Foundry 14.369+, D&D5e 6.0+, and SocketLib 1.1.4+. Midi-QOL is neither required nor a fallback.
- Licensed free-to-use under the included QuestKernel Free Software Licence, not MIT.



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
