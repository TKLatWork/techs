---
name: spec-driven-dev
description: Spec driven development Rules.
---

# Spec-driven development

## Meta
- Version: 0.13.3
- ShortName: Doc-SpecDev
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Spec | The document for a spec-module, rules to follow |
| Spec Module | A module of some functionality, parent of spec-contracts |
| Spec Contract | The contract of a spec-module: its agreement (draft UI/API definition, model, etc.) together with the actual code (interfaces, models, implementations) that realizes it. |
| Change | A spec change under `doc/spec-changes/<name>/` |
| Data file | `assets/spec.data.js`, assigning the sample JSON to `window.SPEC_DOC` |
| Nav data file | `assets/modules-data.js`, assigning `window.SPEC_MODULES` with tabs, modules, contracts, and views |
| Renderer | Shared `assets/spec-doc/spec-renderer.js` that renders the change from data |

## Rules
- 

## Overview
- Target to for modulaized dev process.
- Each spec-module must pair with a spec doc.
- Entry point: index.html
- Modules map: assets/modules-map/modules-map.html
- Change sample: doc/spec-changes/sdd/
- Change guide: create-a-change.md
- Shared doc renderer: assets/spec-doc/

## Spec format
- use html by default, md file is a option. Example 
  - index.html
  - assets/*
- Modules holds the spec-contracts, a contract is agreement, Draft UI/API Def/Model Def and etc.
- The actual code is part of the contract: an API contract includes its interface or endpoint code, and a model contract includes its model code.
- a Contract must have its usecases, testing must be based on the usecases, and the usecases must be based on the contract.

## Create a change
See `create-a-change.md` for the step-by-step guide, change layout, and shell imports.

## Contracts
- Contract file must in near top/heading, holds a meta block as a comment
- Meta notes this is A Contract, with refs to its spec doc.
- Meta notes file must be versioned and change require user approval.
- update to contracts must have a commit, with reason and version
- The actual code is part of the contract: list those files/package in contract spec.

### Summary section
- Name/Overall module/Version

### UseCase section
- Render the diagram with the change's `assets/usecase-diagram/usecase-diagram.html` (or the shared skill asset)
- The component, group, stage, color, highlight, and playback rules live in that asset's collapsed Rules panel; follow them there

