# Changelog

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
