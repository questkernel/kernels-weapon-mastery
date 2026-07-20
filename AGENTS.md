# AGENTS.md — Weapon Mastery Free

## Repository Purpose

This repository contains **Weapon Mastery Free**, a QuestKernel module for **Foundry Virtual Tabletop**.

The module provides weapon mastery functionality for the D&D 5e system. It is already functional and is being prepared for a clean public release.

Treat the existing implementation as the source of truth. Do not redesign working behaviour merely because another structure would be cleaner or more familiar.

---

## Primary Goals

1. Preserve all currently working Weapon Mastery Free functionality.
2. Maintain compatibility with the current supported Foundry VTT v14 release.
3. Maintain compatibility with the current supported D&D 5e system release.
4. Fix confirmed defects with the smallest reliable change.
5. Keep the free edition clearly separated from any premium or experimental features.
6. Keep the repository suitable for public GitHub distribution and Foundry package installation.
7. Avoid speculative refactors, broad rewrites, unnecessary dependencies, and patch stacking.

---

## Mandatory Working Method

Before editing a file:

1. Read the relevant code path in full.
2. Identify the hook, event, document, setting, template, stylesheet, or API involved.
3. Trace how the current behaviour is registered and executed.
4. Confirm the actual cause of the issue.
5. Check whether the same logic exists elsewhere.
6. Make the smallest coherent change that fixes the confirmed problem.
7. Re-read the complete edited function or section after the change.
8. Check for regressions in adjacent functionality.

Do not guess at Foundry or dnd5e APIs. Verify usage against the code already present in the repository and the currently supported platform behaviour.

---

## Change Discipline

### Do

- Preserve public behaviour unless the task explicitly requires a change.
- Keep fixes local and reviewable.
- Prefer modifying the original rule or function over appending an override.
- Remove obsolete code only when its purpose and lack of use are confirmed.
- Reuse existing helpers, constants, settings, and conventions where appropriate.
- Keep names and identifiers stable unless a rename is explicitly required.
- Explain the cause of a bug before applying the fix.
- Report any uncertainty instead of inventing behaviour.
- Keep commits focused on one logical concern.

### Do Not

- Do not perform broad rewrites without explicit approval.
- Do not replace a working implementation with a new architecture for style reasons.
- Do not append repeated CSS or JavaScript patches to the bottom of files.
- Do not add frameworks, bundlers, package managers, or runtime dependencies without a clear requirement.
- Do not silently change user-facing behaviour.
- Do not remove settings, hooks, mastery effects, chat output, automation, or UI elements merely to simplify code.
- Do not add premium-only functionality to the free repository.
- Do not copy code from another project without checking its licence.
- Do not change the repository licence.
- Do not expose secrets, tokens, private URLs, local paths, development credentials, or private test data.
- Do not claim a fix is complete without identifying how it should be tested.

---

## Foundry VTT Requirements

- Target the Foundry VTT versions declared in `module.json`.
- Use APIs compatible with the supported Foundry v14 release.
- Avoid deprecated APIs where a supported replacement is available.
- Preserve correct hook timing and document lifecycle behaviour.
- Do not assume the active canvas, selected token, controlled actor, combat state, or current user always exists.
- Guard optional objects before reading nested properties.
- Respect Foundry permissions and ownership.
- Avoid unnecessary document updates, repeated hook registration, render loops, and duplicate notifications.
- Do not write world data during render unless the feature specifically requires it.
- Keep socket or cross-user behaviour authoritative and permission-safe where applicable.
- Ensure code behaves safely for both DMs and players.

---

## D&D 5e Requirements

- Target the D&D 5e versions declared in `module.json`.
- Treat system documents, activities, rolls, chat cards, item data, actor data, and workflow hooks as version-sensitive.
- Do not rely on outdated pre-v14 or older dnd5e data paths without confirming they are still valid.
- Preserve compatibility with the 2014 and 2024 rules implementations where the module currently supports both.
- Do not hard-code mastery behaviour into unrelated weapon logic.
- Keep mastery identification, eligibility, activation, automation, and chat presentation clearly separated.
- Avoid duplicate application of effects or damage.
- Ensure mastery automation does not trigger when the relevant attack, weapon, target, hit state, or permission requirement is absent.

---

## Weapon Mastery Behaviour

The free module must remain focused on its existing Weapon Mastery feature set.

When changing mastery logic:

1. Identify the exact mastery being changed.
2. Trace its registration and activation conditions.
3. Confirm whether it is automatic, prompted, optional, once-per-turn, once-per-attack, hit-dependent, miss-dependent, target-dependent, or weapon-property-dependent.
4. Confirm whether the module stores temporary state and when that state resets.
5. Check DM and player execution separately.
6. Check chat output and notifications.
7. Check that the mastery cannot be applied twice by duplicate hooks or repeated workflow events.
8. Test interactions with critical hits, multiple targets, advantage or disadvantage, reactions, bonus attacks, and turn changes where relevant.

Do not generalise one mastery fix to every mastery unless the shared code path genuinely requires it.

---

## Free Edition Boundary

This repository is the public free edition.

- Do not add premium-only features.
- Do not add disabled premium code as advertising.
- Do not include private QuestKernel modules, assets, credentials, endpoints, or unreleased systems.
- Do not introduce artificial restrictions that break the existing free feature set.
- Public-facing wording should accurately describe the free module without promising unsupported features.
- Any upgrade link or QuestKernel attribution must remain unobtrusive and must not interfere with module use.

If a requested change appears to belong only in a premium edition, stop and flag it before implementation.

---

## UI and CSS

