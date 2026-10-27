
[![QuestKernel](https://img.shields.io/badge/QuestKernel-Website-6f42c1?style=flat-square&logo=googlechrome&logoColor=white)](https://questkernel.co.uk)
[![YouTube](https://img.shields.io/badge/QuestKernel-YouTube-FF0000?style=flat-square&logo=youtube&logoColor=white)](https://www.youtube.com/@gingergruff)
[![GitHub Release](https://img.shields.io/github/v/release/questkernel/kernels-weapon-mastery?style=flat-square&label=Latest%20Release&color=22c55e)](https://github.com/questkernel/kernels-weapon-mastery/releases/latest)

[![Foundry VTT](https://img.shields.io/badge/Foundry%20VTT-14.369-orange?style=flat-square)](https://foundryvtt.com/)
[![D&D5e](https://img.shields.io/badge/D%26D5e-6.0.6-b22222?style=flat-square)](https://github.com/foundryvtt/dnd5e)
[![SocketLib](https://img.shields.io/badge/SocketLib-1.1.4%2B-5865F2?style=flat-square)](https://github.com/manuelVo/foundryvtt-socketlib)

[![Weapon Masteries](https://img.shields.io/badge/2024%20Masteries-8%2F8-gold?style=flat-square)](https://github.com/questkernel/kernels-weapon-mastery)
[![NPC Support](https://img.shields.io/badge/NPC%20Mastery-Included-blueviolet?style=flat-square)](https://github.com/questkernel/kernels-weapon-mastery)
[![Licence](https://img.shields.io/badge/Licence-Free%20to%20Use-00897B?style=flat-square)](https://github.com/questkernel/kernels-weapon-mastery/blob/main/LICENSE)
[![Issues](https://img.shields.io/github/issues/questkernel/kernels-weapon-mastery?style=flat-square&label=Issues&color=blue)](https://github.com/questkernel/kernels-weapon-mastery/issues)

# Kernel's Weapon Mastery

**Standalone, native 2024 D&D 5e weapon masteries for Foundry VTT v14.**

All eight PHB masteries work through the **Foundry v14 / D&D5e 6** combat APIs. 

## Requirements

- **Foundry VTT 14.369+**
- **D&D5e 6.0+** (verified on **6.0.6**)
- **SocketLib 1.1.4+** enabled
- QuestKernel Smart 5e Automation is optional. If enabled, it can open the system's ordinary damage dialog after attacks; Weapon Mastery does not require it.

## The eight masteries

| Mastery | Gameplay |
| --- | --- |
| **Cleave** | On a hit, the attacking player chooses a second eligible creature within 5 feet of the original target and within weapon reach. QuestKernel rolls the extra attack with the actual weapon. **On a hit, a separate damage card uses weapon dice only, with no flat damage modifiers**. Critical hits double the dice. To facility roleplay such as curses etc, Includes allies in the available targets; choosing an ally is entirely voluntary. |
| **Graze** | On an attack miss, applies the attacking ability modifier as weapon-type damage.|
| **Nick** | Posts a chat reminder on a qualifying Light-weapon attack. The player chooses a different Light weapon and rolls it normally. Once per combat turn. |
| **Push** | The attacking player selects 5 feet, 10 feet or Cancel. With GM-approved movement enabled, the GM client attempts collision-aware native Foundry token movement. |
| **Sap** | Applies a native effect imposing disadvantage on the next attack until consumed or expired. |
| **Slow** | Applies a native Active Effect reducing movement speeds by 10 feet for the effect duration. |
| **Topple** | Requests the target's Constitution saving throw against 8 + proficiency bonus + attack ability modifier; a failure applies Prone when automatic conditions are enabled. |
| **Vex** | Creates a target-specific native advantage effect for the attacker's next attack against that creature. |

## How to enable mastery

For a player character, open the D&D5e sheet's **Configure Weapon Proficiencies → Mastery** controls and select mastered weapon types. Equipping a mastery weapon alone does not grant mastery entitlement. The module recognises base weapon identifiers on named, silvered, enchanted and imported weapon copies.

**NPC mastery** The GM can enable **NPC Weapon Mastery** under the module's world settings - This enables weapon mastery for any NPC that has the relevant weapon in it's inventory.

## Combat workflow

1. Select the creature you are attacking and roll your normal D&D5e weapon attack.
2. The module checks your mastery entitlement and the attack result.
3. Where appropriate, it applies the native effect or opens the choice dialog. Nick posts a chat reminder without interrupting the player.
4. For targets whose documents players cannot modify, the module uses SocketLib to ask a connected GM client to perform the validated change. No GM prompt is required.
5. D&D5e produces the normal attack/damage cards. Cleave has its own separate damage card.

## Settings

- **NPC Weapon Mastery** (off by default).
- **Hide NPC Information** (on by default): anonymises enemy references in player-facing mastery messages.
- **Public Cards**: brief supplementary cards or off. Nick's actionable reminder uses its own chat card.
- **Auto-Apply Conditions**: native conditions and temporary effects.
- **Auto-Move Push Targets**: enabled by default; disabling leaves Push positioning to the GM.
- **Mastery Selection Warnings**, **No-Target Warnings** and **Debug Logging**.

## Installation

In Foundry **Add-on Modules → Install Module → Manifest URL**, paste:

`https://github.com/questkernel/kernels-weapon-mastery/releases/latest/download/module.json`

Enable SocketLib and Kernel's Weapon Mastery in your D&D5e world.

## Notes and limitations

- The module is intended for D&D5e 2024 weapon mastery mechanics, not blanket combat automation, automatic damage to every attack, or automatic spell targeting.
- Native Foundry token movement respects scene and wall constraints; forced Push can legitimately fail where movement is blocked.
- The attack/damage dialog chain is optionally supplied by **QuestKernel Smart 5e Automation**.
- If a weapon mastery does not activate, first verify actor mastery selection, a visible selected target, and the weapon's actual base item.
- The GM must be connected for player-triggered NPC document changes.

## Licence and support

**Free to use**, subject to the supplied **QuestKernel Weapon Mastery Free Software Licence Agreement** in [LICENSE](LICENSE). This is a proprietary free-use licence.

Issues: https://github.com/questkernel/kernels-weapon-mastery/issues
