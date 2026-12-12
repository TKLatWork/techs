window.SPEC_MODULES = {
  tabs: [
    { id: "overview", name: "Overview", kind: "overview" },
    { id: "map", name: "Modules Map", kind: "map", src: "assets/modules-map/modules-map.html" },
    { id: "module", name: "Spec module", kind: "module" }
  ],
  reference: {
    label: "Target module",
    text: "project/data-resource",
    href: "../../../project/data-resource"
  },
  modules: [
    {
      id: "data-resource",
      name: "Data Resource",
      summary: "Generic JSON CRUD: a file-backed store, a Spring REST API, and a React editor.",
      skill: "../../../project/data-resource/pom.xml",
      contracts: [
        {
          id: "store",
          name: "Store",
          description: "ResourceStore reads and writes one JSON file per app, assigns ids, and rejects unsafe app names.",
          useCases: [
            { id: "UC-6", name: "Read app" },
            { id: "UC-7", name: "Write app" },
            { id: "UC-8", name: "Reject invalid name" }
          ],
          views: [
            { id: "spec", name: "Spec", src: "assets/spec.html?contract=store" },
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/index.html?contract=store" }
          ]
        },
        {
          id: "api",
          name: "API",
          description: "CRUD plus typed-query, paged, and filtered field-option queries over ResourceDocument (id, app, type, createdAt, updatedAt plus arbitrary fields); contract and models live in the contract package.",
          useCases: [
            { id: "UC-1", name: "List apps" },
            { id: "UC-2", name: "List documents" },
            { id: "UC-3", name: "Page documents" },
            { id: "UC-4", name: "Field options" },
            { id: "UC-5", name: "Create document" },
            { id: "UC-6", name: "Get document" },
            { id: "UC-7", name: "Update document" },
            { id: "UC-8", name: "Delete document" }
          ],
          views: [
            { id: "spec", name: "Spec", src: "assets/spec.html?contract=api" },
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/index.html?contract=api" }
          ]
        },
        {
          id: "web",
          name: "Web",
          description: "The React Resource Editor queries an app and creates, saves, and deletes documents through the API.",
          useCases: [
            { id: "UC-1", name: "Load documents" },
            { id: "UC-2", name: "Edit a document" }
          ],
          views: [
            { id: "spec", name: "Spec", src: "assets/spec.html?contract=web" },
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/index.html?contract=web" }
          ]
        }
      ],
      contractRelations: [
        { from: "web", to: "api", label: "calls" },
        { from: "api", to: "store", label: "reads/writes" }
      ]
    }
  ],
  relations: []
};
