window.USECASE_DOC = {
  headingPrefix: "Change:",
  meta: {
    version: "0.1.0",
    shortName: "Doc-Sdd",
    approval: true
  },
  terminology: [
    { term: "Change", meaning: "This proposal for project/resource, stored under doc/spec-changes/sdd/." },
    { term: "Resource", meaning: "A JSON document stored in a named collection." },
    { term: "Collection", meaning: "A named JSON file under the store directory." },
    { term: "Contract", meaning: "The agreed API, model, or UI behavior; use cases and tests derive from it." },
    { term: "Stage", meaning: "A named background band; horizontal stages are rows, vertical stages are columns." }
  ],
  rules: {
    spec: [
      "The change targets project/resource only.",
      "Each contract owns its use cases; tests are written from those use cases.",
      "The REST paths and collection-name rule are the contract."
    ],
    usecase: [
      "Named use case with ID UC-<number>.",
      "Render a component block diagram, not a flow chart.",
      "Each block points at a file or domain object of the resource module.",
      "Playback highlights the blocks and links referenced by a use case step.",
      "Contract scope uses ?contract=<id> with ids web, host, api, or store."
    ]
  },
  summary: {
    name: "Resource",
    module: "project/resource",
    version: "0.1.0"
  },
  ui: {
    prev: "Prev",
    play: "Play",
    pause: "Pause",
    next: "Next",
    status: "Press Play or Left/Right to run {case}",
    noSteps: "No steps",
    noComponents: "No components."
  },
  diagram: {
    module: "resource",
    stages: [
      { name: "Client", orientation: "horizontal" },
      { name: "Server", orientation: "horizontal" },
      { name: "web", orientation: "vertical" },
      { name: "host", orientation: "vertical" },
      { name: "api", orientation: "vertical" },
      { name: "store", orientation: "vertical" },
      { name: "disk", orientation: "vertical" }
    ],
    links: [
      { id: "ui-api", from: "app-jsx", to: "resource-controller", label: "fetch /api/resources" },
      { id: "api-store", from: "resource-controller", to: "resource-store", label: "delegates" },
      { id: "config-store", from: "auto-config", to: "resource-store", label: "creates" }
    ],
    contracts: {
      web: {
        description: "React editor: pick a collection, query documents, edit JSON, create, save, and delete.",
        groups: [
          {
            name: "Browser",
            row: 0,
            column: 0,
            blocks: [
              { id: "user", name: "Browser / User", ref: "outside" },
              { id: "app-jsx", name: "App.jsx", ref: "project/resource/resource-web/frontend/src/App.jsx" }
            ]
          }
        ],
        links: [
          { id: "web-open", from: "user", to: "app-jsx", label: "uses" }
        ],
        useCases: [
          {
            id: "UC-12",
            name: "Query collection",
            steps: [
              { block: "app-jsx", label: "Query sends GET /api/resources/{collection}" },
              { block: "app-jsx", label: "Status reports the document count" }
            ]
          },
          {
            id: "UC-13",
            name: "Create from editor",
            steps: [
              { block: "app-jsx", label: "Create POSTs the editor JSON" },
              { block: "app-jsx", label: "The returned document is selected and the list reloads" }
            ]
          },
          {
            id: "UC-14",
            name: "Save from editor",
            steps: [
              { block: "app-jsx", label: "Save PUTs the selected document id" }
            ]
          },
          {
            id: "UC-15",
            name: "Delete from editor",
            steps: [
              { block: "app-jsx", label: "Delete removes the selected id and clears the selection" }
            ]
          },
          {
            id: "UC-16",
            name: "Report errors",
            steps: [
              { block: "app-jsx", label: "Failures and missing selection render in the status line" }
            ]
          }
        ]
      },
      host: {
        description: "Serves the built editor and wires the store directory into the application.",
        groups: [
          {
            name: "Hosting",
            row: 1,
            column: 1,
            blocks: [
              { id: "web-controller", name: "ResourceWebController", ref: "project/resource/resource-api/src/main/java/com/example/resource/api/ResourceWebController.java" },
              { id: "auto-config", name: "ResourceApiAutoConfiguration", ref: "project/resource/resource-api/src/main/java/com/example/resource/api/ResourceApiAutoConfiguration.java" },
              { id: "resource-web-pom", name: "resource-web pom", ref: "project/resource/resource-web/pom.xml" },
              { id: "editor-html", name: "frontend/index.html", ref: "project/resource/resource-web/frontend/index.html" }
            ]
          }
        ],
        links: [
          { id: "host-serve", from: "web-controller", to: "editor-html", label: "forwards /resource" },
          { id: "host-build", from: "resource-web-pom", to: "editor-html", label: "copies dist" }
        ],
        useCases: [
          {
            id: "UC-17",
            name: "Serve editor",
            steps: [
              { block: "web-controller", label: "GET /resource is handled" },
              { link: "host-serve", label: "Forwards to /resource/index.html" },
              { block: "editor-html", label: "Editor page loads" }
            ]
          },
          {
            id: "UC-18",
            name: "Wire store",
            steps: [
              { block: "auto-config", label: "Creates ResourceStore from ${resource.store.dir:./data/resources}" }
            ]
          },
          {
            id: "UC-19",
            name: "Build editor",
            steps: [
              { block: "resource-web-pom", label: "Runs the Node check, npm ci, and npm build" },
              { link: "host-build", label: "Copies frontend/dist into the jar" }
            ]
          }
        ]
      },
      api: {
        description: "Generic JSON CRUD endpoints under /api/resources, backed by the store.",
        groups: [
          {
            name: "REST API",
            row: 1,
            column: 2,
            blocks: [
              { id: "resource-controller", name: "ResourceController", ref: "project/resource/resource-api/src/main/java/com/example/resource/api/ResourceController.java" }
            ]
          }
        ],
        useCases: [
          {
            id: "UC-1",
            name: "List collections",
            steps: [
              { block: "resource-controller", label: "GET /api/resources lists the valid collections" }
            ]
          },
          {
            id: "UC-2",
            name: "List documents",
            steps: [
              { block: "resource-controller", label: "GET /api/resources/{collection} returns every document" }
            ]
          },
          {
            id: "UC-3",
            name: "Read document",
            steps: [
              { block: "resource-controller", label: "GET by id returns the document or 404" }
            ]
          },
          {
            id: "UC-4",
            name: "Create document",
            steps: [
              { block: "resource-controller", label: "POST assigns an id when missing and returns 201" }
            ]
          },
          {
            id: "UC-5",
            name: "Update document",
            steps: [
              { block: "resource-controller", label: "PUT keeps the path id and returns 200 or 404" }
            ]
          },
          {
            id: "UC-6",
            name: "Delete document",
            steps: [
              { block: "resource-controller", label: "DELETE returns 204 or 404" }
            ]
          },
          {
            id: "UC-7",
            name: "Reject invalid collection",
            steps: [
              { block: "resource-controller", label: "Invalid name returns 400 with an error body" }
            ]
          }
        ]
      },
      store: {
        description: "File-backed persistence: one JSON array per collection, safe writes, id assignment.",
        groups: [
          {
            name: "Store",
            row: 1,
            column: 3,
            blocks: [
              { id: "resource-store", name: "ResourceStore", ref: "project/resource/resource-api/src/main/java/com/example/resource/api/ResourceStore.java" },
              { id: "store-test", name: "ResourceStoreTest", ref: "project/resource/resource-api/src/test/java/com/example/resource/api/ResourceStoreTest.java" }
            ]
          },
          {
            name: "Disk",
            row: 1,
            column: 4,
            blocks: [
              { id: "collection-json", name: "<collection>.json", ref: "data/resources/<collection>.json" }
            ]
          }
        ],
        links: [
          { id: "store-write", from: "resource-store", to: "collection-json", label: "atomic write" }
        ],
        useCases: [
          {
            id: "UC-8",
            name: "Assign id",
            steps: [
              { block: "resource-store", label: "Create reuses the document id or adds a UUID" }
            ]
          },
          {
            id: "UC-9",
            name: "Persist collection",
            steps: [
              { blocks: ["resource-store", "collection-json"], label: "One JSON file per collection; a missing file reads empty" }
            ]
          },
          {
            id: "UC-10",
            name: "Atomic write",
            steps: [
              { link: "store-write", label: "Temp file then move with REPLACE_EXISTING" }
            ]
          },
          {
            id: "UC-11",
            name: "Validate collection",
            steps: [
              { block: "resource-store", label: "Rejects names outside [A-Za-z0-9_-]{1,64}" }
            ]
          }
        ]
      }
    }
  }
};
