window.USECASE_DOC = {
  "headingPrefix": "Spec:",
  "meta": {
    "version": "0.19.0",
    "shortName": "Doc-<codeName>",
    "approval": true
  },
  "terminology": [
    {
      "term": "Spec",
      "meaning": "The document for a spec-module and the rules it follows."
    },
    {
      "term": "Stage",
      "meaning": "A named background band; horizontal stages are rows, vertical stages are columns, and stages can cross."
    },
    {
      "term": "Block",
      "meaning": "A component card; a block with an href is a link."
    },
    {
      "term": "Group",
      "meaning": "A container of blocks laid out horizontally at one row/column crossing."
    },
    {
      "term": "Link",
      "meaning": "A named connection between two blocks."
    },
    {
      "term": "Playback",
      "meaning": "Runs the use case steps, highlighting the referenced blocks or links."
    },
    {
      "term": "Highlight",
      "meaning": "A block or link emphasized in the diagram; a step can target several."
    },
    {
      "term": "Hover panel",
      "meaning": "The floating panel with a component's details, shown on hover."
    },
    {
      "term": "Diagram JSON",
      "meaning": "The JSON in the inner Diagram JSON panel; it drives the rendered diagram."
    },
    {
      "term": "Contract scope",
      "meaning": "One contract's subset of the diagram and its use cases, selected with ?contract=<id>."
    },
    {
      "term": "Contract fragment",
      "meaning": "One contract's groups and use cases; fragments compose the module full diagram."
    }
  ],
  "rules": {
    "spec": [
      "Use HTML by default; Markdown is an option.",
      "Must have Summary, Rules, and UseCase sections.",
      "Diagram JSON is validated against the embedded JSON schema before rendering.",
      "Should have a Contract section; it may be a Draft UI, API definition, model, or similar."
    ],
    "usecase": [
      "Named use case with ID UC-<number>.",
      "Render a component block diagram, not a flow chart.",
      "Each component is a block with a link to its actual file, contract, or domain object.",
      "Blocks can be grouped; each group sits at a row/column crossing and lays blocks out horizontally.",
      "All groups keep the same width and height.",
      "Stages are named background rows/columns and can cross.",
      "Components and links are color-coded.",
      "Links route left-to-right by default and turn for vertical connections.",
      "Playback runs the use case steps by highlighting the referenced block or link.",
      "Steps can highlight several blocks and links; hover shows a component detail panel.",
      "Clicking a block does not navigate; open the target from the hover panel.",
      "Left/Right arrow keys step through the playback.",
      "Contract diagram data lives in contracts.<id> fragments (groups and use cases); the module full diagram composes all fragments.",
      "Each contract owns its use cases; a contract view uses ?contract=<id> and shows only that contract's fragment scope.",
      "The diagram is driven by the Diagram JSON panel content.",
      "All use cases share the same JSON-driven structure diagram for the spec-module.",
      "Show the involved UI controls and display components."
    ]
  },
  "summary": {
    "name": "<module name>",
    "module": "<parent module>",
    "version": "0.19.0"
  },
  "ui": {
    "prev": "Prev",
    "play": "Play",
    "pause": "Pause",
    "next": "Next",
    "status": "Press Play or Left/Right to run {case}",
    "noSteps": "No steps",
    "noComponents": "No components."
  },
  "diagram": {
    "module": "spec-driven-dev",
    "stages": [
      {
        "name": "Input",
        "orientation": "horizontal"
      },
      {
        "name": "Output",
        "orientation": "horizontal"
      },
      {
        "name": "Entry",
        "orientation": "vertical"
      },
      {
        "name": "Views",
        "orientation": "vertical"
      },
      {
        "name": "Diagram",
        "orientation": "vertical"
      },
      {
        "name": "Data",
        "orientation": "vertical"
      }
    ],
    "links": [],
    "contracts": {
      "entry": {
        "groups": [
          {
            "name": "Entry boundary",
            "row": 0,
            "column": 0,
            "blocks": [
              {
                "id": "browser-user",
                "name": "Browser / User",
                "ref": "outside"
              },
              {
                "id": "index-html",
                "name": "index.html",
                "ref": "index.html"
              },
              {
                "id": "module-select",
                "name": "Module selector",
                "ref": "index.html#module-nav"
              }
            ]
          }
        ],
        "useCases": [
          {
            "id": "UC-1",
            "name": "Open main view",
            "steps": [
              {
                "block": "browser-user",
                "label": "Browser/user opens index.html"
              },
              {
                "block": "index-html",
                "label": "Entry page loads"
              }
            ]
          },
          {
            "id": "UC-2",
            "name": "Select module",
            "steps": [
              {
                "block": "module-select",
                "label": "Module selector opens the module view"
              }
            ]
          }
        ],
        "links": [
          {
            "id": "outside-entry",
            "from": "browser-user",
            "to": "index-html",
            "label": "opens"
          },
          {
            "id": "entry-selector",
            "from": "index-html",
            "to": "module-select",
            "label": "shows"
          }
        ]
      },
      "views": {
        "groups": [
          {
            "name": "Views input",
            "row": 0,
            "column": 1,
            "blocks": [
              {
                "id": "views-entry",
                "name": "Entry",
                "ref": "contract: entry"
              },
              {
                "id": "main-view-html",
                "name": "main-view.html",
                "ref": "assets/main-view/main-view.html"
              }
            ]
          },
          {
            "name": "Views output",
            "row": 1,
            "column": 1,
            "blocks": [
              {
                "id": "module-panel",
                "name": "Module panel",
                "ref": "main-view.js#module"
              },
              {
                "id": "modules-map-html",
                "name": "modules-map.html",
                "ref": "assets/modules-map/modules-map.html"
              },
              {
                "id": "views-diagram",
                "name": "UseCase",
                "ref": "contract: diagram"
              }
            ]
          }
        ],
        "useCases": [
          {
            "id": "UC-3",
            "name": "Browse overview",
            "steps": [
              {
                "block": "views-entry",
                "label": "Entry opens the main view"
              },
              {
                "block": "main-view-html",
                "label": "Overview cards render"
              }
            ]
          },
          {
            "id": "UC-4",
            "name": "Open module",
            "steps": [
              {
                "block": "main-view-html",
                "label": "Module is selected"
              },
              {
                "block": "module-panel",
                "label": "Module panel opens"
              },
              {
                "block": "views-diagram",
                "label": "UseCase tab renders"
              }
            ]
          },
          {
            "id": "UC-5",
            "name": "View modules map",
            "steps": [
              {
                "block": "module-panel",
                "label": "Modules map tab opens"
              },
              {
                "block": "modules-map-html",
                "label": "Contracts and use cases render"
              }
            ]
          }
        ],
        "links": [
          {
            "id": "views-entry-main",
            "from": "views-entry",
            "to": "main-view-html",
            "label": "opens"
          },
          {
            "id": "views-main-module",
            "from": "main-view-html",
            "to": "module-panel",
            "label": "selects"
          },
          {
            "id": "views-module-map",
            "from": "module-panel",
            "to": "modules-map-html",
            "label": "map tab"
          },
          {
            "id": "views-module-usecase",
            "from": "module-panel",
            "to": "views-diagram",
            "label": "usecase tab"
          }
        ]
      },
      "diagram": {
        "groups": [
          {
            "name": "UseCase view",
            "row": 1,
            "column": 2,
            "blocks": [
              {
                "id": "usecase-html",
                "name": "usecase-diagram.html",
                "ref": "assets/usecase-diagram/usecase-diagram.html"
              }
            ]
          },
          {
            "name": "FlowMap lib",
            "row": 0,
            "column": 2,
            "blocks": [
              {
                "id": "flowmap-js",
                "name": "flowmap.js",
                "ref": "doc/skills/base-html/assets/flowmap/flowmap.js"
              }
            ]
          }
        ],
        "useCases": [
          {
            "id": "UC-6",
            "name": "Render module view",
            "steps": [
              {
                "block": "usecase-html",
                "label": "Diagram page loads the contract"
              },
              {
                "block": "flowmap-js",
                "label": "FlowMap renders groups and links"
              }
            ]
          },
          {
            "id": "UC-7",
            "name": "Scope a contract",
            "steps": [
              {
                "block": "usecase-html",
                "label": "Contract scope filters the fragment"
              }
            ]
          }
        ],
        "links": [
          {
            "id": "diagram-render",
            "from": "flowmap-js",
            "to": "usecase-html",
            "label": "renders"
          }
        ]
      },
      "data": {
        "groups": [
          {
            "name": "Data load",
            "row": 0,
            "column": 3,
            "blocks": [
              {
                "id": "data-index",
                "name": "index.html",
                "ref": "index.html"
              },
              {
                "id": "modules-data-js",
                "name": "modules-data.js",
                "ref": "assets/modules-data.js"
              }
            ]
          },
          {
            "name": "Data use",
            "row": 1,
            "column": 3,
            "blocks": [
              {
                "id": "spec-modules",
                "name": "SPEC_MODULES",
                "ref": "modules, contracts, use cases, relations"
              },
              {
                "id": "data-main-view",
                "name": "main-view.js",
                "ref": "assets/main-view/main-view.js"
              },
              {
                "id": "data-modules-map",
                "name": "modules-map.js",
                "ref": "assets/modules-map/modules-map.js"
              }
            ]
          }
        ],
        "useCases": [
          {
            "id": "UC-8",
            "name": "Load modules",
            "steps": [
              {
                "block": "data-index",
                "label": "index.html loads modules-data.js"
              },
              {
                "block": "modules-data-js",
                "label": "The script defines SPEC_MODULES"
              },
              {
                "block": "spec-modules",
                "label": "Registry holds modules, contracts, use cases, relations"
              }
            ]
          },
          {
            "id": "UC-9",
            "name": "Load contract fragments",
            "steps": [
              {
                "block": "spec-modules",
                "label": "Registry is read from the global"
              },
              {
                "block": "data-main-view",
                "label": "main-view builds module and contract UI"
              },
              {
                "block": "data-modules-map",
                "label": "modules-map builds nodes and edges"
              }
            ]
          }
        ],
        "links": [
          {
            "id": "data-load",
            "from": "data-index",
            "to": "modules-data-js",
            "label": "loads"
          },
          {
            "id": "data-define",
            "from": "modules-data-js",
            "to": "spec-modules",
            "label": "defines"
          },
          {
            "id": "data-main",
            "from": "spec-modules",
            "to": "data-main-view",
            "label": "contracts"
          },
          {
            "id": "data-map",
            "from": "spec-modules",
            "to": "data-modules-map",
            "label": "relations"
          }
        ]
      }
    }
  }
};
