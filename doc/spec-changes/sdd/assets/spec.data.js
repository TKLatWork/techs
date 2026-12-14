window.SPEC_DOC = {
  title: "Data Resource — SDD change",
  shortName: "Doc-Sdd",
  meta: {
    version: "0.1.0",
    shortName: "Doc-Sdd",
    approval: false
  },
  terminology: [
    { term: "Resource", meaning: "The target module: generic JSON CRUD over an embedded document store." },
    { term: "App", meaning: "The application namespace; documents are scoped by app in Nitrite." },
    { term: "Type", meaning: "A document kind stored in ResourceDocument.type." },
    { term: "Document", meaning: "One JSON object in an app, identified by id and carrying app/type metadata." },
    { term: "Query", meaning: "ResourceQuery: meta/value filters plus sort orders for find operations." },
    { term: "Sort", meaning: "A SortOrder: a field plus asc/desc direction." },
    { term: "Store", meaning: "Storage/NitriteStorage, the embedded document storage layer." },
    { term: "API", meaning: "The Spring REST endpoints under /data-resource/api." },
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
      name: "Storage",
      spec: [
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/api/storage/Storage.java",
        "../../../../project/data-resource/resource-api/src/main/java/com/example/resource/api/storage/NitriteStorage.java"
      ],
      version: "0.2.0",
      approval: false,
      description: "Storage is the persistence port; NitriteStorage implements it with an embedded Nitrite MVStore database, scoped by app.",
      useCases: [
        { id: "UC-6", behavior: "Read documents for an app from Nitrite using the typed ResourceQuery." },
        { id: "UC-7", behavior: "Create, update, or delete a document; the Nitrite commit persists the change." },
        { id: "UC-8", behavior: "Reject an app name that fails [A-Za-z0-9_-]{1,64}." }
      ],
      notes: "Nitrite is an implementation detail behind the Storage port."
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
      version: "0.8.0",
      approval: false,
      description: "CRUD plus filtered, sorted, paged, and option queries over ResourceDocument (id, app, type, createdAt, updatedAt plus arbitrary fields); query, sort, page, and option models are part of the contract.",
      useCases: [
        { id: "UC-1", behavior: "GET /data-resource/api returns the app names." },
        { id: "UC-2", behavior: "GET /data-resource/api/{app} returns documents filtered by ResourceQuery and sorted by its sort orders." },
        { id: "UC-3", behavior: "GET /data-resource/api/{app}/page?page=&size= returns ResourcePage (items, page, size, total, totalPages) for the filtered and sorted documents." },
        { id: "UC-4", behavior: "GET /data-resource/api/{app}/options?field= returns ResourceOptions with distinct values of the field across the filtered documents." },
        { id: "UC-5", behavior: "POST /data-resource/api/{app} assigns id if missing, app from the path, type from the body, and createdAt/updatedAt, returning 201 with the document." },
        { id: "UC-6", behavior: "GET /data-resource/api/{app}/{id} returns the document or 404." },
        { id: "UC-7", behavior: "PUT /data-resource/api/{app}/{id} keeps createdAt, refreshes updatedAt, keeps app from the path, and returns the document or 404." },
        { id: "UC-8", behavior: "DELETE /data-resource/api/{app}/{id} returns 204 or 404." }
      ],
      notes: "API contract tests are HTTP E2E via RestAssured in ResourceApiTest; tests stay in resource-api and run standalone there, while core-app Surefire scans the resource-api test-jar and runs the same UC-1..UC-8 cases against the hosted CoreApplication. Each case resets storage, uses test app \"test\", and seeds short random-ID data."
    },
    {
      id: "web",
      name: "Web",
      spec: [
        "../../../../project/data-resource/resource-web/frontend/src/App.jsx",
        "../../../../project/data-resource/resource-api/src/test/java/com/example/resource/web/ResourceWebContractTest.java"
      ],
      version: "0.2.1",
      approval: false,
      description: "The React Resource Editor queries an app and creates, saves, and deletes documents through the API.",
      useCases: [
        { id: "UC-1", behavior: "Enter an app and Query to load its documents." },
        { id: "UC-2", behavior: "Select, edit, create, save, or delete a document as JSON." }
      ],
      notes: "This change is pending user approval before implementation. Web contract tests use Playwright Java in resource-api; they run in resource-api's test phase and via the scanned test-jar in core-app. The Chrome binary is configured by chrome.bin in resource-api's application-test.properties (override with -Dchrome.bin=...); tests skip when it is missing, with no browser download."
    }
  ],
  usecase: {
    src: "usecase-diagram/index.html",
    note: "Full module diagram composed from the Web, API, and Storage contract fragments.",
    height: 560
  }
};
