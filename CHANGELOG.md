# Changelog

## 3.0.0-dev.1 — QuestKernel Native Weapon Mastery Core

- Created `feature/questkernel-native-core` from development history without altering `main` or `dev`.
- Replaced the previous integration layer with a self-contained D&D5e 6 combat engine.
- Removed the external combat module requirement, executable integration script and its legacy regression suite.
- Eight native handlers: Cleave, Graze, Nick, Push, Sap, Slow, Topple and Vex.
- Uses native D&D5e attack/damage rolls and saves, native Foundry Active Effects, v14 TokenDocument.move for collision-aware forced Push, and authenticated QuestKernel socket messages for off-owner actors.
- Preserved player mastery selection, optional NPC mastery, anonymous monster labels and GM control of effects.
- Added native unit-level regression checks. **Not yet validated in live Foundry combat or promoted to production.**

## 2.2.3-dev.4 — Diagnose unsuccessful Push without changing movement

- Replace the ambiguous Push failure toast with a distinct branch identifier: missing attacker/target, invalid direction, Foundry rejecting movement, or Midi not confirming the remote GM movement.
- Log the movement outcome, target UUID, attempted position, GM context and movement state to the browser console for diagnosis.
- No change to token movement calls, collision settings, mastery triggers or other mastery effects.
- Diagnostic-only dev build; not release-ready until verified with a real Foundry 14.369 / D&D5e 6.0.6 workflow.

## 2.2.3-dev.3 — Use Foundry v14 movement lifecycle for Push confirmation

- Correct the player-side Push confirmation to listen for the official v14 moveToken hook, which carries passed movement waypoints, rather than the generic updateToken hook used by the earlier workaround.
- Compare committed TokenDocument._source coordinates when the rendered token/document position is still animating.
- Retain Midi-QOL's existing GM-socket movement, collision checking and Large-token grid alignment; allow remote updates to reach the player before reporting an unconfirmed push.
- Test movement confirmations with no Midi return value, unchanged animated x/y, blocked paths, unrelated tokens and movement plans with no passed waypoints.
- Note: The D&D 5e 6 public Midi-QOL distribution is now v14.6.x; the installed 14.0.12-dnd6.23 is a custom compatibility build. Do not silently replace it or raise the release minimum until that migration is verified.

## 2.2.3-dev.2 — Correct Push movement confirmation

- Use the Foundry v14 TokenDocument.move() completion boolean for GM pushes, even when the token's local x/y coordinates have not refreshed yet.
- For player-triggered Push via Midi-QOL's GM socket, observe the specific target's updateToken position event when the helper returns no completion status; allow a brief propagation window.
- Report a blocked/failed Push only when neither the movement API nor a real token position change confirms movement. Remove listeners and timers after each request.
- Preserve the collision-aware token movement, Large-token snapping, and all other masteries.
- Extend tests for animated GM movement, asynchronous player movement, unrelated token updates, and real failures.

## 2.2.3-dev.1 — Push movement on Foundry v14

- Restored collision-aware automatic Push on the GM client through Foundry's native TokenDocument.move lifecycle, retaining forced movement and wall/token blocking.
- Player-initiated Push uses Midi-QOL's GM execution with an explicit TokenDocument UUID.
- Treat movement as successful only when Foundry reports a movement or the document position actually changes. A blocked or unresolved move now warns rather than claiming success.
- Snap token top-left coordinates to grid vertices so Large (2x2) targets do not become offset by half a grid space.
- Added GM, player, diagonal, large-token, partial/blocked and silent-Midi-failure regression tests.
- Dev source version only; the module's release download URL remains pointed at the last published stable release (v2.2.2) pending a new release.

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

## 2.2.1-dev.4

### Branding

- Removed the “Free” edition branding. Kernel's Weapon Mastery is now the single maintained edition; the stable module id remains `kernels-weapon-mastery`.

### Damage application

- Restored Midi-QOL damage-application trays for Graze and Cleave on D&D 5e 6 by marking damage-only cards as Midi workflow messages and recording their explicit typed D&D 5e targets.
- Cleave now keeps its adjusted damage roll on the Midi-QOL damage-only card instead of also posting a duplicate plain roll that cannot expose Midi damage controls.
- Graze summary wording no longer states that damage was already dealt when Midi-QOL is configured for manual application.

## 2.2.1-dev.3

### Dependency correction

- Reverted the extra direct DAE, libWrapper, and socketlib requirements added in dev.2.
- Weapon Mastery Free directly requires only Midi-QOL; Midi-QOL owns its own dependency chain.
- Removed the unnecessary verified-version constraint from the Midi-QOL relationship while retaining the 14.0.9 minimum, avoiding false incompatibility with compatibility-suffixed Midi builds.
- No automation behaviour changed.

## 2.2.1-dev.2

### Dependencies

