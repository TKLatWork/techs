window.MODULE_MAP = {
  canvas: { width: 1120, minColWidth: 360, minRowHeight: 190 },
  stages: [
    { id: "interface", name: "Interface", orientation: "horizontal" },
    { id: "runtime", name: "Runtime", orientation: "horizontal" },
    { id: "foundation", name: "Foundation", orientation: "horizontal" },
    { id: "control", name: "Control", orientation: "vertical" },
    { id: "execution", name: "Execution", orientation: "vertical" }
  ],
  groups: [
    { id: "interface-group", name: "UI and integration", row: 0, column: 0 },
    { id: "api-group", name: "Resource API", row: 1, column: 0 },
    { id: "storage-group", name: "Storage", row: 1, column: 1 },
    { id: "contracts-group", name: "Contracts", row: 2, column: 0 }
  ],
  components: [
    { id: "web", name: "Resource Web", subtitle: "Redesigned resource console", group: "interface-group", color: "#2563eb", ref: "project/data-resource/resource-web/frontend/src", description: "Apps selector, query/filter/sort builder, paging, field options, document list, robust JSON editor, and error/in-flight states at /data-resource/.", meta: [{ label: "Route", value: "/data-resource/" }, { label: "Cases", value: "UC-9..UC-16" }], tabs: [{ id: "uc", label: "Use cases", items: ["UC-9 Load apps and documents", "UC-10 Query/filter/sort documents", "UC-11 Page documents", "UC-12 Field options suggestions", "UC-13 Create document with validation", "UC-14 Edit/save document with dirty/format support", "UC-15 Delete document with confirmation", "UC-16 Error and in-flight states"] }] },
    { id: "integration", name: "Tests and Core Integration", subtitle: "Core Web tab + contract tests", group: "interface-group", color: "#7c3aed", ref: "resource-api/src/test + core-app + core-web", description: "Hosts the module in core-app, adds Core Web tab, and verifies backend/UI contracts with real storage and browser tests.", meta: [{ label: "Tab", value: "Data Resource" }] },
    { id: "rest", name: "Resource REST API", subtitle: "Canonical shared storage API", group: "api-group", color: "#0d9488", ref: "com.example.resource.api", description: "Exposes /data-resource/api endpoints for apps, query/sort, paging, options, JSON CRUD, and file-document persistence used by all modules.", meta: [{ label: "Base path", value: "/data-resource/api" }, { label: "Consumers", value: "package-host, api-index" }] },
    { id: "storage", name: "Resource Storage", subtitle: "Nitrite MVStore storage", group: "storage-group", color: "#ea580c", ref: "com.example.resource.api.storage", description: "Stores app-scoped documents in data/resources/resources.db with indexes, filters, sorting, paging, and options.", meta: [{ label: "Data", value: "data/resources/" }] },
    { id: "contracts", name: "Resource Contracts", subtitle: "ResourceApi + models", group: "contracts-group", color: "#64748b", ref: "com.example.resource.contract", description: "Defines ResourceApi, ResourceDocument, ResourceQuery, FieldFilter, SortOrder, ResourcePage, and ResourceOptions.", meta: [{ label: "Version", value: "0.8.0" }] }
  ],
  links: [
    { id: "web-rest", from: "web", to: "rest", label: "REST calls" },
    { id: "core-rest", from: "integration", to: "rest", label: "hosts & tests" },
    { id: "rest-storage", from: "rest", to: "storage", label: "storage calls" },
    { id: "rest-contracts", from: "rest", to: "contracts", label: "implements" },
    { id: "storage-contracts", from: "storage", to: "contracts", label: "uses models" }
  ],
  steps: [
    { id: "step-query", label: "Query app documents from the editor or REST API", components: ["web", "rest", "storage", "contracts"], links: ["web-rest", "rest-storage", "rest-contracts", "storage-contracts"] },
    { id: "step-write", label: "Create, update, or delete a document", components: ["web", "rest", "storage"], links: ["web-rest", "rest-storage"] },
    { id: "step-integrate", label: "Run contract tests and host in Core Web", components: ["integration", "rest", "web"], links: ["core-rest", "web-rest"] }
  ]
};
