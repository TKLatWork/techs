window.SPEC_DOC = {
  title: "Resource change (sdd)",
  shortName: "Doc-Sdd",
  meta: {
    version: "0.1.0",
    shortName: "Doc-Sdd",
    approval: true
  },
  terminology: [
    { term: "Change", meaning: "This proposal, stored under doc/spec-changes/sdd/; it targets project/resource." },
    { term: "Resource", meaning: "A JSON document stored in a named collection." },
    { term: "Collection", meaning: "A named JSON file under the store directory; its name matches [A-Za-z0-9_-]{1,64}." },
    { term: "Store", meaning: "The file-backed persistence layer implemented by ResourceStore." },
    { term: "Contract", meaning: "The agreed API, model, or UI behavior of a module; use cases and tests derive from it." }
  ],
  rules: [
    "The change targets project/resource only; do not add modules or move existing files.",
    "The change and every contract need explicit user approval before implementation.",
    "Each contract owns its use cases; tests are written from those use cases.",
    "The REST paths and collection-name rule are the contract; implementation details stay behind them.",
    "One collection is one <collection>.json file in the configured store directory."
  ],
  summary: {
    name: "Resource change (sdd)",
    module: "project/resource",
    version: "0.1.0"
  },
  contracts: [
    {
      name: "REST API",
      spec: "project/resource/resource-api/src/main/java/com/example/resource/api/ResourceController.java",
      version: "0.1.0",
      approval: false,
      description: "Generic JSON CRUD endpoints under /api/resources, backed by the store.",
      useCases: [
        { id: "UC-1", behavior: "GET /api/resources returns the sorted collection names that map to valid <collection>.json files." },
        { id: "UC-2", behavior: "GET /api/resources/{collection} returns every document in that collection; an unknown collection returns an empty list." },
        { id: "UC-3", behavior: "GET /api/resources/{collection}/{id} returns the document, or 404 when no document has that id." },
        { id: "UC-4", behavior: "POST /api/resources/{collection} assigns an id when missing and returns 201 with the stored document." },
        { id: "UC-5", behavior: "PUT /api/resources/{collection}/{id} replaces the document, keeps the path id, returns 200, or 404 when the id is absent." },
        { id: "UC-6", behavior: "DELETE /api/resources/{collection}/{id} removes the document and returns 204, or 404 when the id is absent." },
        { id: "UC-7", behavior: "Any request with a collection name outside [A-Za-z0-9_-]{1,64} returns 400 with an {\"error\": message} body." }
      ],
      notes: "Draft. Paths and status codes are the contract; the payload stays an untyped JSON object."
    },
    {
      name: "Store",
      spec: "project/resource/resource-api/src/main/java/com/example/resource/api/ResourceStore.java",
      version: "0.1.0",
      approval: false,
      description: "File-backed persistence: one JSON array per collection, safe writes, id assignment.",
      useCases: [
        { id: "UC-8", behavior: "Create reuses the document id when present, otherwise adds a random UUID string." },
        { id: "UC-9", behavior: "Each collection is one <collection>.json file; a missing file reads as an empty list." },
        { id: "UC-10", behavior: "Writes go to a temporary file, then move to the target with REPLACE_EXISTING, falling back when ATOMIC_MOVE is unsupported." },
        { id: "UC-11", behavior: "The store rejects collection names outside [A-Za-z0-9_-]{1,64} before building a path." }
      ],
      notes: "Draft. ResourceStoreTest already covers UC-8 through UC-11."
    },
    {
      name: "Web editor",
      spec: "project/resource/resource-web/frontend/src/App.jsx",
      version: "0.1.0",
      approval: false,
      description: "React editor: pick a collection, query documents, edit JSON, create, save, and delete.",
      useCases: [
        { id: "UC-12", behavior: "Query loads the collection with GET and reports the document count in the status line." },
        { id: "UC-13", behavior: "Create parses the editor JSON, POSTs it, selects the returned document, and reloads the list." },
        { id: "UC-14", behavior: "Save PUTs the selected document id and reloads the list." },
        { id: "UC-15", behavior: "Delete removes the selected document, clears the selection, and reloads the list." },
        { id: "UC-16", behavior: "Failures and missing selection are reported in the status line instead of throwing." }
      ],
      notes: "Draft. The UI never invents endpoints; it calls the REST API contract."
    },
    {
      name: "Hosting and wiring",
      spec: "project/resource/resource-api/src/main/java/com/example/resource/api/ResourceWebController.java",
      version: "0.1.0",
      approval: false,
      description: "Serves the built editor and wires the store directory into the application.",
      useCases: [
        { id: "UC-17", behavior: "/resource and /resource/ forward to /resource/index.html served from the jar." },
        { id: "UC-18", behavior: "Auto-configuration creates ResourceStore from ${resource.store.dir:./data/resources}." },
        { id: "UC-19", behavior: "The Maven build runs the Node check, npm ci, and npm build, then copies frontend/dist into the jar." }
      ],
      notes: "Draft. ResourceApiAutoConfiguration and the resource-web pom provide the wiring and build."
    }
  ],
  usecase: {
    src: "assets/usecase-diagram/index.html",
    note: "Full resource module diagram; every use case above is playable with Prev/Play/Next.",
    height: 560
  }
};
