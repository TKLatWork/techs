# Change: JSON-driven samples

## Meta
- Version: 0.1.0
- ShortName: Doc-JsonDriven
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Sample | A spec-driven-dev HTML sample under `doc/skills/spec-driven-dev` or `doc/spec-changes`. |
| Data file | `assets/spec.data.js`, assigning the sample JSON to `window.SPEC_DOC`. |
| Renderer | The shared `assets/spec-doc/spec-renderer.js` that turns the data into HTML. |
| Template | A copyable sample folder whose only required edit is its data file. |

## Rules
- Migrate one sample at a time; do not fork the renderer per sample.
- All visible content comes from the data file; the HTML is a thin shell.
- Keep `spec.data.js` because docs run from `file://` where JSON fetch is blocked.
- Validate data against `assets/spec-doc/spec-schema.json`; show errors instead of failing silently.
- Keep relative `assets/*` paths valid when a sample is copied.

## Goal
Make every sample a thin HTML shell + one JSON data file + the shared renderer, so a new change is created by copying a folder and editing data only.

## Target shape
```
sample/
  index.html                 # base-html imports, #main-tabs/#main-views, data + main-view scripts
  assets/
    modules-data.js          # window.SPEC_MODULES = { tabs, modules, ... } (nav is data-driven)
    spec.html                # spec shell: #spec-root, data + renderer scripts
    spec.data.js             # window.SPEC_DOC = { ... }
    modules-map/             # optional local Modules Map asset
    usecase-diagram/         # optional local UseCase asset
```

## Work order

1. Foundation
   - `assets/spec-doc/spec-schema.json`
   - `assets/spec-doc/spec-renderer.js` and `.css`
   - Renders meta, terminology, rules, summary, contracts (with meta comments), and the UseCase iframe.
2. Pilot: `doc/spec-changes/sdd`
   - Move its content to `assets/spec.data.js`; keep the spec shell at `assets/spec.html`.
   - Make `index.html` the nav shell; drive tabs from `assets/modules-data.js`.
   - Verify the rendered page matches the previous content.
3. UseCase diagram sample
   - Move static doc and playback labels into data; keep FlowMap rendering.
4. Modules map sample
   - Replace `modules-data.js` usage with data; render nodes/links from it.
5. Main view sample
   - Move modules, contracts, views, and tabs into data; render the shell from it.
6. Template
   - Add `doc/spec-changes/_template/` and a short copy/edit note.
7. Base-html demo (optional)
   - Make the demo content data-driven.

## Definition of done

- `index.html` contains no visible content, only shell markup and script tags.
- The data files (`modules-data.js`, `spec.data.js`) are the only files changed to create a new sample/change.
- Nav tabs come from `modules-data.js`; no tab labels or panels are hardcoded in HTML.
- Schema validation reports data errors.
- Copy test: copying the sample folder and changing the data renders correctly.
- Links and assets resolve after copying.

## Progress

- [x] Foundation (schema, renderer, CSS)
- [x] Pilot: `sdd` sample
- [x] UseCase diagram sample
- [ ] Modules map sample
- [x] Main view sample
- [ ] Template
- [ ] Base-html demo