- Preserve the established QuestKernel visual identity.
- Fix the original selector or declaration rather than stacking overrides.
- Search the entire stylesheet for competing selectors before changing CSS.
- Do not add `!important` unless the cascade cannot reasonably be corrected another way.
- Keep layouts responsive.
- Check Foundry core themes and any supported light/dark presentation.
- Do not make chat cards, dialogs, settings, or application windows unreadable under common UI themes.
- Avoid generic box-heavy redesigns unless explicitly requested.
- Keep keyboard focus, labels, buttons, and controls usable.

---

## Manifest and Release Files

Before release, verify:

- `module.json` is valid JSON.
- Module `id`, `title`, `version`, compatibility fields, authors, relationships, scripts, styles, languages, packs, manifest URL, and download URL are correct.
- Every file referenced by `module.json` exists with exact case-sensitive paths.
- `LICENSE` exists in the repository root and is referenced correctly.
- `README.md` accurately describes installation, compatibility, features, limitations, support, and licence.
- No development-only files, local paths, temporary archives, test worlds, logs, or private assets are included in the release package.
- The release archive contains the module files at the correct root level and is not wrapped in an unnecessary extra folder.
- Version numbers are updated consistently.
- Changelog entries describe real user-visible changes.
- Download and manifest URLs point to the intended public release locations.

Do not alter the proprietary QuestKernel licence unless explicitly instructed.

---

## Testing Expectations

For every behavioural change, provide a concise manual test plan.

At minimum, consider:

- Foundry launch with the module enabled.
- World load with no console errors.
- Module settings registration.
- DM user behaviour.
- Player user behaviour.
- Actor with an eligible weapon.
- Actor without an eligible weapon.
- Attack hit.
- Attack miss.
- Critical hit where relevant.
- Multiple targets where relevant.
- Start and end of turn where relevant.
- Combat and non-combat use where relevant.
- Reload or reconnect where temporary state is involved.
- Compatibility with the supported dnd5e rules mode.
- Chat card and notification output.
- No duplicate hooks, effects, damage, prompts, or messages.

Do not state that testing passed unless it was actually performed. When execution is unavailable, state exactly what remains to be tested in Foundry.

---

## Error Handling and Logging

- Fail safely.
- Do not interrupt unrelated Foundry workflows when mastery data is absent.
- Use clear user-facing notifications only when the user can act on them.
- Avoid repeated notification spam.
- Keep console logging minimal in production.
- Debug logging must be gated behind an existing or explicit debug setting.
- Include enough context in genuine error logs to identify the mastery and workflow without exposing private data.

---

## Code Quality

- Match the repository's existing language level and style.
- Use descriptive names.
- Keep functions focused.
- Avoid hidden global state.
- Avoid duplicate hook registration.
- Avoid unnecessary async calls and document writes.
- Await asynchronous Foundry operations where required.
- Handle rejected promises.
- Prefer early returns for invalid or unsupported states.
- Add comments only where the reason is not clear from the code.
- Do not fill files with commentary about previous patches or development history.

---

## Task Response Format

When completing a task, report:

1. **Cause** — the confirmed underlying problem.
2. **Files changed** — exact files and sections.
3. **Fix** — what changed and why.
4. **Behaviour preserved** — relevant functionality intentionally left unchanged.
5. **Testing** — what was tested and what still requires Foundry verification.
6. **Risks or follow-up** — only genuine remaining concerns.

For an audit, separate findings into:

- Release blockers
- Confirmed bugs
- Compatibility risks
- Code quality improvements
- Optional enhancements

Do not mix optional redesign ideas into required release fixes.

---

## Initial Repository Audit

When first working in this repository:

1. Read this file.
2. Inspect the complete repository tree.
3. Read `module.json`, `README.md`, `LICENSE`, primary scripts, templates, and stylesheets.
4. Identify how each mastery is registered and executed.
5. Identify all Foundry and dnd5e hooks in use.
6. Identify settings, sockets, flags, temporary state, and document updates.
7. Check for obsolete APIs, duplicate listeners, missing guards, invalid manifest paths, and release-only mistakes.
8. Report findings before making broad changes.

Small, clearly requested fixes may be implemented directly after tracing the relevant code path. Broad release passes or architectural changes require an audit first.

---

## Ownership

Weapon Mastery Free is proprietary QuestKernel software made available under the repository's `LICENSE`.

Free availability does not mean open source.

Do not replace the licence with MIT, GPL, Apache, Creative Commons, or another licence.

## Author understanding and support

Every substantive change must include:

- a plain-English explanation of the affected architecture;
- the Foundry hooks, documents, settings and flags involved;
- the identified root cause;
- an explanation of why the implementation fixes it;
- known risks and compatibility considerations;
- a practical manual test procedure.

Do not treat a change as release-ready until the package author can explain,
modify, test and support the affected implementation.

## Working modes

The author will specify one of the following modes for each task.

### FAST DIRECT FIX

Inspect and edit the local repository directly.

- Make the smallest safe change.
- Do not modify unrelated functionality.
- Do not commit, push, merge or change branches.
- Report the root cause, changed files and test procedure after editing.

### MANUAL REPLACE

Do not edit files.

Provide:

- the exact file path;
- the exact existing block to locate;
- the complete replacement block;
- any dependent changes;
- the test procedure.

Prefer a targeted replacement block unless a complete-file replacement is
genuinely safer.

### GUIDED DEVELOPMENT

Investigate and explain before editing.

- Explain the files, functions, execution flow, JavaScript and Foundry APIs.
- Propose the smallest fix.
- Wait for explicit approval before implementation.
- Show and explain the resulting diff.

If no mode is specified, ask which mode is required before making substantive edits.