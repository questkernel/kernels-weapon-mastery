# Kernel's Weapon Mastery — Changelog

## 3.0.2 - Foundry 14.370 / D&D5e 6.1.1 and simplified Push (20 November 2026)

- Updated the module compatibility, internal version, ZIP download URL, installation notes and badges for Foundry VTT 14.370 and D&D5e 6.1.1.
- Push: Replaced v3.0.1's preliminary grid snapping and whole-cell restrictions with one direct native token movement request, preserving the selected 5-foot or 10-foot distance. This also supports partial-cell moves on coarse-grid scenes.
- No custom wall or token collision test is made; Foundry remains responsible for constraining the actual movement. A partial native movement counts as success. Native rejection is reported without falsely attributing it to a particular obstacle.
- Retained the authenticated SocketLib movement path, actual attacking-token resolution and v3.0.1 Nick and other mastery fixes.
- Automated tests cover direct movement on 5-, 10- and 50-foot grids, off-grid positioning, Foundry-rejected and partial movement, permissions, and the existing mastery behaviours. Live GM/player verification is still recommended before running a session.

## 3.0.1 — Native mastery fixes and Push grid-scale handling (31 October 2026)

**Public release.** Packaged module ZIP and installable `module.json` are available under [v3.0.1](https://github.com/questkernel/kernels-weapon-mastery/releases/tag/v3.0.1).

- **Push:** Replaced the previous multi-step movement attempts with one collision-constrained native Foundry `TokenDocument.move()` operation, executed through the authenticated SocketLib GM request. The module uses the selected attacker token rather than guessing among copies of the same actor.
- **Scene scale:** Push only moves an exact number of whole grid squares. On 5-ft grids, 5-ft and 10-ft Push move one and two squares respectively. On 10-ft grids, 5-ft Push is rejected with an explanatory toast and 10-ft Push moves one square. On grids larger than 10 ft, both choices are rejected with “Push failed as grid scale exceeds 10ft.” No fractional-square moves, grid rounding up, teleports or collision bypasses.
- **Failure reporting:** Player receives a clear Push warning for unsuitable grid scale, native movement rejection, unavailable source token or an unauthorised GM operation. Cancel makes no movement request.
- **Nick:** Reminder appears when the player attacks with a mastered Nick weapon, before the optional damage dialog, even when another Light weapon is not equipped. It does not roll an extra attack or damage automatically.
- **Regression tests:** Cover the GM/player SocketLib boundary, owner permission, scene scaling including Otari's 50-ft grid, blocked and partially constrained movement, ambiguous attack sources, Nick reminders and existing native mastery flows.

All eight masteries remain available without Midi-QOL. Foundry v14.369+, D&D5e 6.0+ and SocketLib 1.1.4+ are required. Smart 5e Automation is optional.

## 3.0.0 — Standalone native combat release (26 October 2026)

- Removed the Midi-QOL integration. All eight 2024 PHB weapon masteries run through native D&D5e 6 and Foundry v14 combat APIs.
- SocketLib is the only required module for authenticated GM-side movement, NPC damage and Active Effects.
- Cleave: a separate native attack against a player-chosen eligible second creature, with its own dice-only damage card on a hit.
- Graze: damage equal to the attacking ability modifier on a miss.
- Nick: chat reminder for the extra Light-weapon attack rather than automatic attack/damage.
- Push: player chooses a distance; the GM client runs native token movement.
- Sap, Slow, Topple and Vex: native effects or saves.
- NPC weapon mastery is a configurable, free part of the module.
- Published under the [QuestKernel Weapon Mastery Free Software Licence Agreement](LICENSE); free-use proprietary licence, not MIT or open source.

