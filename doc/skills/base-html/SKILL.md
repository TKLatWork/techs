---
name: base-html
description: Base HTML ground for docs under doc/. Provides the pinned Bootstrap 5 setup and blank skeleton to reuse when creating an HTML doc or when another skill needs a shared HTML base.
---

# Base HTML

## Meta
- Version: 1.2.0
- ShortName: Doc-BaseHtml
- Change must have user approval: True

## Terminology
| Term | Meaning |
| --- | --- |
| Base HTML | The blank Bootstrap skeleton defined below |
| Doc | Any HTML document under `doc/` or produced by another skill |

## Rules
- Reuse the pinned Bootstrap CSS and JS bundle; do not copy or fork the base.
- Use Bootstrap classes; add per-doc CSS only as a last resort.
- Upgrade Bootstrap in the base and every doc together.
- Keep the skeleton blank; do not add sample content.
- Put Meta, Terminology, Rules after the doc name, in that order.

## Quick start

Copy this skeleton and put content inside `.card-body`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Doc — &lt;Title&gt;</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css">
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js" defer></script>
</head>
<body>
<div class="container my-4">
  <div class="card">
    <div class="card-body">
    </div>
  </div>
</div>
</body>
</html>
```

## Layout
- Page: `.container.my-4` > `.card` > `.card-body`.
- Headings: `<h1>` for the doc name, `<h2>` for the required sections.
- Long rule lists: `<details><summary>Rules</summary>...</details>`.