- Made the complete runtime dependency chain explicit in `module.json`: Midi-QOL, DAE, libWrapper, and socketlib.
- Updated the README to distinguish required dependencies from the optional D&D Player's Handbook and Dice So Nice modules.
- No Weapon Mastery automation behaviour changed in this revision.

## 2.2.1-dev.1

### Compatibility

- Verified against Foundry VTT 14.368, D&D 5e 6.0.3, and Midi-QOL 14.0.12.
- D&D 5e 6 attack rolls now prefer the mastery selected for that specific attack, including alternate mastery choices such as Tactical Master.
- Sap, Slow, and Vex now create native D&D 5e 6 Active Effect v2 documents with typed `system.changes`.
- Slow uses the D&D 5e 6 `system.attributes.movement.speeds.*` fields while retaining the 5.3 compatibility path.
- D&D 5e 6 delegates source-turn effect expiry to the system's native `sourceStart` / `sourceEnd` lifecycle instead of rescanning world actors.
- Topple's Prone fallback uses the current D&D 5e status-effect document API.
- Removed the v14-obsolete async roll-evaluation option and the legacy V1 Dialog fallback.
- Limited the legacy `HTMLElement#find` compatibility shim to D&D 5e 5.3 so D&D 5e 6 does not patch the global DOM prototype.

### Chat

- Reworked mastery result cards to use current D&D 5e chat-card structure, fonts, spacing, description treatment, and theme variables.
- Removed hard-coded parchment colours and broad `!important` overrides so cards follow the active Foundry/D&D chat theme.

## 2.2.0

### Fixed

- Updated Cleave to use Midi-QOL 14's current `hitsChecked` hook and `completeItemUse` argument structure.
- Cleave now retains a negative ability modifier, includes a weapon's magical bonus, and applies critical damage dice to the adjusted follow-up damage roll.
- Waits for Midi-QOL damage-only workflows to finish and no longer uses the deprecated `itemCardId` option.
- Push now uses Midi-QOL's collision-aware GM movement instead of writing unchecked token coordinates.
- Topple now uses the dnd5e 5.3 saving-throw configuration API and does not apply Prone when a save cannot be rolled.
- Sap, Slow, and Vex respect the auto-apply setting, replace duplicate mastery effects, and expire at the correct source-turn boundary.
- Nick now offers actor owners a once-per-turn chat action for a qualifying different Light weapon, using dnd5e's offhand attack modes and the Two-Weapon Fighting identifier to calculate the ability modifier correctly.
- Nick uses a unique key for every out-of-combat weapon use, preventing the first reminder from permanently suppressing or disabling later extra attacks.
- Cleave now de-duplicates Midi-QOL's completion hooks per attack rather than per weapon activity, allowing it to trigger again on later turns or attacks.
- Graze and blocked-mastery notices now use the same per-attack workflow identity, so a repeated attack-roll total cannot suppress a later result.
- Restricted module socket requests to validated mastery operations and rebuilt effect/DC data from Foundry documents on the GM client.
- Escaped all mastery card line and note content before rendering.

### Release

- Marked the package as the Free edition and added the supplied QuestKernel setup artwork.
- Added public manifest, download, issue, changelog, media, and licence metadata.
- Replaced development-candidate documentation with release installation, requirements, settings, limitations, support, and proprietary licence information.

## 2.2.0-dev.9

- Removed blocked-mastery chat cards from player-facing chat.
- Replaced them with an optional concise notification.
- Kept raw mastery matching keys in debug console output only.
- Stopped compendium/source UUIDs being treated or displayed as weapon keys.

## 2.2.0-dev.8

- Uses `system.traits.weaponProf.mastery.value` as the sole Weapon Mastery access gate.
- No longer requires a class/feat item named Weapon Mastery or Weapon Master.
- No longer uses `item.system.proficient`, which is frequently `null` on valid PHB weapons.
- Only the weapons checked in Configure Weapon Proficiencies can trigger mastery automation.
- Excludes `weaponProf.mastery.bonus` because it stores alternate mastery properties, not selected weapons.

## 2.2.0-dev.7

* Restored the original permissive mastery behaviour: the mastery recorded on the weapon is authoritative by default.
* Disabled the new feature, selected-choice, and proficiency gates by migration as well as by default; they remain optional settings.
* Fixed stock PHB weapons such as Halberd being rejected because `system.proficient` is exported as `null`.
* Added the reliable `midi-qol.postCheckHits` Cleave trigger so Cleave no longer depends on damage-complete hooks.
* Added a visible warning when Cleave is detected but no legal second creature is in range.
* Isolated the renamed module from the legacy global object and warns when the old `weapon-mastery-free` package is still active.

## 2.2.0-dev.6

### Fixed

