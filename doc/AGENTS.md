# Doc folder index

Short map of what each folder under `doc/` is for and who it serves.

## Folders

- `rule/` — governance rules for documents. Maintained by doc maintainers; agents must follow them when writing or changing docs.
- `skills/` — agent skills used by coding agents in this repo. Each skill has its own `SKILL.md` and assets.
- `spec-changes/` — spec change proposals. One folder per change (`<name>/index.html` + `<name>/assets/*`); each change names the module(s) it targets.

## Current spec changes

- `spec-changes/data-resource/` — baseline spec for the data-resource module (`project/data-resource`).
- `spec-changes/package-host/` — plan for the package host module (`project/package-platform`).
- `spec-changes/api-index/` — plan for the HATEOAS API Index module with web viewer/editor.
- `spec-changes/json-driven/` — plan for making samples JSON-driven and copyable.
