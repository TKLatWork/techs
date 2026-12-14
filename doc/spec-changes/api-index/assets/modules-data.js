window.CHANGE_PLAN = {
  change: "api-index",
  version: "0.6.0",
  shortName: "Doc-ApiIndex",
  targets: ["project/api-index", "project/core/core-app", "project/core/core-web"],
  modules: [
    {
      id: "api-index-contracts",
      name: "API Index Contracts",
      location: "project/api-index/api-index-api/src/main/java/com/example/apiindex/contract/",
      responsibility: "HATEOAS links, API item models, OpenAPI snapshot models, and module API contracts.",
      contracts: ["ApiIndexApi", "ApiItemStore", "OpenApiImporter", "HateoasLink", "ApiItem"],
      useCases: ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6", "UC-7", "UC-8", "UC-9", "UC-13", "UC-14"],
      requirements: [
        "Provide one canonical single entry URL /api-index/api; starting there, every API item, OpenAPI spec, docs/UI link, guide, and base URL must be walkable via HAL links.",
        "Define HAL link and embedded collection models using _links and _embedded.",
        "Define ApiItem with id, title, description, baseUrl, docsUrl, uiUrl, tags, version, source, openApi metadata, enabled, order and _links (self, base, openapi, docs, ui, guide).",
        "Define ApiGuideDocument metadata/content model and item guide read/update contracts; guide HAL rel is 'guide'.",
        "Define contracts for root/items CRUD, OpenAPI file/URL import, OpenAPI snapshot retrieval, and Markdown guide read/update.",
        "Self item id api-index is built-in, links recursively to the entry URL, and cannot be deleted."
      ],
      draftUi: {
        title: "Contract reference panel",
        description: "UI draft of the contract documentation panel inside the API Index web module.",
        html: `<div class="draft-mock"><div class="mock-window">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <div><div class="fw-semibold">Contract reference</div><div class="small text-secondary">HAL and API item models</div></div>
            <input class="form-control form-control-sm" style="max-width:180px" placeholder="Filter models...">
          </div>
          <div class="row g-2 small">
            <div class="col-md-4"><div class="border rounded p-2 h-100"><strong>HateoasLink</strong><div class="text-secondary">href, templated, title</div><div class="badge text-bg-light border mt-2">link</div></div></div>
            <div class="col-md-4"><div class="border rounded p-2 h-100"><strong>ApiItem</strong><div class="text-secondary">id, title, baseUrl, tags, source, enabled, links</div><div class="badge text-bg-light border mt-2">resource</div></div></div>
            <div class="col-md-4"><div class="border rounded p-2 h-100"><strong>OpenApiSnapshot</strong><div class="text-secondary">title, version, servers, paths, fetchedAt</div><div class="badge text-bg-light border mt-2">spec</div></div></div>
          </div>
        </div></div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "API Index Shared Schemas", version: "0.1.0", description: "HAL link, item, and OpenAPI snapshot models." },
        paths: {},
        components: {
          schemas: {
            ApiGuideDocument: {
              type: "object",
              properties: {
                itemId: { type: "string" },
                filename: { type: "string", description: "guides/<itemId>.md" },
                content: { type: "string", description: "Markdown guide content" },
                updatedAt: { type: "string", format: "date-time" }
              }
            },
            HateoasLink: { type: "object", required: ["href"], properties: { href: { type: "string" }, templated: { type: "boolean" }, title: { type: "string" } } },
            ApiItem: {
              type: "object",
              required: ["id", "title", "baseUrl"],
              properties: {
                id: { type: "string" },
                title: { type: "string" },
                description: { type: "string" },
                baseUrl: { type: "string" },
                docsUrl: { type: "string" },
                uiUrl: { type: "string" },
                tags: { type: "array", items: { type: "string" } },
                version: { type: "string" },
                source: { type: "string", enum: ["built-in", "manual", "openapi-file", "openapi-url"] },
                enabled: { type: "boolean" },
                order: { type: "integer" },
                _links: { type: "object", additionalProperties: { $ref: "#/components/schemas/HateoasLink" } }
              }
            }
          }
        }
      },
      interface: `public record HateoasLink(String href, Boolean templated, String title) {}

public record ApiItem(
    String id, String title, String description, String baseUrl, String docsUrl, String uiUrl,
    List<String> tags, String version, ApiItemSource source, boolean enabled, int order,
    OpenApiSnapshot openApi, Map<String, HateoasLink> links) {}

public interface ApiIndexApi {
  ApiIndexRoot root();
  ApiItemCollection items();
  ApiItem item(String id);
  ApiItem create(ApiItemDraft draft);
  ApiItem update(String id, ApiItemDraft draft);
  void delete(String id);
  ApiItem importOpenApiFile(MultipartFile file, ApiItemDraft overrides);
  ApiItem importOpenApiUrl(OpenApiUrlRequest request);
  ApiGuideDocument readGuide(String id);
  ApiGuideDocument updateGuide(String id, GuideUpdateRequest request);
}`
    },
    {
      id: "api-index-store",
      name: "API Item Store",
      location: "project/api-index/api-index-api/src/main/java/com/example/apiindex/store/",
      responsibility: "Provider port and Data Resource API-backed store for API items, OpenAPI snapshots, and Markdown guides with default seeding.",
      contracts: ["ApiItemStore", "ResourceApiItemStore", "ResourceApiClient"],
      useCases: ["UC-2", "UC-3", "UC-6", "UC-7", "UC-8", "UC-13", "UC-14", "UC-15"],
      requirements: [
        "Persist items via Data Resource API app api-index-items, OpenAPI snapshots via api-index-openapi file API, and Markdown guides via api-index-guides file API; no direct filesystem writes under data/api-index.",
        "Own only api-index-* Resource API apps per module app ownership rule; never read or write another module's apps.",
        "Seed built-in items api-index (self), data-resource (/data-resource/api), package-host (/api/packages) with default Markdown guides through Resource API docs when store is empty.",
        "Support atomic CRUD semantics, ordering, enable/disable, duplicate id rejection, self-item delete protection, guide read/write, and guide deletion with item deletion.",
        "Keep store behind a provider port and Resource API client so storage remains centralized in the Data Resource module."
      ],
      draftUi: {
        title: "Storage explorer panel",
        description: "UI draft for browsing the API Index store and its stored OpenAPI snapshots.",
        html: `<div class="draft-mock"><div class="mock-window">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <div><div class="fw-semibold">Storage explorer</div><div class="small text-secondary">data/api-index/</div></div>
            <span class="badge text-bg-success">File store healthy</span>
          </div>
          <table class="table table-sm small mb-0">
            <thead><tr><th>Item</th><th>Source</th><th>Enabled</th><th>OpenAPI snapshot</th></tr></thead>
            <tbody>
              <tr><td>api-index</td><td>built-in</td><td>yes</td><td>built-in</td></tr>
              <tr><td>data-resource</td><td>built-in</td><td>yes</td><td>none</td></tr>
              <tr><td>package-host</td><td>openapi-url</td><td>yes</td><td>package-host.json</td></tr>
            </tbody>
          </table>
        </div></div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "API Item Store", version: "0.1.0", description: "Internal store contract; exposed through the Admin API." },
        paths: {}
      },
      interface: `public interface ApiItemStore {
  List<ApiItem> list();
  Optional<ApiItem> find(String id);
  ApiItem insert(ApiItem item);
  ApiItem save(ApiItem item);
  boolean delete(String id);
  Optional<String> readOpenApi(String id);
  void writeOpenApi(String id, String json);
  Optional<String> readGuide(String id);
  void writeGuide(String id, String markdown);
  boolean hasGuide(String id);
}`
    },
    {
      id: "api-index-openapi",
      name: "OpenAPI Importer",
      location: "project/api-index/api-index-api/src/main/java/com/example/apiindex/openapi/",
      responsibility: "Parse OpenAPI JSON/YAML files, fetch OpenAPI URLs, extract item metadata, and store normalized snapshots.",
      contracts: ["OpenApiImporter", "OpenApiMetadataExtractor"],
      useCases: ["UC-4", "UC-5"],
      requirements: [
        "Parse JSON and YAML OpenAPI 3.x documents and reject invalid specs with clear 400 errors.",
        "Extract title, version, description, servers[0].url, tags, and path count as item metadata.",
        "Fetch OpenAPI URLs server-side with timeout, max size, and http/https scheme validation.",
        "Normalize and store OpenAPI snapshot; duplicate id returns 409 without modifying existing items."
      ],
      draftUi: {
        title: "OpenAPI import form",
        description: "Editor form for adding an API item from an OpenAPI file or URL.",
        html: `<div class="draft-mock"><div class="mock-window">
          <div class="small fw-semibold mb-2">Add from OpenAPI</div>
          <div class="d-flex gap-2 flex-wrap mb-2">
            <button class="btn btn-sm btn-outline-primary" type="button">Upload OpenAPI file</button>
            <input class="form-control form-control-sm" style="max-width:280px" value="https://example.com/openapi.json">
            <button class="btn btn-sm btn-primary" type="button">Import from URL</button>
          </div>
          <div class="small text-secondary">Accepted: OpenAPI 3.x JSON/YAML · extracts title, version, servers, tags</div>
        </div></div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "OpenAPI Import API", version: "0.1.0", description: "Import API items from OpenAPI files or URLs." },
        paths: {
          "/api-index/api/items/from-openapi": {
            post: {
              summary: "Create API item from OpenAPI file",
              requestBody: { required: true, content: { "multipart/form-data": { schema: { type: "object", properties: { file: { type: "string", format: "binary" }, id: { type: "string" }, title: { type: "string" }, baseUrl: { type: "string" } } } } } },
              responses: { "201": { description: "Created API item" }, "400": { description: "Invalid OpenAPI document" }, "409": { description: "Duplicate id" } }
            }
          },
          "/api-index/api/items/from-openapi-url": {
            post: {
              summary: "Create API item from OpenAPI URL",
              requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["url"], properties: { url: { type: "string" }, id: { type: "string" }, title: { type: "string" }, baseUrl: { type: "string" } } } } } },
              responses: { "201": { description: "Created API item" }, "400": { description: "Invalid URL or OpenAPI document" }, "409": { description: "Duplicate id" } }
            }
          }
        }
      },
      interface: `public interface OpenApiImporter {
  ApiItem importFile(MultipartFile file, ApiItemDraft overrides);
  ApiItem importUrl(OpenApiUrlRequest request);
}

public record OpenApiMetadata(String title, String version, String description, String serverUrl, List<String> tags, int pathCount) {}`
    },
    {
      id: "api-index-hateoas-api",
      name: "HATEOAS API",
      location: "project/api-index/api-index-api/src/main/java/com/example/apiindex/api/",
      responsibility: "HAL root resource, items collection, item resources, OpenAPI snapshot endpoint, CRUD, and error handling.",
      contracts: ["ApiIndexController", "ApiItemController", "ApiExceptionHandler"],
      useCases: ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6", "UC-7", "UC-8", "UC-9", "UC-13", "UC-14"],
      requirements: [
        "Serve root GET /api-index/api with application/hal+json, self link, items/openapi/ui links, and embedded items; this is the single URL for discovering and learning all APIs.",
        "Each embedded/item resource exposes _links for self, base, openapi (when spec exists), docs, ui, and guide so agents can walk from root to usage docs, attached Markdown info, and endpoints.",
        "Always include the self item linking recursively to the API Index root; include Resource API and Package Host API defaults.",
        "Provide item CRUD, OpenAPI file/URL import, OpenAPI snapshot retrieval, Markdown guide GET (text/markdown) and PUT (JSON content), and API Index /openapi document endpoints.",
        "Return structured 400/404/409 errors and reject deletion of the built-in self item."
      ],
      draftUi: {
        title: "HATEOAS entry explorer",
        description: "UI draft for walking the single entry URL and inspecting HAL links and embedded items.",
        html: `<div class="draft-mock"><div class="mock-window">
          <div class="d-flex align-items-center gap-2 mb-2">
            <span class="badge text-bg-secondary">GET</span>
            <div class="mock-url flex-grow-1 bg-body-tertiary border rounded px-2 py-1">/api-index/api</div>
            <button class="btn btn-sm btn-primary" type="button">Follow</button>
          </div>
          <div class="d-flex flex-wrap gap-1 mb-2 small">
            <span class="badge text-bg-light border">self → /api-index/api</span>
            <span class="badge text-bg-light border">items → /api-index/api/items</span>
            <span class="badge text-bg-light border">openapi → /api-index/api/openapi</span>
            <span class="badge text-bg-light border">ui → /api-index/</span>
          </div>
          <div class="small text-secondary text-uppercase fw-semibold mb-1">Embedded API items</div>
          <div class="row g-2 small">
            <div class="col-md-4"><div class="border rounded p-2"><strong>API Index</strong><div class="text-secondary">self · base · openapi · ui</div></div></div>
            <div class="col-md-4"><div class="border rounded p-2"><strong>Data Resource API</strong><div class="text-secondary">self · base · docs</div></div></div>
            <div class="col-md-4"><div class="border rounded p-2"><strong>Package Host API</strong><div class="text-secondary">self · base · openapi</div></div></div>
          </div>
        </div></div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "API Index HATEOAS API", version: "0.2.0", description: "Single-URL HAL entry point: start at /api-index/api and walk links to discover and learn every API." },
        paths: {
          "/api-index/api": {
            get: { summary: "Single-URL HATEOAS entry point", description: "Start here to discover and learn all APIs by walking links.", responses: { "200": { description: "HAL root with _links and _embedded.items", content: { "application/hal+json": { schema: { type: "object" } } } } } }
          },
          "/api-index/api/openapi": {
            get: { summary: "OpenAPI document for the API Index itself", responses: { "200": { description: "OpenAPI JSON" } } }
          },
          "/api-index/api/items": {
            get: { summary: "List API items", responses: { "200": { description: "HAL collection" } } },
            post: {
              summary: "Create manual API item",
              requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/ApiItemDraft" } } } },
              responses: { "201": { description: "Created item" }, "400": { description: "Validation error" }, "409": { description: "Duplicate id" } }
            }
          },
          "/api-index/api/items/{id}": {
            get: { summary: "Get API item", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "HAL item" }, "404": { description: "Not found" } } },
            put: { summary: "Update API item", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Updated item" }, "404": { description: "Not found" } } },
            delete: { summary: "Delete API item", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "204": { description: "Deleted" }, "409": { description: "Self item cannot be deleted" } } }
          },
          "/api-index/api/items/{id}/openapi": {
            get: { summary: "Get stored OpenAPI snapshot", parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "OpenAPI JSON" }, "404": { description: "No snapshot" } } }
          },
          "/api-index/api/items/{id}/guide": {
            get: {
              summary: "Read item Markdown guide",
              description: "Returns attached .md guide content as text/markdown.",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              responses: { "200": { description: "Markdown guide", content: { "text/markdown": { schema: { type: "string" } } } }, "404": { description: "Guide not found" } }
            },
            put: {
              summary: "Update item Markdown guide",
              parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
              requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["content"], properties: { content: { type: "string" } } } } } },
              responses: { "200": { description: "Updated guide document", content: { "application/json": { schema: { $ref: "#/components/schemas/ApiGuideDocument" } } } }, "404": { description: "Item not found" } }
            }
          }
        },
        components: {
          schemas: {
            ApiItemDraft: {
              type: "object",
              required: ["id", "title", "baseUrl"],
              properties: { id: { type: "string" }, title: { type: "string" }, description: { type: "string" }, baseUrl: { type: "string" }, docsUrl: { type: "string" }, uiUrl: { type: "string" }, tags: { type: "array", items: { type: "string" } }, enabled: { type: "boolean" }, order: { type: "integer" } }
            }
          }
        }
      },
      interface: `@RestController
@RequestMapping("/api-index/api")
public class ApiIndexController implements ApiIndexApi {
  @GetMapping(produces = "application/hal+json")
  public ApiIndexRoot root();
  @GetMapping("/items")
  public ApiItemCollection items();
  @GetMapping("/items/{id}")
  public ApiItem item(@PathVariable String id);
  @PostMapping("/items")
  public ResponseEntity<ApiItem> create(@RequestBody ApiItemDraft draft);
  @DeleteMapping("/items/{id}")
  public ResponseEntity<Void> delete(@PathVariable String id);
  @GetMapping(value = "/items/{id}/guide", produces = "text/markdown")
  public String readGuide(@PathVariable String id);
  @PutMapping("/items/{id}/guide")
  public ApiGuideDocument updateGuide(@PathVariable String id, @RequestBody GuideUpdateRequest request);
}`
    },
    {
      id: "api-index-web",
      name: "API Index Web",
      location: "project/api-index/api-index-web/frontend/src/",
      responsibility: "React Viewer and Editor UI for browsing HATEOAS links/items and managing API items including OpenAPI file/URL import.",
      contracts: ["ApiIndexPage", "ApiIndexViewer", "ApiIndexEditor", "OpenApiImportPanel", "ApiIndexClient"],
      useCases: ["UC-10", "UC-11", "UC-12", "UC-13", "UC-14"],
      requirements: [
        "Viewer mode: prominently show the single entry URL /api-index/api, root HAL links and embedded API items, item detail with self/base/docs/ui/openapi/guide links, OpenAPI spec via Swagger UI with working Try it out → Execute calls (servers/response definitions present), and Guide tab rendering the item Markdown info source.",
        "Editor mode: add manual item, edit item fields/links/tags/order/enabled, delete item with confirmation and self-item protection.",
        "Provide per-item Markdown guide editor (.md) with Load/Reload and Save through the item guide API; show save status/errors.",
        "Add from OpenAPI file upload (JSON/YAML) and add from OpenAPI URL with progress/error feedback and duplicate handling.",
        "Show validation/import errors clearly and refresh viewer/editor state after successful changes."
      ],
      draftUi: {
        title: "API Index viewer and editor",
        description: "Web UI with Viewer/Editor modes, HAL links, and OpenAPI import controls.",
        html: `<div class="draft-mock"><div class="mock-window">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <div class="fw-semibold">API Index</div>
            <div class="d-flex gap-1">
              <button class="btn btn-sm btn-outline-secondary" type="button">Viewer</button>
              <button class="btn btn-sm btn-primary" type="button">Editor</button>
            </div>
          </div>
          <div class="row g-2 small mb-2">
            <div class="col-md-4"><div class="border rounded p-2"><strong>API Index</strong><div class="text-secondary">self → /api-index/api</div></div></div>
            <div class="col-md-4"><div class="border rounded p-2"><strong>Data Resource API</strong><div class="text-secondary">self → /data-resource/api</div></div></div>
            <div class="col-md-4"><div class="border rounded p-2"><strong>Package Host API</strong><div class="text-secondary">self → /api/packages</div></div></div>
          </div>
          <div class="border rounded p-2 mb-2">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <div class="small fw-semibold">Guide · README.md</div>
              <div class="d-flex gap-1">
                <button class="btn btn-sm btn-outline-secondary" type="button">Reload</button>
                <button class="btn btn-sm btn-primary" type="button">Save guide</button>
              </div>
            </div>
            <pre class="small mb-0 bg-body-tertiary p-2 rounded">## Data Resource API
Use GET /data-resource/api to list resources...</pre>
          </div>
          <div class="border rounded p-2">
            <div class="small fw-semibold mb-1">Add API item</div>
            <div class="d-flex gap-2 flex-wrap">
              <input class="form-control form-control-sm" style="max-width:120px" placeholder="id">
              <input class="form-control form-control-sm" style="max-width:160px" placeholder="baseUrl">
              <button class="btn btn-sm btn-primary" type="button">Add</button>
              <button class="btn btn-sm btn-outline-primary" type="button">From OpenAPI file</button>
              <button class="btn btn-sm btn-outline-primary" type="button">From OpenAPI URL</button>
            </div>
          </div>
        </div></div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "API Index Web", version: "0.1.0", description: "Frontend module. No exposed HTTP API; consumes /api-index/api." },
        paths: {}
      },
      interface: `export interface ApiIndexClient {
  root(): Promise<ApiRoot>;
  listItems(): Promise<ApiItem[]>;
  getItem(id: string): Promise<ApiItem>;
  createItem(draft: ApiItemDraft): Promise<ApiItem>;
  updateItem(id: string, draft: ApiItemDraft): Promise<ApiItem>;
  deleteItem(id: string): Promise<void>;
  importOpenApiFile(file: File, overrides?: Partial<ApiItemDraft>): Promise<ApiItem>;
  importOpenApiUrl(url: string, overrides?: Partial<ApiItemDraft>): Promise<ApiItem>;
  getOpenApi(id: string): Promise<object>;
  readGuide(id: string): Promise<string>;
  updateGuide(id: string, markdown: string): Promise<ApiGuideDocument>;
}`
    },
    {
      id: "api-index-core-integration",
      name: "Core Integration",
      location: "project/core/core-app + project/core/core-web/frontend/src/",
      responsibility: "Wire api-index-api into core-app auto-configuration and add the API Index tab in Core Web.",
      contracts: ["CoreWebModules", "ApiIndexAutoConfiguration"],
      useCases: ["UC-12"],
      requirements: [
        "Add api-index-api dependency to core-app; ensure auto-configuration registers API Index endpoints and static UI resources.",
        "Serve web UI at /api-index/ and add API Index tab in Core Web iframe shell.",
        "Verify default items point to existing Resource API and Package Host API endpoints.",
        "Keep runtime data under repository data/api-index/ with cache no-cache static assets behavior inherited."
      ],
      draftUi: {
        title: "Core Web API Index tab",
        description: "Core Web shell with API Index module tab.",
        html: `<div class="draft-mock"><div class="mock-window small">
          <div class="d-flex gap-3 border-bottom pb-2 mb-2"><strong>Core Web</strong><span class="text-secondary">Home</span><span class="text-secondary">Package Platform</span><span class="text-secondary">Data Resource</span><span class="badge text-bg-primary">API Index</span></div>
          <div class="text-secondary">API Index viewer loads at /api-index/index.html inside the shell.</div>
        </div></div>`
      },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Core Integration", version: "0.1.0", description: "Hosting integration; API defined by API Index HATEOAS API." },
        paths: {}
      },
      interface: `const MODULES = [
  { id: "home", label: "Home" },
  { id: "platform", label: "Package Platform", src: "/platform/index.html" },
  { id: "data-resource", label: "Data Resource", src: "/data-resource/index.html" },
  { id: "api-index", label: "API Index", src: "/api-index/index.html" }
];`
    }
  ],
  contractUseCases: [
    { contract: "ApiIndexApi", useCases: ["UC-1 Walk all APIs from single URL /api-index/api", "UC-2 List API items", "UC-3 Add manual item", "UC-4 Add item from OpenAPI file", "UC-5 Add item from OpenAPI URL", "UC-6 Edit item", "UC-7 Delete item", "UC-8 Toggle/reorder items", "UC-9 View stored OpenAPI snapshot", "UC-13 View item Markdown guide via HAL link/API", "UC-14 Save item Markdown guide"] },
    { contract: "ApiIndexClient", useCases: ["UC-10 Viewer browse items and links", "UC-11 Editor manage items and OpenAPI imports", "UC-12 Core Web API Index tab", "UC-13 Viewer Guide tab", "UC-14 Editor Markdown guide editor"] },
    { contract: "ResourceApiItemStore", useCases: ["UC-15 Persist/read API items, OpenAPI snapshots, and Markdown guides via Data Resource API"] }
  ],
  phases: [
    { phase: 1, name: "Contracts and tests", scope: "Module shell, contracts/models, failing contract tests." },
    { phase: 2, name: "Store and defaults", scope: "File store under data/api-index, seed self/resource/package-host items." },
    { phase: 3, name: "OpenAPI importer", scope: "JSON/YAML file parsing and URL fetch with validation/snapshots." },
    { phase: 4, name: "HATEOAS API", scope: "HAL root/items/item endpoints and CRUD/import APIs." },
    { phase: 5, name: "Web viewer/editor", scope: "React viewer/editor with OpenAPI file/URL import and Swagger UI." },
    { phase: 6, name: "Core integration", scope: "core-app dependency, Core Web tab, Playwright tests, hardening." },
    { phase: 7, name: "Data Resource API storage migration", scope: "ResourceApiItemStore for items/snapshots/guides in Resource API apps; tests UC-15." }
  ]
};
