# QuestKernel Toolbelt Development Rules

## Source of truth

This repository is the authoritative current version of Kernels Toolbelt.

Do not reconstruct files from old chats, old ZIP files, or remembered versions.

## Scope

Only modify files required for the current task.

Do not rewrite unrelated functionality.

Before editing, inspect the existing implementation and all relevant call sites.

## Foundry compatibility

Primary target: Foundry VTT v14.

Use ApplicationV2 conventions where appropriate.

Preserve existing compatibility unless the task explicitly changes it.

## User data

Never reset or overwrite:

- player wheel layouts
- macro positions
- user settings
- permissions
- flags
- saved configuration
- world data

A refresh, token creation, actor creation, login, or module reload must not silently rebuild a user's layout.

## Power Macros

- Power Macros and DM Macros are separate systems.
- Player-facing macros come from Power Macros.
- DM-only macros come from DM Macros.
- Player wheel population must respect macro permissions.
- Players may reposition populated macros.
- Existing player arrangements must persist.
- Removing an entry from one user's wheel must not remove it for everyone.
- Do not alter this behaviour unless explicitly requested.

## UI and CSS

Do not repeatedly append override patches to the bottom of stylesheets.

Find and modify the owning selector or component.

Preserve compatibility with different Foundry themes.

## Completion requirements

Before describing a task as complete:

1. Review every changed file.
2. Check connected hooks and call sites.
3. Run available syntax or build checks.
4. Explain the root cause.
5. List the changed files.
6. Provide a practical Foundry test procedure.
7. Clearly state anything that could not be verified.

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