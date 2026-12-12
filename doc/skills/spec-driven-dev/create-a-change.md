# How to create a change

## Meta
- Version: 0.1.7
- ShortName: Doc-CreateChange
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Change | A spec change folder under `doc/spec-changes/<name>/`, copied from `doc/spec-changes/sdd/`. |
| Spec data file | `assets/spec.data.js`, assigning `window.SPEC_DOC` with the spec content. |
| Nav data file | `assets/modules-data.js`, assigning `window.SPEC_MODULES` with tabs, modules, contracts, and views. |
| Spec shell | `assets/spec.html`, the thin page that renders the spec data with the shared renderer. |
| Nav shell | `index.html`, the thin page that renders the data-driven nav with the shared main view. |

## Rules
- Follow `doc/rule/document-manage.md`.
- Keep both shells free of visible content; all labels and views come from the data files.
- Never hardcode nav tabs in HTML; edit `assets/modules-data.js` instead.
- Do not copy the shared renderer, schema, or main-view runtime into the change.
- The actual code is part of the contract; point `contracts[].spec` at that code. `spec` is a path or a list of paths; the renderer shows them as a File/Path table.
- This guide is referenced from `SKILL.md`; keep the entry point accurate.

## Steps
1. Copy `doc/spec-changes/sdd/` to `doc/spec-changes/<name>/`.
2. Edit the spec data file `assets/spec.data.js`:
   - `title`, `shortName`, `meta` (version, approval)
   - `terminology`, `rules`, `summary`
   - `contracts[]` (name, spec, version, approval, description, useCases, notes); `spec` is the contract's spec or actual code reference, as a path or list of paths.
   - `usecase.src` (local UseCase asset)
   
   Example contract; `spec` renders as a File/Path table:
   ```js
   {
     name: "API",
     spec: [
       "project/.../contract/ResourceApi.java",
       "project/.../contract/model/ResourceDocument.java"
     ],
     version: "0.1.0",
     approval: false,
     description: "Generic JSON CRUD over ResourceDocument.",
     useCases: [{ id: "UC-1", behavior: "Lists app names." }]
   }
   ```
3. Edit the nav data file `assets/modules-data.js`:
   - `tabs[]` drives the top nav (`overview`, `map`, `module`); keep it data-driven.
   - `modules[].contracts[].views[]` drives the contract subtabs (Spec and scoped UseCase iframes).
4. Keep `index.html` as the nav shell: `#main-tabs`, `#main-views`, the nav data file, and the shared `main-view.js`/`main-view.css`.
5. Keep `assets/spec.html` as the spec shell: base-html links, the shared renderer CSS/JS, and `spec.data.js`.
6. Keep `assets/usecase-diagram/` and `assets/modules-map/` inside the change; point view `src` values at them.
7. Add the change to the current list in `doc/AGENTS.md`.
8. Open `index.html`; nav tabs come from data, and the `Spec module` tab shows `assets/spec.html` for the spec plus scoped UseCase views.
9. Fix data errors shown by the renderer or diagram; validate against `assets/spec-doc/spec-schema.json`.
10. Do not copy the renderer, schema, or main-view runtime into the change; they are shared.

## Change layout

```text
doc/spec-changes/<name>/
  index.html              # nav shell (#main-tabs, #main-views)
  assets/
    modules-data.js       # window.SPEC_MODULES: tabs, modules, contracts, views
    spec.html             # spec renderer shell (#spec-root)
    spec.data.js          # window.SPEC_DOC
    modules-map/
      modules-map.html
    usecase-diagram/
      index.html
      spec.data.js
```

## Nav shell imports

```html
<link rel="stylesheet" href="../../skills/base-html/assets/base.css">
<link rel="stylesheet" href="../../skills/spec-driven-dev/assets/main-view/main-view.css">
<script src="assets/modules-data.js"></script>
<script src="../../skills/spec-driven-dev/assets/main-view/main-view.js"></script>
```

## Spec shell imports

In `assets/spec.html`:

```html
<link rel="stylesheet" href="../../../skills/base-html/assets/base.css">
<link rel="stylesheet" href="../../../skills/spec-driven-dev/assets/spec-doc/spec-renderer.css">
<script src="spec.data.js"></script>
<script src="../../../skills/spec-driven-dev/assets/spec-doc/spec-renderer.js"></script>
```

`spec.data.js` is used instead of `spec.json` because docs run from `file://`, where JSON fetch is blocked.
