window.SPEC_MODULES = {
  modules: [
    {
      id: "todo-app",
      name: "Todo app",
      summary: "Sample module: a todo list with web, API, and data contracts.",
      skill: "SKILL.md",
      contracts: [
        {
          id: "web",
          name: "Web",
          useCases: [
            { id: "UC-1", name: "Add a todo" },
            { id: "UC-2", name: "List todos" }
          ],
          views: [
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/usecase-diagram.html?contract=web" }
          ]
        },
        {
          id: "api",
          name: "API",
          useCases: [
            { id: "UC-3", name: "Create a todo" },
            { id: "UC-4", name: "Fetch todos" }
          ],
          views: [
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/usecase-diagram.html?contract=api" }
          ]
        },
        {
          id: "data",
          name: "Data",
          useCases: [
            { id: "UC-5", name: "Save a todo" },
            { id: "UC-6", name: "Read todos" }
          ],
          views: [
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/usecase-diagram.html?contract=data" }
          ]
        }
      ],
      contractRelations: [
        { from: "web", to: "api", label: "calls" },
        { from: "api", to: "data", label: "reads/writes" }
      ]
    }
  ],
  relations: []
};
