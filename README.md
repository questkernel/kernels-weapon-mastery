# Kernel's Weapon Mastery

Bring the 2024 D&D 5e Weapon Mastery rules into your Foundry battles. Your choice of weapon matters: knock enemies down, push them back, slow them, or leave them open for another hit. Kernel's Weapon Mastery handles many of those effects during combat and gives you clear choices when a decision is needed.

**For players:** use a weapon you have selected for mastery and fight as normal. The module follows your attack and shows the result in chat. **For GMs:** there's an optional setting to let NPCs use their weapons' mastery properties without editing every monster sheet.

[![Features](https://img.shields.io/badge/Features-3c7ea8?style=for-the-badge)](#what-it-does) [![Masteries](https://img.shields.io/badge/8_Masteries-8b5cf6?style=for-the-badge)](#the-eight-masteries) [![Install](https://img.shields.io/badge/Install-2a9369?style=for-the-badge)](#installation) [![GM%20Settings](https://img.shields.io/badge/GM_Settings-b7791f?style=for-the-badge)](#gm-settings)

## What it does

- Uses the mastery listed on your weapon, including many enchanted or imported versions of familiar weapons.
- Offers help with **Cleave, Graze, Nick, Push, Sap, Slow, Topple and Vex**.
- Shows straightforward results in chat instead of making you track every effect yourself.
- Lets the GM automate conditions and Push movement, or handle those parts manually.
- Can hide NPC names and AC from player-facing mastery messages.
- Works with Midi-QOL and its normal combat flow.

## The eight masteries

| Mastery | What it means in a fight |
| --- | --- |
| **Cleave** | Carry a powerful hit through to another nearby enemy. |
| **Graze** | Deal a little damage even when an attack misses. |
| **Nick** | Make a qualifying Light-weapon follow-up attack as part of your Attack action. |
| **Push** | Drive an enemy away from you. |
| **Sap** | Make an enemy's next attack harder to land. |
| **Slow** | Reduce an enemy's movement speed. |
| **Topple** | Force a saving throw or knock an enemy prone. |
| **Vex** | Set up advantage on your next attack against the same target. |

The module follows the weapon mastery rules; it does not grant every character mastery with every weapon. Some outcomes still need a GM decision, especially if movement is blocked.

## Installation

**You need:** Foundry VTT v14 (minimum **14.367**), the D&D 5e system (minimum **5.3.3**) and **Midi-QOL** (minimum **14.0.12**). The current release was tested previously on Foundry 14.368 and D&D 5e 6.0.3; the NPC option also has automated access tests.

1. Install and enable Midi-QOL with its own required dependencies.
2. In Foundry's **Add-on Modules** setup screen, choose **Install Module**.
3. Paste the manifest URL below and install Kernel's Weapon Mastery.
4. Enable the module in your world and reload.

```text
https://github.com/questkernel/kernels-weapon-mastery/releases/latest/download/module.json
```

The release must be publicly accessible for other Foundry users to install it this way. Until the repository or release files are made public, the link above only works for people with access.

For a manual installation, extract the release ZIP so the file sits at `Data/modules/kernels-weapon-mastery/module.json`.

## Getting started

**Player characters:** select your mastered weapons under **Configure Weapon Proficiencies → Mastery** on your character sheet. Having a weapon with a mastery property is not enough by itself. If your weapon can use an alternative mastery on a particular attack, the module uses the selected attack mastery where supported.

**NPCs:** the GM can enable **Grant Weapon Mastery to NPCs** under Module Settings. NPCs can then use the recognised mastery properties of weapons they attack with; you don't need to update their proficiency selections. It is **off by default** and doesn't change character mastery or write to monster sheets. A weapon with no recognised mastery still gets none.

## GM settings

| Setting | Use |
| --- | --- |
| **Grant Weapon Mastery to NPCs** | Let NPCs use the mastery on their weapons without individual selections. |
| **Hide NPC names/AC** | Keep hidden monster information out of player-facing mastery messages. |
| **Whisper mastery detail to GM** | Send the GM additional combat detail privately. |
| **Auto-apply conditions/effects** | Apply supported mastery effects automatically. |
| **Auto-move Push targets** | Move targets when possible; otherwise the GM can move them. |
| **Public mastery cards** | Show brief chat results or turn the extra cards off. |
| **Warnings and debug logging** | Control helpful notices and technical diagnostics. |

## Compatibility and notes

- Uses the 2024 D&D 5e Weapon Mastery rules and Midi-QOL. The official Player's Handbook module and Dice So Nice are optional.
- For D&D 5e 6, Graze and Cleave damage uses Midi-QOL's normal damage controls where applicable.
- Push follows the square grid and checks for blocked movement.
- Homebrew weapons need a valid weapon mastery property, or an identifiable standard weapon to inherit a recognised default.
- If a wall, token, permission or workflow prevents automatic resolution, the GM may need to handle the effect manually.
- The module is a single edition. There is no separate Free or Premium package.

## Support and updates

Report issues on the [GitHub issue tracker](https://github.com/questkernel/kernels-weapon-mastery/issues). Include your Foundry, D&D 5e and Midi-QOL versions and a description of what happened.

For changes between versions, see the [changelog](CHANGELOG.md). Kernel's Weapon Mastery is QuestKernel software supplied under the [licence](LICENSE); publishing the package does not make the code open source.
