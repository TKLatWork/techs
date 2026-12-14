window.PACKAGE_HOST_MODULE_MAP = {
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
    { id: "interface-group", name: "Admin interface", row: 0, column: 0 },
    { id: "runtime-group", name: "Host runtime", row: 1, column: 0 },
    { id: "observability-group", name: "Observability", row: 1, column: 1 },
    { id: "contracts-group", name: "Contracts", row: 2, column: 0 },
    { id: "provider-group", name: "Provider", row: 2, column: 1 }
  ],
  components: [
    {
      id: "admin-ui",
      name: "Admin UI",
      subtitle: "platform-web React app",
      group: "interface-group",
      color: "#2563eb",
      ref: "project/package-platform/platform-web/frontend/src",
      description: "Queries and manages existing packages, uploads ZIP packages, edits index.html/main.groovy entry files, triggers load/unload/switch/delete actions, and inspects backend request logs and workspace files.",
      meta: [
        { label: "Module", value: "platform-web" },
        { label: "Tabs", value: "Packages, Detail, Source, Logs, Workspace" }
      ],
      tabs: [
        { id: "uc", label: "Use cases", items: ["UC-21 Submit package from UI", "UC-22 Load/unload/switch from UI", "UC-23 Inspect logs and workspace", "UC-24 Query, view, and delete existing packages from UI", "UC-25 Edit and save package entry file from UI", "UC-26 Create a new package from editor source", "UC-27 Open package for web packages", "UC-28 Send REST requests to backend packages"] }
      ]
    },
    {
      id: "admin-api",
      name: "Admin API",
      subtitle: "Package management REST API",
      group: "interface-group",
      color: "#7c3aed",
      ref: "com.example.platform.api",
      description: "REST controllers for package search/query, ZIP submission, version lifecycle actions, entry file read/update, package/version deletion, request logs, and workspace browsing.",
      meta: [
        { label: "Base path", value: "/api/packages/**" },
        { label: "Controllers", value: "PackageAdminController, RequestLogController, WorkspaceController" }
      ]
    },
    {
      id: "host-runtime",
      name: "Host Runtime",
      subtitle: "Static and Groovy hosting",
      group: "runtime-group",
      color: "#0d9488",
      ref: "com.example.platform.host",
      description: "Resolves /p/{packageId}/** routes, serves static packages, executes Groovy packages with request context, and maps responses.",
      meta: [
        { label: "URL pattern", value: "/p/{packageId}/**" },
        { label: "Types", value: "static, groovy" }
      ]
    },
    {
      id: "lifecycle",
      name: "Lifecycle Registry",
      subtitle: "Active version coordination",
      group: "runtime-group",
      color: "#ea580c",
      ref: "com.example.platform.runtime",
      description: "Tracks stored versions and the active version per package; performs atomic load, unload, and switch with rollback.",
      meta: [
        { label: "State", value: "Stored, Loaded, Unloaded" },
        { label: "Rule", value: "One active version per package" }
      ]
    },
    {
      id: "observability",
      name: "Logs and Workspace",
      subtitle: "Request observability and data",
      group: "observability-group",
      color: "#f59e0b",
      ref: "com.example.platform.runtime",
      description: "Records one log entry per backend request and manages persistent per-package/version workspace directories with safe browsing.",
      meta: [
        { label: "Log record", value: "requestId, status, timing, log lines" },
        { label: "Workspace", value: "data/package-host/workspaces" }
      ]
    },
    {
      id: "contracts",
      name: "Package Contracts",
      subtitle: "APIs and immutable models",
      group: "contracts-group",
      color: "#64748b",
      ref: "com.example.platform.contract",
      description: "Defines public interfaces and models for packages, manifests, versions, lifecycle results, request logs, and workspace entries.",
      meta: [
        { label: "Contracts", value: "PackageAdminApi, PackageHostApi, PackageProvider, RequestLogApi, WorkspaceApi" },
        { label: "Versioned", value: "Requires user approval" }
      ]
    },
    {
      id: "provider",
      name: "Package Provider",
      subtitle: "Folder-based storage provider",
      group: "provider-group",
      color: "#16a34a",
      ref: "com.example.platform.provider",
      description: "Implements the provider port using the Data Resource API: validates/unpacks ZIP archives, stores metadata/files/workspaces/logs as Resource API documents (file docs for binaries), and resolves workspace storage.",
      meta: [
        { label: "Provider", value: "FolderPackageProvider" },
        { label: "Layout", value: "packages/<id>/<version>/" }
      ],
      tabs: [
        { id: "uc", label: "Use cases", items: ["UC-7 Store validated package", "UC-8 List stored versions", "UC-9 Read package files", "UC-10 Resolve workspace root", "UC-11 Remove stored version"] }
      ]
    }
  ],
  links: [
    { id: "ui-api", from: "admin-ui", to: "admin-api", label: "calls" },
    { id: "api-lifecycle", from: "admin-api", to: "lifecycle", label: "load/unload/switch" },
    { id: "api-provider", from: "admin-api", to: "provider", label: "submit ZIP" },
    { id: "host-lifecycle", from: "host-runtime", to: "lifecycle", label: "resolve version" },
    { id: "host-logs", from: "host-runtime", to: "observability", label: "record request" },
    { id: "host-provider", from: "host-runtime", to: "provider", label: "read files" },
    { id: "lifecycle-contracts", from: "lifecycle", to: "contracts", label: "uses models" },
    { id: "provider-contracts", from: "provider", to: "contracts", label: "implements" },
    { id: "logs-provider", from: "observability", to: "provider", label: "workspace root" }
  ],
  steps: [
    {
      id: "step-submit",
      label: "Submit a package ZIP through Admin UI and Admin API",
      components: ["admin-ui", "admin-api", "provider", "contracts"],
      links: ["ui-api", "api-provider", "provider-contracts"]
    },
    {
      id: "step-route",
      label: "Resolve active package version at host runtime",
      components: ["host-runtime", "lifecycle", "provider"],
      links: ["host-lifecycle", "host-provider", "lifecycle-contracts"]
    },
    {
      id: "step-observe",
      label: "Record backend request logs and workspace data",
      components: ["host-runtime", "observability", "provider"],
      links: ["host-logs", "logs-provider"]
    }
  ]
};
