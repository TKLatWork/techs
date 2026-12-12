window.SPEC_DOC = {
  title: "Spec-driven development — SDD change",
  shortName: "Doc-Sdd",
  meta: {
    version: "0.1.0",
    shortName: "Doc-Sdd",
    approval: false
  },
  terminology: [
    { term: "Spec", meaning: "The document for a spec-module and the rules it follows." },
    { term: "Spec Module", meaning: "A module of functionality and the parent of spec-contracts." },
    { term: "Spec Contract", meaning: "The agreement of a spec-module, such as a draft UI, API definition, or model." },
    { term: "Change", meaning: "A spec change folder under doc/spec-changes/<name>/ with data files and thin shells." },
    { term: "Spec data file", meaning: "assets/spec.data.js, assigning window.SPEC_DOC with the spec content." },
    { term: "Nav data file", meaning: "assets/modules-data.js, assigning window.SPEC_MODULES with tabs, modules, contracts, and views." }
  ],
  rules: [
    "Use HTML by default; Markdown is an option.",
    "Each spec-module pairs with a spec doc.",
    "The change holds only data files and thin shells; the renderer, schema, and main-view runtime stay shared under doc/skills/spec-driven-dev.",
    "Nav tabs and contract views come from assets/modules-data.js, never hardcoded in HTML.",
    "A contract must have use cases; testing is based on the use cases, and the use cases are based on the contract.",
    "A change is not implemented until it has user approval.",
    "Follow doc/rule/document-manage.md."
  ],
  summary: {
    name: "Spec-driven development",
    module: "spec-driven-dev",
    version: "0.1.0"
  },
  contracts: [
    {
      name: "Entry",
      spec: "skills/spec-driven-dev/SKILL.md",
      version: "0.1.0",
      approval: false,
      description: "Outside entry: browser/user loads index.html and the module selector opens a module view.",
      useCases: [
        { id: "UC-1", behavior: "Browser or user opens index.html and the entry page loads." },
        { id: "UC-2", behavior: "The module selector opens the selected module view." }
      ]
    },
    {
      name: "Views",
      spec: "skills/spec-driven-dev/assets/main-view",
      version: "0.1.0",
      approval: false,
      description: "Composes overview cards and module tabs; reads modules-data and embeds module views.",
      useCases: [
        { id: "UC-3", behavior: "The entry opens the main view and overview cards render." },
        { id: "UC-4", behavior: "Selecting a module opens the module panel and its UseCase tab." },
        { id: "UC-5", behavior: "The modules map tab renders contracts and use cases." }
      ]
    },
    {
      name: "Diagram",
      spec: "skills/spec-driven-dev/assets/usecase-diagram",
      version: "0.1.0",
      approval: false,
      description: "Renders contract fragments with the shared usecase-diagram runtime and FlowMap.",
      useCases: [
        { id: "UC-6", behavior: "The diagram page loads the contract and FlowMap renders groups and links." },
        { id: "UC-7", behavior: "A contract query parameter scopes the rendered fragment." }
      ]
    },
    {
      name: "Data",
      spec: "assets/modules-data.js",
      version: "0.1.0",
      approval: false,
      description: "modules-data.js defines SPEC_MODULES; the shared main-view and modules-map runtimes read it.",
      useCases: [
        { id: "UC-8", behavior: "index.html loads modules-data.js, which defines SPEC_MODULES." },
        { id: "UC-9", behavior: "The registry is read by main-view.js and modules-map.js to build the UI." }
      ],
      notes: "This change is pending user approval before implementation."
    }
  ],
  usecase: {
    src: "usecase-diagram/index.html",
    note: "Full module diagram composed from the entry, views, diagram, and data contract fragments.",
    height: 560
  }
};
