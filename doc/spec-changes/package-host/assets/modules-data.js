window.PACKAGE_HOST_PLAN = {
  change: "package-host",
  version: "1.0.0",
  shortName: "Doc-PkgHost",
  targets: ["project/package-platform"],
  urlPatterns: {
    adminUi: "/platform/",
    adminApi: "/api/packages/**",
    hostActive: "/p/{packageId}/**",
    hostPinned: "/p/{packageId}@{version}/**"
  },
  modules: [
    {
      id: "package-contracts",
      name: "Package Contracts",
      location: "platform-api/src/main/java/com/example/platform/contract/",
      responsibility: "Public API interfaces and immutable package, lifecycle, request-log, and workspace models.",
      contracts: ["PackageAdminApi", "PackageHostApi", "PackageProvider", "RequestLogApi", "WorkspaceApi"],
      useCases: ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6"],
      requirements: [
        "Define immutable models for package summary/detail, manifest, version, lifecycle state, request log entry, and workspace entry.",
        "Define public interfaces for admin API, host resolution, package provider, request logs, and workspace access.",
        "Keep contract types free of Spring and provider implementation dependencies.",
        "Every contract file carries a versioned meta header and requires user approval for changes.",
        "Contract models are shared by backend runtime, provider, admin API, and admin UI payloads.",
        "Define EntryFile content models and entry file read/update operations for manifest entry index.html/main.groovy.",
        "Define integration contracts with Data Resource API for all package-host persistence, including ResourceDocument file convention for binary/large files."
      ],
      draftUi: {
        title: "Contracts catalog",
        description: "Read-only reference panel showing shared contract types and version metadata.",
        html: `<div class="draft-mock">
          <div class="row g-3">
            <div class="col-md-4">
              <div class="mock-window h-100">
                <div class="small text-secondary text-uppercase fw-semibold mb-2">Models</div>
                <ul class="list-group list-group-flush small">
                  <li class="list-group-item px-0 py-1">PackageManifest</li>
                  <li class="list-group-item px-0 py-1">PackageSummary</li>
                  <li class="list-group-item px-0 py-1">PackageVersion</li>
                  <li class="list-group-item px-0 py-1">RequestLogEntry</li>
                  <li class="list-group-item px-0 py-1">WorkspaceEntry</li>
                </ul>
              </div>
            </div>
            <div class="col-md-8">
              <div class="mock-window h-100">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <div class="fw-semibold">PackageVersion</div>
                    <div class="small text-secondary">Immutable release descriptor</div>
                  </div>
                  <span class="badge text-bg-light border">v0.1.0</span>
                </div>
                <div class="small text-secondary text-uppercase fw-semibold mb-1">Fields</div>
                <div class="row row-cols-2 g-2 small">
                  <div><code>id</code> package ID</div>
                  <div><code>version</code> semantic version</div>
                  <div><code>type</code> static | groovy</div>
                  <div><code>entry</code> entry point</div>
                  <div><code>state</code> stored | loaded | unloaded</div>
                  <div><code>manifest</code> parsed manifest</div>
                </div>
              </div>
            </div>
          </div>
        </div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Package Contracts API Schema", version: "0.1.0", description: "Shared models used by all package-host APIs. Endpoint paths are defined by the owning module specs." },
        paths: {},
        components: {
          schemas: {
            PackageManifest: {
              type: "object",
              required: ["id", "name", "version", "type", "entry"],
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                version: { type: "string" },
                type: { type: "string", enum: ["static", "groovy"] },
                entry: { type: "string" }
              }
            },
            PackageVersion: {
              type: "object",
              required: ["id", "version", "type", "state"],
              properties: {
                id: { type: "string" },
                version: { type: "string" },
                type: { type: "string", enum: ["static", "groovy"] },
                state: { type: "string", enum: ["STORED", "LOADED", "UNLOADED", "ERROR"] },
                active: { type: "boolean" }
              }
            },
            RequestLogEntry: {
              type: "object",
              properties: {
                requestId: { type: "string" },
                packageId: { type: "string" },
                version: { type: "string" },
                method: { type: "string" },
                path: { type: "string" },
                status: { type: "integer" },
                durationMs: { type: "integer" },
                timestamp: { type: "string", format: "date-time" },
                error: { type: "string" }
              }
            },
            WorkspaceEntry: {
              type: "object",
              properties: {
                path: { type: "string" },
                directory: { type: "boolean" },
                size: { type: "integer" },
                modifiedAt: { type: "string", format: "date-time" }
              }
            }
          }
        }
      },
      interface: `public interface PackageAdminApi {
  List<PackageSummary> listPackages();
  PackageDetail getPackage(String packageId);
  PackageVersion submitPackage(MultipartFile archive);
  PackageVersion loadVersion(String packageId, String version);
  void unloadPackage(String packageId);
  PackageVersion switchVersion(String packageId, String version);
}

public interface PackageHostApi {
  HostResponse handle(HostRequest request);
}

public interface PackageProvider {
  PackageVersion store(PackageArchive archive);
  List<PackageVersion> versions(String packageId);
  Optional<PackageVersion> find(String packageId, String version);
  List<PackageFile> readFiles(String packageId, String version);
  Path workspaceRoot(String packageId, String version);
  boolean remove(String packageId, String version);
}`
    },
    {
      id: "package-provider",
      name: "Package Provider",
      location: "platform-api/src/main/java/com/example/platform/provider/",
      responsibility: "Provider port and Data Resource API-backed implementation for validated package storage, version listing, file/entry access, and workspace persistence (no direct filesystem storage).",
      contracts: ["PackageProvider", "PackageArchiveValidator", "ResourcePackageProvider", "ResourceApiStorageClient"],
      useCases: ["UC-7", "UC-8", "UC-9", "UC-10", "UC-11", "UC-29", "UC-30"],
      requirements: [
        "Validate ZIP archives before storage: manifest present, manifest schema valid, type is static or groovy, entry exists, no absolute paths, no '..' traversal, and size limits respected.",
        "All storage uses Data Resource API apps: package-host-packages (metadata/manifests), package-host-state (active/unloaded state), package-host-files (file upload/download API for archives/content/entry files), package-host-workspaces (file upload/download API for workspace files), package-host-logs.",
        "Own only package-host-* Resource API apps per module app ownership rule; never read or write another module's apps.",
        "Store files via Data Resource API file upload/download APIs: metadata ResourceDocuments (type=file, filename, mimeType, size, checksum) plus raw bytes; read/write/replace/delete through Resource API file client.",
        "Reject duplicate package/version combinations.",
        "Read and update the manifest entry file (index.html/main.groovy) as a file document while preserving manifest and version identity.",
        "Replace FolderPackageProvider as default; keep provider port for test/fake implementations."
      ],
      draftUi: {
        title: "Provider storage view",
        description: "Upload drop zone and folder-provider layout summary shown in the admin UI.",
        html: `<div class="draft-mock">
          <div class="row g-3">
            <div class="col-md-5">
              <div class="mock-window h-100 border-dashed text-center py-4">
                <div class="fw-semibold mb-1">Submit package ZIP</div>
                <div class="small text-secondary">Drag a .zip file or choose a package archive</div>
                <button class="btn btn-sm btn-primary mt-3" type="button">Choose ZIP</button>
                <div class="small text-secondary mt-2">manifest.json required</div>
              </div>
            </div>
            <div class="col-md-7">
              <div class="mock-window h-100">
                <div class="small text-secondary text-uppercase fw-semibold mb-2">Folder provider layout</div>
                <pre class="small mb-0 bg-body-tertiary p-2 rounded">data/package-host/packages/
  hello-app/
    1.0.0/
      manifest.json
      package.zip
      content/
        index.html</pre>
                <div class="d-flex gap-2 mt-2 small text-secondary">
                  <span class="badge text-bg-success">ZIP valid</span>
                  <span class="badge text-bg-light border">FolderPackageProvider</span>
                </div>
              </div>
            </div>
          </div>
        </div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Package Provider Storage API", version: "0.1.0", description: "Provider-facing view of stored versions exposed through the admin API." },
        paths: {
          "/api/packages/{id}/versions": {
            get: {
              summary: "List stored versions",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              responses: { "200": { description: "Stored versions", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/PackageVersion" } } } } } }
            }
          },
          "/api/packages/{id}/versions/{version}": {
            delete: {
              summary: "Remove an inactive stored version",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "204": { description: "Removed" }, "409": { description: "Version is active" } }
            }
          }
        },
        components: {
          schemas: {
            PackageVersion: {
              type: "object",
              properties: { id: { type: "string" }, version: { type: "string" }, type: { type: "string" }, state: { type: "string" } }
            }
          }
        }
      },
      interface: `public interface PackageProvider {
  PackageVersion store(PackageArchive archive);
  List<PackageVersion> versions(String packageId);
  Optional<PackageVersion> find(String packageId, String version);
  List<PackageFile> readFiles(String packageId, String version);
  Optional<PackageFile> readFile(String packageId, String version, String relativePath);
  EntryFile readEntry(String packageId, String version);
  EntryFile updateEntry(String packageId, String version, String content);
  Path workspaceRoot(String packageId, String version);
  boolean remove(String packageId, String version);
}

public final class PackageArchiveValidator {
  public PackageManifest validate(Path zipFile);
}`
    },
    {
      id: "package-lifecycle",
      name: "Lifecycle Registry",
      location: "platform-api/src/main/java/com/example/platform/runtime/",
      responsibility: "Stored-version registry and atomic load/unload/switch active version with rollback on failure.",
      contracts: ["PackageRegistry", "PackageLifecycleService"],
      useCases: ["UC-3", "UC-4", "UC-5"],
      requirements: [
        "Persist active/unloaded state in Data Resource API app package-host-state so load/unload/switch survive restart.",
        "Load verifies runtime prerequisites before activating; failures keep previous active version.",
        "Unload clears the active version but retains stored files.",
        "Switch version atomically replaces the active version; rollback on failure.",
        "Reject deleting or switching to versions that are missing or invalid."
      ],
      draftUi: {
        title: "Package detail lifecycle controls",
        description: "Version list with load, unload, switch, and active-version indicators.",
        html: `<div class="draft-mock">
          <div class="mock-window">
            <div class="d-flex justify-content-between align-items-start mb-3">
              <div>
                <div class="fw-semibold">hello-app</div>
                <div class="small text-secondary">static · active 1.2.0 · /p/hello-app/</div>
              </div>
              <button class="btn btn-sm btn-outline-danger" type="button">Unload</button>
            </div>
            <div class="table-responsive">
              <table class="table table-sm align-middle mb-0">
                <thead><tr><th>Version</th><th>Type</th><th>State</th><th class="text-end">Action</th></tr></thead>
                <tbody>
                  <tr class="table-success">
                    <td>1.2.0</td><td>static</td>
                    <td><span class="badge text-bg-success">LOADED</span></td>
                    <td class="text-end"><button class="btn btn-sm btn-outline-secondary" type="button" disabled>Active</button></td>
                  </tr>
                  <tr>
                    <td>1.1.0</td><td>static</td>
                    <td><span class="badge text-bg-light border">STORED</span></td>
                    <td class="text-end"><button class="btn btn-sm btn-primary" type="button">Switch</button></td>
                  </tr>
                  <tr>
                    <td>1.0.0</td><td>static</td>
                    <td><span class="badge text-bg-light border">UNLOADED</span></td>
                    <td class="text-end"><button class="btn btn-sm btn-primary" type="button">Load</button></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Package Lifecycle API", version: "0.1.0", description: "Load, unload, and switch active package versions." },
        paths: {
          "/api/packages/{id}/versions/{version}/load": {
            post: {
              summary: "Load a version as active",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "Loaded version" }, "404": { description: "Unknown package or version" } }
            }
          },
          "/api/packages/{id}/unload": {
            post: {
              summary: "Unload active version",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              responses: { "204": { description: "Unloaded" } }
            }
          },
          "/api/packages/{id}/switch": {
            post: {
              summary: "Switch active version",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["version"], properties: { version: { type: "string" } } } } } },
              responses: { "200": { description: "Switched version" }, "409": { description: "Switch failed" } }
            }
          }
        }
      },
      interface: `public interface PackageLifecycleService {
  PackageState state(String packageId);
  PackageVersion load(String packageId, String version);
  void unload(String packageId);
  PackageVersion switchVersion(String packageId, String version);
  Optional<ActivePackage> active(String packageId);
  Optional<ActivePackage> pinned(String packageId, String version);
}`
    },
    {
      id: "package-host-runtime",
      name: "Host Runtime",
      location: "platform-api/src/main/java/com/example/platform/host/",
      responsibility: "Route /p/{id}/**, serve static packages, execute Groovy packages with request context, and map responses.",
      contracts: ["PackageHostApi", "StaticPackageHost", "GroovyPackageHost", "GroovyPackageRunner"],
      useCases: ["UC-12", "UC-13", "UC-14", "UC-15"],
      requirements: [
        "Resolve /p/{packageId}/** against the active version and /p/{packageId}@{version}/** against a pinned version.",
        "Static packages serve extracted files with directory index fallback to manifest entry; relative assets work under the URL prefix.",
        "Groovy packages execute entry script per request with RequestContext including method, path, query, headers, body, and workspace directory.",
        "Groovy script response maps to status, headers, and body; uncaught errors return 500 and are logged.",
        "Missing or unloaded packages return structured 404/409 errors without leaking filesystem paths.",
        "Updated entry files take effect on the next request: static host reads saved content immediately; Groovy runtime invalidates cached script class and recompiles."
      ],
      draftUi: {
        title: "Hosted backend package preview",
        description: "Host URL preview showing a Groovy package response and request metadata.",
        html: `<div class="draft-mock">
          <div class="mock-window">
            <div class="d-flex align-items-center gap-2 mb-3">
              <span class="badge text-bg-secondary">GET</span>
              <div class="mock-url flex-grow-1 bg-body-tertiary border rounded px-2 py-1">/p/hello-groovy/users/42?verbose=1</div>
              <button class="btn btn-sm btn-outline-primary" type="button">Open</button>
            </div>
            <div class="row g-2 small">
              <div class="col-md-5">
                <div class="border rounded p-2 h-100">
                  <div class="fw-semibold mb-1">Request context</div>
                  <div class="text-secondary">method: GET</div>
                  <div class="text-secondary">package: hello-groovy@2.0.0</div>
                  <div class="text-secondary">workspace: workspaces/hello-groovy/2.0.0</div>
                </div>
              </div>
              <div class="col-md-7">
                <div class="border rounded p-2 h-100">
                  <div class="d-flex justify-content-between mb-1">
                    <span class="fw-semibold">Response</span>
                    <span class="badge text-bg-success">200 · 12 ms</span>
                  </div>
                  <pre class="small mb-0">{
  "user": 42,
  "cached": true
}</pre>
                </div>
              </div>
            </div>
          </div>
        </div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Package Host Runtime", version: "0.1.0", description: "Hosted package URL surface served at /p." },
        paths: {
          "/p/{packageId}/{path}": {
            get: {
              summary: "Serve a hosted package request",
              parameters: [
                { name: "packageId", in: "path", required: true, schema: { type: "string" } },
                { name: "path", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: {
                "200": { description: "Static file or Groovy response", content: { "text/html": { schema: { type: "string" } }, "application/json": { schema: { type: "object" } } } },
                "404": { description: "Package or resource not found" },
                "409": { description: "Package unloaded or version conflict" }
              }
            },
            post: {
              summary: "Handle a hosted backend package request",
              parameters: [
                { name: "packageId", in: "path", required: true, schema: { type: "string" } },
                { name: "path", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "Groovy response" } }
            }
          }
        }
      },
      interface: `public interface PackageHost {
  HostResponse handle(HostRequest request);
}

public record RequestContext(
    String requestId,
    String packageId,
    String version,
    String method,
    String path,
    Map<String, String> query,
    Map<String, List<String>> headers,
    String body,
    Path workspaceDir) {}

public interface GroovyPackageRunner {
  GroovyResponse execute(GroovyPackage pkg, RequestContext context);
}`
    },
    {
      id: "package-observability",
      name: "Logs and Workspace",
      location: "platform-api/src/main/java/com/example/platform/runtime/",
      responsibility: "Per-request backend logs, workspace directory management, and safe workspace browsing.",
      contracts: ["RequestLogStore", "WorkspaceManager", "WorkspaceService"],
      useCases: ["UC-16", "UC-17", "UC-18", "UC-19", "UC-20"],
      requirements: [
        "Persist request log entries as Resource API documents in app package-host-logs (and workspace files in package-host-workspaces) with filters/paging through the existing APIs.",
        "Append one request log record per Groovy backend request including requestId, package/version, timestamp, method, path, status, duration, error, and captured log lines.",
        "Support paginated log listing with filters for version, status range, method, path, and time.",
        "Resolve a persistent workspace directory per package/version under the provider boundary.",
        "Expose workspace listing and file read/download with path traversal protection and size limits.",
        "Groovy request bindings expose workspace access and logger; log lines are associated with the request ID."
      ],
      draftUi: {
        title: "Request logs and workspace inspector",
        description: "Backend package observability view with request table and workspace file preview.",
        html: `<div class="draft-mock">
          <div class="row g-3">
            <div class="col-md-7">
              <div class="mock-window h-100">
                <div class="d-flex justify-content-between mb-2">
                  <span class="fw-semibold">Requests</span>
                  <span class="small text-secondary">hello-groovy · v2.0.0</span>
                </div>
                <table class="table table-sm small mb-0">
                  <thead><tr><th>Method</th><th>Path</th><th>Status</th><th>Time</th><th>Duration</th></tr></thead>
                  <tbody>
                    <tr class="table-active"><td>GET</td><td>/p/hello-groovy/users/42</td><td><span class="badge text-bg-success">200</span></td><td>12:31:04</td><td>12 ms</td></tr>
                    <tr><td>POST</td><td>/p/hello-groovy/orders</td><td><span class="badge text-bg-danger">500</span></td><td>12:30:51</td><td>48 ms</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div class="col-md-5">
              <div class="mock-window h-100">
                <div class="small text-secondary text-uppercase fw-semibold mb-2">Workspace</div>
                <ul class="list-group list-group-flush small mb-2">
                  <li class="list-group-item px-0 py-1">data/current.json</li>
                  <li class="list-group-item px-0 py-1">logs/last-run.log</li>
                </ul>
                <pre class="small mb-0 bg-body-tertiary p-2 rounded">{
  "visits": 14
}</pre>
              </div>
            </div>
          </div>
        </div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Package Observability API", version: "0.1.0", description: "Backend request logs and workspace data inspection." },
        paths: {
          "/api/packages/{id}/logs": {
            get: {
              summary: "List backend request logs",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "query", schema: { type: "string" } },
                { name: "status", in: "query", schema: { type: "integer" } },
                { name: "page", in: "query", schema: { type: "integer", default: 0 } },
                { name: "size", in: "query", schema: { type: "integer", default: 20 } }
              ],
              responses: { "200": { description: "Request log page" } }
            }
          },
          "/api/packages/{id}/logs/{requestId}": {
            get: {
              summary: "Get request log detail",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "requestId", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "Request log entry with log lines" }, "404": { description: "Not found" } }
            }
          },
          "/api/packages/{id}/workspace": {
            get: {
              summary: "List workspace directory",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "query", schema: { type: "string" } },
                { name: "path", in: "query", schema: { type: "string", default: "" } }
              ],
              responses: { "200": { description: "Workspace entries" } }
            }
          },
          "/api/packages/{id}/workspace/file": {
            get: {
              summary: "Read or download workspace file",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "query", schema: { type: "string" } },
                { name: "path", in: "query", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "File content" }, "400": { description: "Invalid path" } }
            }
          }
        }
      },
      interface: `public interface RequestLogStore {
  void record(RequestLogEntry entry);
  List<RequestLogEntry> list(String packageId, RequestLogFilter filter);
  Optional<RequestLogEntry> find(String packageId, String requestId);
}

public interface WorkspaceManager {
  Path root(String packageId, String version);
  Path resolve(String packageId, String version, String relativePath);
  List<WorkspaceEntry> list(String packageId, String version, String relativePath);
}`
    },
    {
      id: "platform-admin-api",
      name: "Admin API",
      location: "platform-api/src/main/java/com/example/platform/api/",
      responsibility: "REST controllers and auto-configuration for package management, logs, and workspace endpoints.",
      contracts: ["PackageAdminController", "RequestLogController", "WorkspaceController"],
      useCases: ["UC-1", "UC-2", "UC-6", "UC-16", "UC-17", "UC-18", "UC-19", "UC-24", "UC-25"],
      requirements: [
        "Expose REST endpoints under /api/packages for list/search/query, detail, ZIP submission, versions, load, unload, switch, and inactive version/package delete.",
        "Expose log and workspace endpoints under /api/packages/{id}/logs and /api/packages/{id}/workspace.",
        "Expose entry file endpoints: GET/PUT /api/packages/{id}/versions/{version}/entry to read and update index.html or main.groovy.",
        "Expose POST /api/packages/from-editor to create a new static or Groovy package directly from editor source when no package exists.",
        "Validate Groovy entry syntax before accepting a save and invalidate runtime compile cache after successful save; reject path traversal.",
        "Return structured error bodies and appropriate 400/404/409/413 statuses.",
        "Register via Spring Boot auto-configuration alongside the platform web controller.",
        "Keep request/response JSON aligned with contract models."
      ],
      draftUi: {
        title: "API endpoint reference",
        description: "Endpoint overview shown beside the admin UI for quick verification.",
        html: `<div class="draft-mock">
          <div class="mock-window">
            <div class="table-responsive">
              <table class="table table-sm align-middle mb-0 small">
                <thead><tr><th>Method</th><th>Path</th><th>Purpose</th></tr></thead>
                <tbody>
                  <tr><td><span class="badge text-bg-primary">GET</span></td><td><code>/api/packages?q=</code></td><td>List / query packages</td></tr>
                  <tr><td><span class="badge text-bg-success">POST</span></td><td><code>/api/packages</code></td><td>Submit ZIP package</td></tr>
                  <tr><td><span class="badge text-bg-warning">POST</span></td><td><code>/api/packages/{id}/switch</code></td><td>Switch active version</td></tr>
                  <tr><td><span class="badge text-bg-primary">GET</span></td><td><code>/api/packages/{id}/versions/{version}/entry</code></td><td>Read entry file</td></tr>
                  <tr><td><span class="badge text-bg-primary">PUT</span></td><td><code>/api/packages/{id}/versions/{version}/entry</code></td><td>Update index.html / main.groovy</td></tr>
                  <tr><td><span class="badge text-bg-danger">DELETE</span></td><td><code>/api/packages/{id}/versions/{version}</code></td><td>Delete inactive version</td></tr>
                  <tr><td><span class="badge text-bg-danger">DELETE</span></td><td><code>/api/packages/{id}</code></td><td>Delete unloaded package</td></tr>
                  <tr><td><span class="badge text-bg-primary">GET</span></td><td><code>/api/packages/{id}/logs</code></td><td>List request logs</td></tr>
                  <tr><td><span class="badge text-bg-primary">GET</span></td><td><code>/api/packages/{id}/workspace</code></td><td>Browse workspace</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Package Admin API", version: "0.1.0", description: "Package management, backend request logs, and workspace inspection." },
        paths: {
          "/api/packages": {
            get: {
              summary: "List or query packages",
              parameters: [{ name: "q", in: "query", schema: { type: "string" }, description: "Case-insensitive filter over package id and name" }],
              responses: { "200": { description: "Packages with active version and stored versions", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/PackageSummary" } } } } } }
            },
            post: {
              summary: "Submit a package ZIP",
              requestBody: { required: true, content: { "multipart/form-data": { schema: { type: "object", properties: { file: { type: "string", format: "binary" } } } } } },
              responses: { "201": { description: "Stored version", content: { "application/json": { schema: { $ref: "#/components/schemas/PackageVersion" } } } }, "400": { description: "Invalid archive or manifest" }, "409": { description: "Version exists" } }
            }
          },
          "/api/packages/{id}": {
            get: {
              summary: "Get package detail",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              responses: { "200": { description: "Package detail", content: { "application/json": { schema: { $ref: "#/components/schemas/PackageDetail" } } } }, "404": { description: "Not found" } }
            },
            delete: {
              summary: "Delete unloaded package",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              responses: { "204": { description: "Deleted" }, "409": { description: "Package is active or loaded" }, "404": { description: "Not found" } }
            }
          },
          "/api/packages/{id}/versions": {
            get: {
              summary: "List stored versions",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              responses: { "200": { description: "Versions", content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/PackageVersion" } } } } } }
            }
          },
          "/api/packages/from-editor": {
            post: {
              summary: "Create package from editor source",
              requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/NewPackageRequest" } } } },
              responses: { "201": { description: "Created stored version", content: { "application/json": { schema: { $ref: "#/components/schemas/PackageVersion" } } } }, "400": { description: "Invalid id/version/type/Groovy syntax" }, "409": { description: "Version exists" } }
            }
          },
          "/api/packages/{id}/versions/{version}/entry": {
            get: {
              summary: "Read package entry file",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "Entry file content", content: { "application/json": { schema: { $ref: "#/components/schemas/EntryFile" } } } } }
            },
            put: {
              summary: "Update package entry file",
              description: "Updates content/index.html or content/main.groovy in place. Groovy content is syntax-validated before save and script cache is invalidated.",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "path", required: true, schema: { type: "string" } }
              ],
              requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["content"], properties: { content: { type: "string" } } } } } },
              responses: { "200": { description: "Updated entry file", content: { "application/json": { schema: { $ref: "#/components/schemas/EntryFile" } } } }, "400": { description: "Invalid Groovy syntax or payload" }, "404": { description: "Not found" } }
            }
          },
          "/api/packages/{id}/versions/{version}/load": {
            post: {
              summary: "Load a version",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "Loaded version" }, "404": { description: "Not found" } }
            }
          },
          "/api/packages/{id}/unload": {
            post: {
              summary: "Unload active version",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              responses: { "204": { description: "Unloaded" } }
            }
          },
          "/api/packages/{id}/switch": {
            post: {
              summary: "Switch active version",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["version"], properties: { version: { type: "string" } } } } } },
              responses: { "200": { description: "Active version switched" }, "409": { description: "Switch failed" } }
            }
          },
          "/api/packages/{id}/versions/{version}": {
            delete: {
              summary: "Delete inactive version",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "204": { description: "Deleted" }, "409": { description: "Version active" } }
            }
          },
          "/api/packages/{id}/logs": {
            get: {
              summary: "List backend request logs",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "query", schema: { type: "string" } },
                { name: "status", in: "query", schema: { type: "integer" } },
                { name: "page", in: "query", schema: { type: "integer", default: 0 } },
                { name: "size", in: "query", schema: { type: "integer", default: 20 } }
              ],
              responses: { "200": { description: "Request logs" } }
            }
          },
          "/api/packages/{id}/logs/{requestId}": {
            get: {
              summary: "Get request log detail",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "requestId", in: "path", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "Request log detail" }, "404": { description: "Not found" } }
            }
          },
          "/api/packages/{id}/workspace": {
            get: {
              summary: "List workspace files",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "query", schema: { type: "string" } },
                { name: "path", in: "query", schema: { type: "string" } }
              ],
              responses: { "200": { description: "Workspace entries" } }
            }
          },
          "/api/packages/{id}/workspace/file": {
            get: {
              summary: "Read workspace file",
              parameters: [
                { name: "id", in: "path", required: true, schema: { type: "string" } },
                { name: "version", in: "query", schema: { type: "string" } },
                { name: "path", in: "query", required: true, schema: { type: "string" } }
              ],
              responses: { "200": { description: "File content" }, "400": { description: "Invalid path" } }
            }
          }
        },
        components: {
          schemas: {
            PackageSummary: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                type: { type: "string", enum: ["static", "groovy"] },
                activeVersion: { type: "string", nullable: true },
                versions: { type: "integer" }
              }
            },
            PackageVersion: {
              type: "object",
              properties: { id: { type: "string" }, version: { type: "string" }, type: { type: "string" }, state: { type: "string" }, active: { type: "boolean" } }
            },
            PackageDetail: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                activeVersion: { type: "string", nullable: true },
                versions: { type: "array", items: { $ref: "#/components/schemas/PackageVersion" } },
                hostUrl: { type: "string" }
              }
            },
            EntryFile: {
              type: "object",
              properties: {
                packageId: { type: "string" },
                version: { type: "string" },
                path: { type: "string", description: "Manifest entry path, e.g. index.html or main.groovy" },
                type: { type: "string", enum: ["static", "groovy"] },
                content: { type: "string" },
                updatedAt: { type: "string", format: "date-time" }
              }
            },
            NewPackageRequest: {
              type: "object",
              required: ["id", "version", "type", "content"],
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                version: { type: "string" },
                type: { type: "string", enum: ["static", "groovy"] },
                content: { type: "string", description: "index.html or main.groovy content" }
              }
            }
          }
        }
      },
      interface: `@RestController
@RequestMapping("/api/packages")
public class PackageAdminController implements PackageAdminApi {
  @GetMapping
  public List<PackageSummary> listPackages(@RequestParam(required = false) String q);
  @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public ResponseEntity<PackageVersion> submitPackage(@RequestParam MultipartFile file);
  @PostMapping("/{id}/versions/{version}/load")
  public PackageVersion loadVersion(@PathVariable String id, @PathVariable String version);
  @PostMapping("/{id}/unload")
  public ResponseEntity<Void> unload(@PathVariable String id);
  @PostMapping("/{id}/switch")
  public PackageVersion switchVersion(@PathVariable String id, @RequestBody SwitchRequest request);
  @DeleteMapping("/{id}/versions/{version}")
  public ResponseEntity<Void> deleteVersion(@PathVariable String id, @PathVariable String version);
  @DeleteMapping("/{id}")
  public ResponseEntity<Void> deletePackage(@PathVariable String id);
  @GetMapping("/{id}/versions/{version}/entry")
  public EntryFile readEntry(@PathVariable String id, @PathVariable String version);
  @PutMapping("/{id}/versions/{version}/entry")
  public EntryFile updateEntry(@PathVariable String id, @PathVariable String version, @RequestBody EntryUpdateRequest request);
  @PostMapping("/from-editor")
  public PackageVersion createFromEditor(@RequestBody NewPackageRequest request);
}`
    },
    {
      id: "platform-admin-ui",
      name: "Admin UI",
      location: "platform-web/frontend/src/",
      responsibility: "React UI for package list/query, ZIP submission, lifecycle/version switch, entry file editor, request logs, and workspace browsing.",
      contracts: ["PackagesPage", "PackageDetailView", "EntryEditorView", "RequestLogsView", "WorkspaceView"],
      useCases: ["UC-21", "UC-22", "UC-23", "UC-24", "UC-25", "UC-26", "UC-27", "UC-28"],
      requirements: [
        "Display packages with ID, name, type, active version, stored versions, load state, and host URL.",
        "Manage existing packages: text query/search over package id/name, view detail, load/unload/switch, delete inactive versions and unloaded packages with confirmation and disabled/error states.",
        "Provide New package flow from the editor: package ID, name, version, type (static/groovy), source editor defaulting to index.html/main.groovy, and Create package action; works when no packages exist.",
        "Provide Open package action for static/web packages: opens active host URL /p/{packageId}/ in a new tab; disabled when no active version.",
        "Provide REST Requestor in package detail for Groovy/backend packages: method, path, query/headers, body editor, Send, and response status/headers/duration/body display.",
        "Provide ZIP upload form with validation and submission feedback.",
        "Provide package detail with Load, Unload, and Switch version actions and clear disabled/error states.",
        "Provide Source/Editor tab for a selected version: load manifest entry file (index.html for static, main.groovy for groovy), edit in a code textarea/editor, and Save/Submit the content with save status and validation error feedback.",
        "Show backend package request logs with filtering, pagination, and detail drawer with log lines.",
        "Show workspace file tree/list and preview/download workspace files."
      ],
      draftUi: {
        title: "Package platform admin UI",
        description: "Main admin screen with package list, lifecycle controls, and backend observability tabs.",
        html: `<div class="draft-mock">
          <div class="mock-window">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div>
                <div class="fw-semibold">Packages</div>
                <div class="small text-secondary">Manage hosted static and Groovy packages</div>
              </div>
              <div class="d-flex gap-2">
                <input class="form-control form-control-sm" placeholder="Query packages..." style="width:180px">
                <button class="btn btn-sm btn-primary" type="button">Upload ZIP</button>
              </div>
            </div>
            <div class="row g-2 mb-3 small">
              <div class="col-md-4">
                <div class="border rounded p-2">
                  <div class="d-flex justify-content-between"><span class="fw-semibold">hello-app</span><span class="badge text-bg-success">LOADED</span></div>
                  <div class="text-secondary">static · v1.2.0</div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="border rounded p-2">
                  <div class="d-flex justify-content-between"><span class="fw-semibold">hello-groovy</span><span class="badge text-bg-success">LOADED</span></div>
                  <div class="text-secondary">groovy · v2.0.0</div>
                </div>
              </div>
              <div class="col-md-4">
                <div class="border rounded p-2">
                  <div class="d-flex justify-content-between"><span class="fw-semibold">old-site</span><span class="badge text-bg-light border">UNLOADED</span></div>
                  <div class="text-secondary">static · v1.0.0</div>
                </div>
              </div>
            </div>
            <ul class="nav nav-tabs nav-sm mb-2">
              <li class="nav-item"><span class="nav-link active py-1">Versions</span></li>
              <li class="nav-item"><span class="nav-link py-1">Source</span></li>
              <li class="nav-item"><span class="nav-link py-1">REST Requestor</span></li>
              <li class="nav-item"><span class="nav-link py-1">Logs</span></li>
              <li class="nav-item"><span class="nav-link py-1">Workspace</span></li>
            </ul>
            <div class="d-flex justify-content-between align-items-center border rounded p-2 mb-2">
              <div>
                <div class="small fw-semibold">Static package actions</div>
                <div class="small text-secondary">/p/hello-app/</div>
              </div>
              <button class="btn btn-sm btn-outline-primary" type="button">Open package</button>
            </div>
            <div class="border rounded p-2 mb-2">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <div class="small fw-semibold">REST Requestor · hello-groovy</div>
                <div class="d-flex gap-1">
                  <select class="form-select form-select-sm" style="width:90px"><option>POST</option></select>
                  <input class="form-control form-control-sm" value="/tasks" style="width:110px">
                  <button class="btn btn-sm btn-primary" type="button">Send</button>
                </div>
              </div>
              <pre class="small mb-1 bg-body-tertiary p-2 rounded">{"name":"dummy-task","durationMs":3000}</pre>
              <div class="small text-success">201 Created · 12 ms</div>
            </div>
            <div class="border rounded p-2 mb-2">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <div class="small fw-semibold">index.html · hello-app@1.2.0</div>
                <div class="d-flex gap-1">
                  <button class="btn btn-sm btn-outline-secondary" type="button">Reload</button>
                  <button class="btn btn-sm btn-primary" type="button">Save / Submit</button>
                </div>
              </div>
              <pre class="small mb-0 bg-body-tertiary p-2 rounded">&lt;!doctype html&gt;
&lt;html&gt;
  &lt;body&gt;&lt;h1&gt;Hello Package&lt;/h1&gt;&lt;/body&gt;
&lt;/html&gt;</pre>
            </div>
            <div class="small text-secondary">Select a package to manage versions, edit its entry file, open static packages, send REST requests, and inspect backend logs.</div>
          </div>
        </div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Admin UI", version: "0.1.0", description: "Frontend module. It does not expose an HTTP API; it consumes the Package Admin API under /api/packages/**." },
        paths: {}
      },
      interface: `export interface PackageAdminClient {
  listPackages(query?: string): Promise<PackageSummary[]>;
  getPackage(id: string): Promise<PackageDetail>;
  submitPackage(file: File): Promise<PackageVersion>;
  loadVersion(id: string, version: string): Promise<PackageVersion>;
  unloadPackage(id: string): Promise<void>;
  switchVersion(id: string, version: string): Promise<PackageVersion>;
  deleteVersion(id: string, version: string): Promise<void>;
  deletePackage(id: string): Promise<void>;
  readEntry(id: string, version: string): Promise<EntryFile>;
  updateEntry(id: string, version: string, content: string): Promise<EntryFile>;
  createPackageFromEditor(request: NewPackageRequest): Promise<PackageVersion>;
  openHostUrl(id: string): string;
  sendRestRequest(request: HostRequestDraft): Promise<RestResponse>;
  listLogs(id: string, query: LogQuery): Promise<RequestLogPage>;
  getLog(id: string, requestId: string): Promise<RequestLogEntry>;
  listWorkspace(id: string, version: string, path: string): Promise<WorkspaceEntry[]>;
  readWorkspaceFile(id: string, version: string, path: string): Promise<Blob>;
}`
    }
  ],
  contractUseCases: [
    { contract: "PackageAdminApi", useCases: ["UC-1 List packages/versions", "UC-2 Submit ZIP package", "UC-3 Load package", "UC-4 Unload package", "UC-5 Switch active version", "UC-6 Inspect package metadata"] },
    { contract: "PackageProvider", useCases: ["UC-7 Store validated package", "UC-8 List stored versions", "UC-9 Read package files", "UC-10 Resolve workspace root", "UC-11 Remove stored version"] },
    { contract: "PackageHostApi", useCases: ["UC-12 Serve static package", "UC-13 Execute Groovy package", "UC-14 Route active vs pinned version", "UC-15 Handle missing/unloaded package"] },
    { contract: "ObservabilityApi", useCases: ["UC-16 List request logs", "UC-17 View request detail/log lines", "UC-18 Browse workspace files", "UC-19 Preview workspace file", "UC-20 Read/write workspace from Groovy request"] },
    { contract: "Admin UI", useCases: ["UC-21 Submit package from UI", "UC-22 Load/unload/switch from UI", "UC-23 Inspect logs and workspace from UI", "UC-24 Query, view, and delete existing packages from UI", "UC-25 Edit and save package entry file from UI", "UC-26 Create a new package from editor source", "UC-27 Open package for web packages", "UC-28 Send REST requests to backend packages"] },
    { contract: "ResourceApiStorage", useCases: ["UC-29 Persist package metadata/state via Data Resource API", "UC-30 Persist/read package & workspace files as Resource API file documents", "UC-31 Persist/query request logs via Data Resource API"] }
  ],
  phases: [
    { phase: 0, name: "Plan approval", scope: "Freeze plan, contracts, manifest schema, URL pattern." },
    { phase: 1, name: "Provider and registry", scope: "Contracts/models, folder provider, ZIP validation, lifecycle registry." },
    { phase: 2, name: "Static host and admin API", scope: "Static hosting, /p route resolution, package management API." },
    { phase: 3, name: "Groovy runtime and observability", scope: "Groovy execution, request logs, workspace APIs." },
    { phase: 4, name: "Admin UI", scope: "React package management, upload, logs, and workspace views." },
    { phase: 5, name: "Hardening", scope: "Limits, retention, concurrency, error handling, docs." },
    { phase: 6, name: "Data Resource API storage migration", scope: "Resource API client/provider adapters for metadata, state, files, workspaces, logs; tests UC-29..UC-31." }
  ]
};
