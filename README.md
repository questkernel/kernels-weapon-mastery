[![Latest release](https://img.shields.io/github/v/release/questkernel/kernels-weapon-mastery?display_name=tag&style=for-the-badge&color=22C55E)](https://github.com/questkernel/kernels-weapon-mastery/releases/latest)
[![QuestKernel](https://img.shields.io/badge/QuestKernel-Website-7C3AED?style=for-the-badge&logo=googlechrome&logoColor=white)](https://questkernel.co.uk)
[![YouTube](https://img.shields.io/badge/YouTube-QuestKernel-EA3323?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@gingergruff)
[![Foundry VTT](https://img.shields.io/badge/Foundry_VTT-14.370%2B-E97128?style=for-the-badge)](https://foundryvtt.com/)
[![D&D 5e](https://img.shields.io/badge/D%26D_5e-6.1.1-B22222?style=for-the-badge)](https://github.com/foundryvtt/dnd5e)
[![SocketLib](https://img.shields.io/badge/SocketLib-1.1.4%2B-5865F2?style=for-the-badge)](https://github.com/manuelVo/foundryvtt-socketlib)
[![Midi-QOL](https://img.shields.io/badge/Midi--QOL-Not_Required-178F63?style=for-the-badge)](https://github.com/questkernel/kernels-weapon-mastery#requirements)
[![Licence](https://img.shields.io/badge/Licence-Free_Use_%7C_Proprietary-64748B?style=for-the-badge)](LICENSE)

# Kernel's Weapon Mastery

**Standalone, native 2024 D&D 5e weapon masteries for Foundry VTT v14.**

All eight 2024 PHB weapon masteries use **Foundry v14 and D&D5e 6 native APIs**. No Midi-QOL dependency, combat automation framework or Patreon entitlement is required. SocketLib is the only required module; it executes authorised GM-side changes to tokens, HP and Active Effects.

## Requirements

- **Foundry VTT 14.370+**
- **D&D5e 6.1.1+** (verified on **6.1.1**)
- **SocketLib 1.1.4+** enabled
- Midi-QOL is **not required or used**.
- QuestKernel Smart 5e Automation is optional. If enabled, it can open the system's ordinary damage dialog after attacks; Weapon Mastery does not require it.

## The eight masteries

| Mastery | Gameplay |
| --- | --- |
| **Cleave** | On a hit, the attacking player chooses a second eligible creature within 5 feet of the original target and within weapon reach. QuestKernel rolls the extra attack with the actual weapon. **On a hit, a separate D&D5e damage card uses weapon dice only, with no flat damage modifiers**. Critical hits double the dice. Includes allies in the available targets; choosing an ally is entirely voluntary. |
| **Graze** | On an attack miss, applies the attacking ability modifier (minimum zero) as weapon-type damage. The GM client authorises any change to NPC HP. |
| **Nick** | Posts an **immediate informational chat reminder** when a mastered Nick weapon attacks, before the ordinary damage dialog—even if no other Light weapon is currently equipped. The player chooses a different Light weapon and target, and rolls it normally. **No weapon choice dialog, second attack roll, damage roll or automatic action use.** Once per combat turn; repeatable for separate attacks outside combat. |
| **Push** | On a qualifying hit, the player chooses **5 ft**, **10 ft** or **Cancel**. A single GM-authorised Foundry token move carries out the requested distance, without pre-snapping or module-side collision testing. Foundry retains responsibility for walls and surfaces, including partial or prevented movement. |
| **Sap** | Applies a native effect imposing disadvantage on the next attack until consumed or expired. |
| **Slow** | Applies a native Active Effect reducing movement speeds by 10 feet for the effect duration. |
| **Topple** | Requests the target's Constitution saving throw against 8 + proficiency bonus + attack ability modifier; a failure applies Prone when automatic conditions are enabled. |
| **Vex** | Creates a target-specific native advantage effect for the attacker's next attack against that creature. |

## Push and scene grid scale

After a qualifying hit, the attacker chooses a 5-foot or 10-foot Push. The module calculates a position directly away from the attacker and submits one ordinary movement request to Foundry VTT through an authenticated GM operation.

- No module-side collision check, token-overlap probe or preliminary grid snapping is performed.
- Movement is measured in scene units, even when a square represents 10 or 50 feet; a 5-foot Push does not become a 10- or 50-foot jump.
- Foundry's native movement engine still constrains walls, surfaces and other movement restrictions. A partial movement is accepted; a movement rejected by Foundry is reported without claiming a specific wall collision.
- Push does not teleport a target through walls or create a second coordinate-update fallback.
- The player is not required to spend movement speed for forced movement.

This approach supersedes the whole-grid restrictions introduced in version 3.0.1.

## How to enable mastery

For a player character, open the D&D5e sheet's **Configure Weapon Proficiencies → Mastery** controls and select mastered weapon types. Equipping a mastery weapon alone does not grant mastery entitlement. The module recognises base weapon identifiers on named, silvered, enchanted and imported weapon copies.

**NPC mastery is free and optional.** The GM can enable **NPC Weapon Mastery** under the module's world settings; it is off by default.

## Combat workflow

1. Select the creature you are attacking and roll your normal D&D5e weapon attack.
2. The module checks your mastery entitlement and the attack result.
3. Where appropriate, it applies the native effect or opens the **player-side** Cleave/Push choice dialog. Nick posts a chat reminder without interrupting the player.
4. For targets whose documents players cannot modify, the module uses SocketLib to ask a connected GM client to perform the validated change. No GM prompt is required.
5. D&D5e produces the normal attack/damage cards. Cleave has its own separate dice-only secondary damage card.

**Cleave and Nick cooldowns:** once per combat turn, with no frozen out-of-combat timer. Free-play attacks can independently trigger these features.

## Settings

- **NPC Weapon Mastery** (off by default).
- **Hide NPC Information** (on by default): anonymises enemy references in player-facing mastery messages.
- **Public Cards**: brief supplementary cards or off. Nick's actionable reminder uses its own chat card.
- **Auto-Apply Conditions**: native conditions and temporary effects.
- **Auto-Move Push Targets**: enabled by default; disabling leaves Push positioning to the GM.
- **Mastery Selection Warnings**, **No-Target Warnings** and **Debug Logging**.

## Installation

For the **latest packaged release**, open Foundry **Add-on Modules → Install Module → Manifest URL** and paste:

`https://github.com/questkernel/kernels-weapon-mastery/releases/latest/download/module.json`

**Private-repository limitation:** This GitHub repository is currently private. Foundry cannot download the manifest or ZIP from the URL above without authentication, so installing or updating from that URL currently fails. For local testing, manually place the kernels-weapon-mastery folder from the release ZIP into your Foundry user-data Data/modules directory and reload Foundry. The manifest URL can only be used for automatic installation after the release files have a publicly accessible download location.
Enable SocketLib and Kernel's Weapon Mastery in your D&D5e world. **Latest packaged release: [v3.0.2](https://github.com/questkernel/kernels-weapon-mastery/releases/tag/v3.0.2).** The manifest above fetches the latest GitHub release, including the matching versioned ZIP.

For the source and change history, see [main](https://github.com/questkernel/kernels-weapon-mastery/tree/main) and [CHANGELOG.md](CHANGELOG.md). If upgrading from the older Midi-dependent version, Midi-QOL is no longer required by Weapon Mastery. Do not disable Midi-QOL if other modules still depend on it.

## Notes and limitations

- The module is intended for D&D5e 2024 weapon mastery mechanics, not blanket combat automation, automatic damage to every attack, or automatic spell targeting.
- Native Foundry token movement respects scene and wall constraints; forced Push can legitimately fail where movement is blocked.
- The normal attack/damage dialog chain is optionally supplied by **QuestKernel Smart 5e Automation**.
- If a weapon mastery does not activate, first verify actor mastery selection, a visible selected target, and the weapon's actual base item.
- The GM must be connected for player-triggered NPC document changes.

## Licence and support

**Free to use**, including NPC masteries and paid GM sessions, under the [QuestKernel Weapon Mastery Free Software Licence Agreement](LICENSE). The repository is public and source-readable, but this is **proprietary free-use software, not MIT or an open-source licence**. Modification, redistribution and derivative works are restricted by the licence. There is no premium NPC extension.

Issues: https://github.com/questkernel/kernels-weapon-mastery/issues
