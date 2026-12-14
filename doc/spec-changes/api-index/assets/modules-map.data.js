window.MODULE_MAP = {
  canvas: {
    width: 1120,
    minColWidth: 360,
    minRowHeight: 190
  },
  stages: [
    { id: "interface", name: "Interface", orientation: "horizontal" },
    { id: "runtime", name: "Runtime", orientation: "horizontal" },
    { id: "foundation", name: "Foundation", orientation: "horizontal" },
    { id: "control", name: "Control", orientation: "vertical" },
    { id: "execution", name: "Execution", orientation: "vertical" }
  ],
  groups: [
    { id: "interface-group", name: "UI and integration", row: 0, column: 0 },
    { id: "hateoas-group", name: "HATEOAS service", row: 1, column: 0 },
    { id: "ingest-group", name: "OpenAPI ingestion", row: 1, column: 1 },
    { id: "store-group", name: "Store", row: 2, column: 0 },
    { id: "contracts-group", name: "Contracts", row: 2, column: 1 }
  ],
  components: [
    {
      id: "web-ui",
      name: "API Index Web",
      subtitle: "Viewer and Editor UI",
      group: "interface-group",
      color: "#2563eb",
      ref: "project/api-index/api-index-web/frontend/src",
      description: "Viewer and Editor UI for browsing HAL links, managing API items, and importing OpenAPI files/URLs.",
      meta: [{ label: "UI path", value: "/api-index/" }, { label: "Modes", value: "Viewer, Editor" }]
    },
    {
      id: "core-integration",
      name: "Core Integration",
      subtitle: "core-app auto-config + Core Web tab",
      group: "interface-group",
      color: "#7c3aed",
      ref: "project/core/core-app + core-web",
      description: "Wires api-index-api into core-app and adds the API Index tab to Core Web.",
      meta: [{ label: "Tab", value: "API Index" }]
    },
    {
      id: "hateoas-api",
      name: "HATEOAS API",
      subtitle: "HAL root, items, CRUD, import endpoints",
      group: "hateoas-group",
      color: "#0d9488",
      ref: "com.example.apiindex.api",
      description: "Serves /api-index/api HAL root, item collection/item resources, CRUD, import endpoints, and OpenAPI snapshots.",
      meta: [{ label: "API base", value: "/api-index/api" }, { label: "Media type", value: "application/hal+json" }]
    },
    {
      id: "openapi-importer",
      name: "OpenAPI Importer",
      subtitle: "File/YAML/JSON and URL import",
      group: "ingest-group",
      color: "#ea580c",
      ref: "com.example.apiindex.openapi",
      description: "Parses OpenAPI JSON/YAML files and fetches OpenAPI URLs, extracting metadata and storing normalized snapshots.",
      meta: [{ label: "Sources", value: "file, url" }, { label: "Limits", value: "size, timeout, schema" }]
    },
    {
      id: "item-store",
      name: "API Item Store",
      subtitle: "File-backed store + default seeding",
      group: "store-group",
      color: "#f59e0b",
      ref: "com.example.apiindex.store",
      description: "Stores items, OpenAPI snapshots, and Markdown guides via Data Resource API apps api-index-items, api-index-openapi, and api-index-guides; seeds api-index, data-resource, and package-host defaults through Resource API.",
      meta: [{ label: "Data", value: "data/api-index/" }, { label: "Seed", value: "self, data-resource, package-host" }]
    },
    {
      id: "contracts",
      name: "API Index Contracts",
      subtitle: "HAL links, items, importer contracts",
      group: "contracts-group",
      color: "#64748b",
      ref: "com.example.apiindex.contract",
      description: "Defines HAL link/item/snapshot models and contracts for API index, item store, and OpenAPI importer.",
      meta: [{ label: "Models", value: "HateoasLink, ApiItem, OpenApiSnapshot" }]
    }
  ],
  links: [
    { id: "ui-api", from: "web-ui", to: "hateoas-api", label: "viewer/editor calls" },
    { id: "core-hateoas", from: "core-integration", to: "hateoas-api", label: "hosts" },
    { id: "api-importer", from: "hateoas-api", to: "openapi-importer", label: "file/url import" },
    { id: "api-store", from: "hateoas-api", to: "item-store", label: "CRUD/links" },
    { id: "importer-store", from: "openapi-importer", to: "item-store", label: "store item/spec" },
    { id: "store-contracts", from: "item-store", to: "contracts", label: "uses models" },
    { id: "api-contracts", from: "hateoas-api", to: "contracts", label: "implements" },
    { id: "importer-contracts", from: "openapi-importer", to: "contracts", label: "uses snapshot" }
  ],
  steps: [
    {
      id: "step-root",
      label: "Resolve HATEOAS root with self, data-resource, and package-host links",
      components: ["hateoas-api", "item-store", "contracts"],
      links: ["api-store", "api-contracts", "store-contracts"]
    },
    {
      id: "step-import",
      label: "Import API item from OpenAPI file or URL",
      components: ["web-ui", "hateoas-api", "openapi-importer", "item-store"],
      links: ["ui-api", "api-importer", "importer-store"]
    },
    {
      id: "step-manage",
      label: "Edit or delete API items from the web editor",
      components: ["web-ui", "hateoas-api", "item-store"],
      links: ["ui-api", "api-store"]
    }
  ]
};
