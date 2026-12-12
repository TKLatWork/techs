# Doc folder index

Short map of what each folder under `doc/` is for and who it serves.

## Folders

- `rule/` — governance rules for documents. Maintained by doc maintainers; agents must follow them when writing or changing docs.
- `skills/` — agent skills used by coding agents in this repo. Each skill has its own `SKILL.md` and assets.
- `spec-changes/` — spec change proposals. One folder per change (`<name>/index.html` + `<name>/assets/*`); each change names the module(s) it targets.

## Current spec changes

- `spec-changes/sdd/` — targets the spec-driven-dev module (`doc/skills/spec-driven-dev`).
- `spec-changes/json-driven/` — plan for making samples JSON-driven and copyable.
