---
name: spec-driven-dev
description: Spec driven development Rules.
---

# Spec-driven development

## Meta
- Version: 0.12.2
- ShortName: Doc-SpecDev
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Spec | The document for a spec-module, rules to follow |
| Spec Module | A module of some functionality, parent of spec-contracts |
| Spec Contract | The contract of a spec-module, could be a draft UI/API definition, model, etc. |

## Rules
- 

## Overview
- Target to for modulaized dev process.
- Each spec-module must pair with a spec doc.
- Entry point: index.html
- Modules map: assets/modules-map/modules-map.html

## Spec format
- use html by default, md file is a option.
- Main spec as entry, ebemded other spec-modules.
- Modules holds the spec-contracts, a contract is agreement, Draft UI/API Def/Model Def and etc.
- a Contract must have its usecases, testing must be based on the usecases, and the usecases must be based on the contract.

### Summary section
- Name/Overall module/Version

### UseCase section
- Render the diagram with assets/usecase-diagram/usecase-diagram.html
- The component, group, stage, color, highlight, and playback rules live in that asset's collapsed Rules panel; follow them there