* Cleave no longer relies on `MidiQOL.findNearby` disposition strings, which could return no candidates for a valid Halberd or Greataxe hit without throwing an error.
* Cleave now scans scene tokens directly and offers every visible second creature that is within 5 feet of the first target and within the attacking weapon's reach.
* Cleave workflow de-duplication now occurs only after a confirmed hit and at least one valid second target have been found, preventing an incomplete early hook from consuming the later valid hook.
* The confirmed first target is preserved at `AttackRollComplete`, so Cleave still resolves when Midi-QOL clears `hitTargets` before its damage or roll-complete hooks.
* Added a delayed hit-stage fallback for manual-damage and hook-skipping Midi-QOL configurations while retaining damage-complete and `RollComplete` triggers.

## 2.2.0-dev.5

### Fixed

* Weapon mastery is now read from the live `system.mastery` field, activity/workflow data, dnd5e's per-activity `flags.dnd5e.last.*.mastery` cache, and the standard weapon fallback table.
* Glaive (Graze) and Halberd (Cleave) no longer fail merely because Foundry did not persist the actor's selected mastery weapon in the expected character-sheet field.
* Added base-item detection through identifiers, compendium/source IDs, and weapon names for enchanted or imported copies.
* Added a Midi-QOL `RollComplete` fallback for Cleave when a configuration does not emit a damage-complete hook.

### Changed

* The weapon item's mastery field is authoritative by default. Actor selected-weapon gating remains available in module settings but is disabled during the dev.5 migration.

## 2.2.0-dev.4

### Fixed

- Nick now posts its reminder at attack start instead of waiting for a hit target. Misses, untargeted rolls, and dnd5e activity target prompts can no longer suppress the Nick reminder card.
- Nick no longer depends on writing a per-turn actor flag before posting the card, avoiding permission/document-update failures that could stop the reminder.
- Nick still de-duplicates once per combat turn and whispers GM detail showing weapon keys and actor mastery choices.


## 2.2.0-dev.3

### Fixed

- Silvered, +1, and other templated PHB weapon copies now resolve back to their underlying weapon key where possible. Example: Silvered Scimitar still resolves as Scimitar and therefore Nick.
- Weapon Mastery feature gating now accepts real actor mastery choices as proof of access, even when the dnd5e sheet did not create a separate feature item named Weapon Mastery.
- Added PHB weapon mastery fallback inference for weapon copies that no longer expose the core item mastery field after a template is applied. Explicit item/system/flag mastery data still takes priority.


## 2.2.0-dev.2

### Changed

- Cleave now posts the adjusted damage roll to chat before damage is applied.
- The Cleave result card now shows the adjusted formula, total, and confirms the ability modifier was not added.
- Resistance/immunity is still left to Midi-QOL after the adjusted roll is handed over for damage application.

## 2.2.0-dev.1

Development release pass for the free public version.

### Added

- Added package rename work for `kernels-weapon-mastery`.
- Added actor mastery-choice gating.
- Added weapon-proficiency gating.
- Added blocked-mastery warnings for cases where the actor has the feature but the weapon is not allowed.
- Added GM detail output showing why a mastery was blocked.
- Added exposed settings for selected mastery checks, weapon proficiency checks, blocked warnings, Push auto-move, and startup notice.

### Changed

- Cleave now rolls the follow-up attack separately, then applies adjusted weapon damage without the positive ability modifier.
- Cleave damage is handed to Midi-QOL after the adjustment, so resistance should be applied to the corrected damage amount rather than the original full hit damage.
- Push can now either auto-move the target or leave movement to the GM.
- Startup notification is now optional and off by default.

### Fixed

- Fixed the core issue where having a Weapon Mastery feature could allow every weapon mastery on every weapon item.
- Fixed Cleave damage order for resistance cases.
- Improved Topple prone application by trying multiple Foundry/dnd5e condition methods and confirming whether Prone was actually applied.
- Topple cards now show whether Prone was applied after a failed save.

### Still needs live testing

- Confirm the dnd5e sheet stores selected mastery choices in `system.traits.weaponProf.mastery.value` / `bonus` for different classes and feats.
- Test Cleave with resistance, vulnerability, immunity, and magical/non-magical B/P/S resistance.
- Test Topple as player and GM with linked and unlinked tokens.
- Test Rogue/Fighter/Barbarian-style feature sources.
- Test homebrew weapons with no `baseItem`; these may need manual flags or sheet selections to match.

## 2.1.3-qk-midi-hotfix

Baseline before the public release cleanup pass.

### Added

- Midi-QOL workflow support for Weapon Mastery effects.
- Chat output for mastery results.
- GM-facing handling for hidden information where needed.
- Graze fallback handling for cases where damage-only workflows do not complete cleanly.

### Known Issues

- The module still used the older package id: `weapon-mastery-free`.
- Cleave damage calculations could apply resistance to full damage instead of adjusted Cleave damage.
- Weapon Mastery feature detection could grant automation for any weapon with a mastery property.
- Topple could fail to apply Prone after a failed save.
- Documentation was not complete.
