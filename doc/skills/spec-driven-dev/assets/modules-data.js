window.SPEC_MODULES = {
  tabs: [
    { id: "overview", name: "Overview", kind: "overview" },
    { id: "map", name: "Modules Map", kind: "map", src: "assets/modules-map/modules-map.html" },
    { id: "module", name: "Spec module", kind: "module" }
  ],
  reference: {
    label: "Shared rules",
    text: "SKILL.md",
    href: "SKILL.md"
  },
  modules: [
    {
      id: "spec-driven-dev",
      name: "Spec-driven-dev skill",
      summary: "Entry, views, diagram library, and registry that make up the skill.",
      skill: "SKILL.md",
      contracts: [
        {
          id: "entry",
          name: "Entry",
          description: "Outside entry: browser/user loads index.html; the module selector opens a module view.",
          useCases: [
            { id: "UC-1", name: "Open main view" },
            { id: "UC-2", name: "Select module" }
          ],
          views: [
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/usecase-diagram.html?contract=entry" }
          ]
        },
        {
          id: "views",
          name: "Views",
          description: "Composes overview cards and module tabs; reads modules-data and embeds module views.",
          useCases: [
            { id: "UC-3", name: "Browse overview" },
            { id: "UC-4", name: "Open module" },
            { id: "UC-5", name: "View modules map" }
          ],
          views: [
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/usecase-diagram.html?contract=views" }
          ]
        },
        {
          id: "diagram",
          name: "Diagram",
          description: "Renders contract fragments with usecase-diagram.html and FlowMap.",
          useCases: [
            { id: "UC-6", name: "Render module view" },
            { id: "UC-7", name: "Scope a contract" }
          ],
          views: [
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/usecase-diagram.html?contract=diagram" }
          ]
        },
        {
          id: "data",
          name: "Data",
          description: "modules-data.js is loaded by index.html, defines SPEC_MODULES, and is read by main-view.js and modules-map.js.",
          useCases: [
            { id: "UC-8", name: "Load modules" },
            { id: "UC-9", name: "Load contract fragments" }
          ],
          views: [
            { id: "usecase", name: "UseCase", src: "assets/usecase-diagram/usecase-diagram.html?contract=data" }
          ]
        }
      ],
      contractRelations: [
        { from: "entry", to: "views", label: "loads" },
        { from: "views", to: "diagram", label: "embeds" },
        { from: "entry", to: "data", label: "loads registry" },
        { from: "views", to: "data", label: "reads registry" }
      ]
    }
  ],
  relations: []
};
