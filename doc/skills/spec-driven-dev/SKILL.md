---
name: spec-driven-dev
description: Spec driven development Rules.
---

# Spec-driven development

## Meta
- Version: 0.13.0
- ShortName: Doc-SpecDev
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Spec | The document for a spec-module, rules to follow |
| Spec Module | A module of some functionality, parent of spec-contracts |
| Spec Contract | The contract of a spec-module, could be a draft UI/API definition, model, etc. |
| Change | A spec change under `doc/spec-changes/<name>/` |
| Data file | `assets/spec.data.js`, assigning the sample JSON to `window.SPEC_DOC` |
| Renderer | Shared `assets/spec-doc/spec-renderer.js` that renders the change from data |

## Rules
- 

## Overview
- Target to for modulaized dev process.
- Each spec-module must pair with a spec doc.
- Entry point: index.html
- Modules map: assets/modules-map/modules-map.html
- Change sample: doc/spec-changes/sdd/
- Shared doc renderer: assets/spec-doc/

## Spec format
- use html by default, md file is a option. Example 
  - index.html
  - assets/*
- Modules holds the spec-contracts, a contract is agreement, Draft UI/API Def/Model Def and etc.
- a Contract must have its usecases, testing must be based on the usecases, and the usecases must be based on the contract.

## Create a change
1. Copy `doc/spec-changes/sdd/` to `doc/spec-changes/<name>/`.
2. Edit only `assets/spec.data.js`:
   - `title`, `shortName`, `meta` (version, approval)
   - `terminology`, `rules`, `summary`
   - `contracts[]` (name, spec, version, approval, description, useCases, notes)
   - `usecase.src` (local UseCase asset)
3. Keep `index.html` as a shell: base-html links, the shared renderer CSS/JS, the data file. Do not add content to the HTML.
4. Keep `assets/usecase-diagram/` inside the change and reference it from `usecase.src`.
5. Add the change to the current list in `doc/AGENTS.md`.
6. Open `index.html`; the renderer generates the Meta, Terminology, Rules, Summary, contract meta comments, use case tables, and UseCase iframe.
7. Fix data errors shown by the renderer; validate against `doc/skills/spec-driven-dev/assets/spec-doc/spec-schema.json`.
8. Do not copy the renderer or schema into the change; they are shared.

Change layout:

```text
doc/spec-changes/<name>/
  index.html
  assets/
    spec.data.js
    usecase-diagram/
```

Shell imports:

```html
<link rel="stylesheet" href="../../skills/base-html/assets/base.css">
<link rel="stylesheet" href="../../skills/spec-driven-dev/assets/spec-doc/spec-renderer.css">
<script src="assets/spec.data.js"></script>
<script src="../../skills/spec-driven-dev/assets/spec-doc/spec-renderer.js"></script>
```

`spec.data.js` is used instead of `spec.json` because docs run from `file://`, where JSON fetch is blocked.

## Contracts
- Contract file must in near top/heading, holds a meta block as a comment
- Meta notes this is A Contract, with refs to its spec doc.
- Meta notes file must be versioned and change require user approval.

### Summary section
- Name/Overall module/Version

### UseCase section
- Render the diagram with the change's `assets/usecase-diagram/usecase-diagram.html` (or the shared skill asset)
- The component, group, stage, color, highlight, and playback rules live in that asset's collapsed Rules panel; follow them there

