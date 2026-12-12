window.SPEC_DOC = {
  title: "Data Resource — SDD change",
  shortName: "Doc-Sdd",
  meta: {
    version: "0.1.0",
    shortName: "Doc-Sdd",
    approval: false
  },
  terminology: [
    { term: "Resource", meaning: "The target module: generic JSON CRUD over a file-backed store." },
    { term: "App", meaning: "The application namespace; one <app>.json file holds its documents." },
    { term: "Type", meaning: "A document kind stored in ResourceDocument.type." },
    { term: "Document", meaning: "One JSON object in an app, identified by id and carrying app/type metadata." },
    { term: "Query", meaning: "ResourceQuery: meta/value filters plus sort orders for find operations." },
    { term: "Sort", meaning: "A SortOrder: a field plus asc/desc direction." },
    { term: "Store", meaning: "ResourceStore, the file-backed read/write layer." },
    { term: "API", meaning: "The Spring REST endpoints under /api/resources." },
    { term: "Web", meaning: "The React Resource Editor that calls the API." },
    { term: "Change", meaning: "A spec change folder under doc/spec-changes/<name>/ with data files and thin shells." }
  ],
  rules: [
    "Use HTML by default; Markdown is an option.",
    "Each spec-module pairs with a spec doc.",
    "The change holds only data files and thin shells; the renderer and runtime stay shared under doc/skills/spec-driven-dev.",
    "Nav tabs and contract views come from assets/modules-data.js, never hardcoded in HTML.",
    "A contract must have use cases; testing is based on the use cases, and the use cases are based on the contract.",
    "A change is not implemented until it has user approval.",
    "Follow doc/rule/document-manage.md."
  ],
  summary: {
    name: "Data Resource",
    module: "data-resource",
    version: "0.1.0"
  },
  contracts: [
    {
      id: "store",
      name: "Store",
      spec: [
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/api/ResourceStore.java"
      ],
      version: "0.1.0",
      approval: false,
      description: "ResourceStore reads and writes one JSON file per app, assigns ids, and rejects unsafe app names.",
      useCases: [
        { id: "UC-6", behavior: "Read an app file into a list of documents." },
        { id: "UC-7", behavior: "Create, update, or delete a document and write the app file atomically." },
        { id: "UC-8", behavior: "Reject an app name that fails [A-Za-z0-9_-]{1,64}." }
      ]
    },
    {
      id: "api",
      name: "API",
      spec: [
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/contract/ResourceApi.java",
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/contract/model/ResourceDocument.java",
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/contract/model/ResourceQuery.java",
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/contract/model/FieldFilter.java",
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/contract/model/SortOrder.java",
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/contract/model/ResourcePage.java",
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/contract/model/ResourceOptions.java",
        "../../../../project/data-resource/resource-api/src/test/java/com/example/resource/contract/ResourceApiTest.java"
      ],
      version: "0.7.3",
      approval: false,
      description: "CRUD plus filtered, sorted, paged, and option queries over ResourceDocument (id, app, type, createdAt, updatedAt plus arbitrary fields); query, sort, page, and option models are part of the contract.",
      useCases: [
        { id: "UC-1", behavior: "GET /api/resources returns the app names." },
        { id: "UC-2", behavior: "GET /api/resources/{app} returns documents filtered by ResourceQuery and sorted by its sort orders." },
        { id: "UC-3", behavior: "GET /api/resources/{app}/page?page=&size= returns ResourcePage (items, page, size, total, totalPages) for the filtered and sorted documents." },
        { id: "UC-4", behavior: "GET /api/resources/{app}/options?field= returns ResourceOptions with distinct values of the field across the filtered documents." },
        { id: "UC-5", behavior: "POST /api/resources/{app} assigns id if missing, app from the path, type from the body, and createdAt/updatedAt, returning 201 with the document." },
        { id: "UC-6", behavior: "GET /api/resources/{app}/{id} returns the document or 404." },
        { id: "UC-7", behavior: "PUT /api/resources/{app}/{id} keeps createdAt, refreshes updatedAt, keeps app from the path, and returns the document or 404." },
        { id: "UC-8", behavior: "DELETE /api/resources/{app}/{id} returns 204 or 404." }
      ],
      notes: "API contract tests are HTTP E2E via RestAssured in ResourceApiTest; the shared test base lives outside the contract (com.example.resource.support.ResourceApiTestBase) with server setup, store reset, and fixed UUIDs for repeatable data."
    },
    {
      id: "web",
      name: "Web",
      spec: [
        "../../../../project/data-resource/resource-web/frontend/src/App.jsx"
      ],
      version: "0.1.0",
      approval: false,
      description: "The React Resource Editor queries an app and creates, saves, and deletes documents through the API.",
      useCases: [
        { id: "UC-1", behavior: "Enter an app and Query to load its documents." },
        { id: "UC-2", behavior: "Select, edit, create, save, or delete a document as JSON." }
      ],
      notes: "This change is pending user approval before implementation."
    }
  ],
  usecase: {
    src: "usecase-diagram/index.html",
    note: "Full module diagram composed from the Web, API, and Store contract fragments.",
    height: 560
  }
};
