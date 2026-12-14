window.USECASE_DOC = {
  "headingPrefix": "Spec:",
  "meta": {
    "version": "0.1.0",
    "shortName": "Doc-Sdd",
    "approval": false
  },
  "terminology": [
    { "term": "Resource", "meaning": "The target module: generic JSON CRUD over an embedded document store." },
    { "term": "App", "meaning": "The application namespace; documents are scoped by app in Nitrite." },
    { "term": "Type", "meaning": "A document kind stored in ResourceDocument.type." },
    { "term": "Document", "meaning": "One JSON object in an app, identified by id and carrying app/type metadata." },
    { "term": "Stage", "meaning": "A named background band; horizontal stages are rows, vertical stages are columns." },
    { "term": "Block", "meaning": "A component card; a block with an href is a link." },
    { "term": "Group", "meaning": "A container of blocks laid out horizontally at one row/column crossing." },
    { "term": "Link", "meaning": "A named connection between two blocks." },
    { "term": "Playback", "meaning": "Runs the use case steps, highlighting the referenced blocks or links." },
    { "term": "Contract scope", "meaning": "One contract's subset of the diagram, selected with ?contract=<id>." },
    { "term": "Contract fragment", "meaning": "One contract's groups and use cases; fragments compose the module full diagram." }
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
      "Show the involved UI controls and display components."
    ]
  },
  "summary": {
    "name": "Data Resource",
    "module": "data-resource",
    "version": "0.1.0"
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
    "module": "data-resource",
    "stages": [
      { "name": "Input", "orientation": "horizontal" },
      { "name": "Output", "orientation": "horizontal" },
      { "name": "Web", "orientation": "vertical" },
      { "name": "API", "orientation": "vertical" },
      { "name": "Store", "orientation": "vertical" }
    ],
    "links": [
      { "id": "web-api", "from": "u-app", "to": "a-controller", "label": "calls /data-resource/api" },
      { "id": "api-store", "from": "a-controller", "to": "s-store", "label": "delegates" }
    ],
    "contracts": {
      "web": {
        "groups": [
          {
            "name": "Editor",
            "row": 0,
            "column": 0,
            "blocks": [
              { "id": "u-browser", "name": "Browser / User", "ref": "outside" },
              { "id": "u-app", "name": "App.jsx", "ref": "project/data-resource/resource-web/frontend/src/App.jsx" }
            ]
          },
          {
            "name": "Editor controls",
            "row": 1,
            "column": 0,
            "blocks": [
              { "id": "u-app-input", "name": "App input", "ref": "App.jsx#app" },
              { "id": "u-editor", "name": "JSON editor", "ref": "App.jsx#editor" }
            ]
          }
        ],
        "useCases": [
          {
            "id": "UC-1",
            "name": "Load documents",
            "steps": [
              { "block": "u-app-input", "label": "User enters an app and queries" },
              { "block": "u-app", "label": "App fetches the documents" }
            ]
          },
          {
            "id": "UC-2",
            "name": "Edit a document",
            "steps": [
              { "block": "u-editor", "label": "User edits the document as JSON" },
              { "block": "u-app", "label": "App creates, saves, or deletes it" }
            ]
          }
        ],
        "links": [
          { "id": "w-open", "from": "u-browser", "to": "u-app", "label": "opens" },
          { "id": "w-app-input", "from": "u-app", "to": "u-app-input", "label": "reads" },
          { "id": "w-editor", "from": "u-app", "to": "u-editor", "label": "edits" }
        ]
      },
      "api": {
        "groups": [
          {
            "name": "REST API",
            "row": 0,
            "column": 1,
            "blocks": [
              { "id": "a-api", "name": "ResourceApi", "ref": "contract/ResourceApi.java" },
              { "id": "a-model", "name": "ResourceDocument", "ref": "contract/model/ResourceDocument.java" },
              { "id": "a-query-model", "name": "ResourceQuery", "ref": "contract/model/ResourceQuery.java" },
              { "id": "a-field-filter", "name": "FieldFilter", "ref": "contract/model/FieldFilter.java" },
              { "id": "a-sort-order", "name": "SortOrder", "ref": "contract/model/SortOrder.java" },
              { "id": "a-controller", "name": "ResourceController", "ref": "ResourceController.java" },
              { "id": "a-autoconfig", "name": "AutoConfiguration", "ref": "ResourceApiAutoConfiguration.java" }
            ]
          },
          {
            "name": "Routing",
            "row": 1,
            "column": 1,
            "blocks": [
              { "id": "a-endpoint", "name": "GET /data-resource/api", "ref": "ResourceController.java#apps" },
              { "id": "a-list", "name": "GET /{app}", "ref": "ResourceController.java#findAll" },
              { "id": "a-page", "name": "GET /{app}/page", "ref": "ResourceController.java#findPage" },
              { "id": "a-options", "name": "GET /{app}/options", "ref": "ResourceController.java#options" },
              { "id": "a-filter", "name": "Query params", "ref": "ResourceController.java#findAll" },
              { "id": "a-web", "name": "GET /data-resource", "ref": "ResourceWebController.java" }
            ]
          }
        ],
        "useCases": [
          {
            "id": "UC-1",
            "name": "List apps",
            "steps": [
              { "block": "a-endpoint", "label": "Client requests the app list" },
              { "block": "a-controller", "label": "Controller returns names" }
            ]
          },
          {
            "id": "UC-2",
            "name": "List documents",
            "steps": [
              { "block": "a-list", "label": "Client requests an app's documents" },
              { "block": "a-filter", "label": "Client supplies filter and sort params" },
              { "block": "a-controller", "label": "Controller applies filters and sort" }
            ]
          },
          {
            "id": "UC-3",
            "name": "Page documents",
            "steps": [
              { "block": "a-page", "label": "Client requests a page with page and size" },
              { "block": "a-query-model", "label": "Controller binds ResourceQuery" },
              { "block": "a-controller", "label": "Controller returns ResourcePage" }
            ]
          },
          {
            "id": "UC-4",
            "name": "Field options",
            "steps": [
              { "block": "a-options", "label": "Client requests options for a field" },
              { "block": "a-query-model", "label": "Controller binds ResourceQuery" },
              { "block": "a-controller", "label": "Controller returns distinct values" }
            ]
          },
          {
            "id": "UC-5",
            "name": "Create document",
            "steps": [
              { "block": "a-controller", "label": "POST creates a document" }
            ]
          },
          {
            "id": "UC-6",
            "name": "Get document",
            "steps": [
              { "block": "a-controller", "label": "GET returns one document or 404" }
            ]
          },
          {
            "id": "UC-7",
            "name": "Update document",
            "steps": [
              { "block": "a-controller", "label": "PUT updates one document or 404" }
            ]
          },
          {
            "id": "UC-8",
            "name": "Delete document",
            "steps": [
              { "block": "a-controller", "label": "DELETE removes one document or 404" }
            ]
          }
        ],
        "links": [
          { "id": "a-uses-model", "from": "a-api", "to": "a-model", "label": "uses" },
          { "id": "a-uses-query", "from": "a-api", "to": "a-query-model", "label": "accepts" },
          { "id": "a-query-fields", "from": "a-query-model", "to": "a-field-filter", "label": "fields" },
          { "id": "a-query-sort", "from": "a-query-model", "to": "a-sort-order", "label": "sort" },
          { "id": "a-implements", "from": "a-controller", "to": "a-api", "label": "implements" },
          { "id": "a-register", "from": "a-autoconfig", "to": "a-controller", "label": "registers" },
          { "id": "a-route", "from": "a-endpoint", "to": "a-controller", "label": "dispatches" },
          { "id": "a-list-route", "from": "a-list", "to": "a-controller", "label": "dispatches" },
          { "id": "a-page-route", "from": "a-page", "to": "a-controller", "label": "dispatches" },
          { "id": "a-options-route", "from": "a-options", "to": "a-controller", "label": "dispatches" },
          { "id": "a-filter-route", "from": "a-filter", "to": "a-controller", "label": "queries" },
          { "id": "a-static", "from": "a-autoconfig", "to": "a-web", "label": "registers" }
        ]
      },
      "store": {
        "groups": [
          {
            "name": "Storage",
            "row": 0,
            "column": 2,
            "blocks": [
              { "id": "s-store", "name": "NitriteStorage", "ref": "api/storage/NitriteStorage.java" },
              { "id": "s-storage", "name": "Storage", "ref": "api/storage/Storage.java" },
              { "id": "s-name", "name": "App name", "ref": "api/storage/NitriteStorage.java#filter" }
            ]
          },
          {
            "name": "Persistence",
            "row": 1,
            "column": 2,
            "blocks": [
              { "id": "s-file", "name": "resources.db", "ref": "data/resources/resources.db" },
              { "id": "s-atomic", "name": "Nitrite commit", "ref": "api/storage/NitriteStorage.java#write" }
            ]
          }
        ],
        "useCases": [
          {
            "id": "UC-6",
            "name": "Read documents",
            "steps": [
              { "block": "s-file", "label": "Storage reads resources.db" },
              { "block": "s-store", "label": "Matching documents are returned" }
            ]
          },
          {
            "id": "UC-7",
            "name": "Write documents",
            "steps": [
              { "block": "s-store", "label": "Storage inserts, updates, or removes" },
              { "block": "s-atomic", "label": "Nitrite commit persists the change" }
            ]
          },
          {
            "id": "UC-8",
            "name": "Validate app",
            "steps": [
              { "block": "s-name", "label": "Unsafe app name is rejected" }
            ]
          }
        ],
        "links": [
          { "id": "s-implements", "from": "s-store", "to": "s-storage", "label": "implements" },
          { "id": "s-read", "from": "s-file", "to": "s-store", "label": "reads" },
          { "id": "s-write", "from": "s-store", "to": "s-atomic", "label": "writes" },
          { "id": "s-validate", "from": "s-store", "to": "s-name", "label": "validates" }
        ]
      }
    }
  }
};
