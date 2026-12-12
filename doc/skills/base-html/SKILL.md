---
name: base-html
description: Provide the shared MUI-based HTML base and demo used by docs under doc/, so docs get consistent styling without per-doc CSS. Use when creating or restyling HTML docs, asking for an HTML base or template, or wanting MUI styling and imports for docs.
---

# Base HTML

## Meta
- Version: 0.4.0
- ShortName: Doc-BaseHtml
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Base HTML | The shared HTML skeleton in `assets/base.html` |
| MUI | MUI CSS framework, imported from the pinned CDN |
| Doc CSS | Project-owned base styles in `assets/base.css` |
| FlowMap | Shared hybrid diagram library in `assets/flowmap` (HTML nodes + SVG links) |

## Rules
- Every HTML doc under `doc/` links the pinned MUI CSS and the shared Doc CSS; do not copy those styles into the doc.
- Per-doc CSS is a last resort; prefer MUI classes and the shared base.
- Keep the demo to one button; do not add other demo controls.
- Keep the required sections on top, after the doc name: Meta, Terminology, Rules.
- Pin the MUI version; upgrade every doc together when it changes.
- Diagrams use the shared FlowMap library in `assets/flowmap`; do not hand-roll SVG layout.

## Quick start

1. Copy [assets/base.html](assets/base.html) to the target doc path, or reuse its head.
2. Import the pinned MUI CSS and the Doc CSS:

```html
<link rel="stylesheet" href="https://cdn.muicss.com/mui-0.10.3/css/mui.min.css">
<link rel="stylesheet" href="base.css">
```

3. Write content with MUI classes; keep the doc free of layout and theme CSS.
4. Replace the sample Meta, Terminology, Rules, and Summary sections with the real ones.

## Layout

- Wrap the page in `<div class="mui-container doc">`.
- Put the content in `<div class="mui-panel">`.
- Use `<h1>` for the doc name and `<h2>` for the required sections.
- Collapse long rule lists with `<details><summary>Rules</summary>...</details>`.

## Components

- Tables: `class="mui-table mui-table--bordered"`.
- Buttons: `class="mui-btn mui-btn--primary mui-btn--raised"`.
- Panels: `class="mui-panel"` inside `class="mui-container"`.
- Secondary text: `class="mui--text-dark-secondary"`.

## Checklist

- [ ] MUI CSS and Doc CSS imported; no duplicated per-doc CSS
- [ ] Required sections present in order: Meta, Terminology, Rules
- [ ] Content uses MUI classes instead of custom styles
- [ ] Exactly one demo button remains in the base
- [ ] MUI version pinned
