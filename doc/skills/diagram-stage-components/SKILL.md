---
name: diagram-stage-components
description: Staged-grouped-components diagram spec and reusable library. Use when building or changing the JSON-driven diagram with staged components, groups, links, detail panel, and control panel.
---

# Diagram: staged-grouped-components

## Meta
- Version: 0.4.0
- ShortName: Doc-DiagramStage
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Stage | A vertical or horizontal lane rendered edge-to-edge as background |
| Group | A container that groups related components |
| Component | A diagram node placed in a stage/group, with optional `color` |
| Link | A connection between components |

## Rules
- The library is JSON-driven and reusable.
- Stages support vertical and horizontal orientation, cross over, and render edge-to-edge as background.
- Components are grouped into group containers and support a `color` value.
- Links are supported and must avoid overlapping.

## Content

### Components
- Component detail hover panel with tabs.
- Panel has expand/shrink button.
- Selected components and their links/connected components are highlighted.

### Control panel
- Fixed top control panel.
- Keyboard support.
- Zoom in/out.
- Filter/group and stage checklists as popover menus to hide/show components.
- Playback control: step forward/backward.
- Allow hide/show control.

### Library and demo
- Library: `assets/diagram.js` (`StageDiagram`), styles: `assets/diagram.css`.
- Demo: `index.html`, sample data: `assets/demo.data.js`, mount: `assets/demo.js`.
- Usage: `new StageDiagram(rootElementOrSelector, data)`.
- Data fields: `stages`, `groups`, `components`, `links`, `steps`, optional `canvas`.
- Component `color` accepts any CSS color and drives the node accent, tint, and edge stripe.
