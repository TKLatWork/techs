window.CHANGE_PLAN = {
  change: "data-resource",
  version: "0.8.0",
  shortName: "Doc-DataResource",
  targets: ["project/data-resource", "project/core/core-app", "project/core/core-web"],
  modules: [
    {
      id: "resource-contracts",
      name: "Resource Contracts",
      location: "project/data-resource/resource-api/src/main/java/com/example/resource/contract/",
      responsibility: "ResourceApi contract and immutable/mutable document, query, paging, options, filter, and sort models.",
      contracts: ["ResourceApi", "ResourceDocument", "ResourceQuery", "FieldFilter", "SortOrder", "ResourcePage", "ResourceOptions"],
      useCases: ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6", "UC-7", "UC-8"],
      requirements: [
        "Define ResourceApi contract for app listing, querying, paging, options, and CRUD under /data-resource/api.",
        "ResourceDocument combines meta fields id/app/type/createdAt/updatedAt with arbitrary flat JSON values.",
        "ResourceQuery supports meta filters, field value filters, and ordered sort directives combined with AND.",
        "ResourcePage and ResourceOptions describe paging totals and distinct field values.",
        "Define shared file upload/download APIs and metadata convention (type=file metadata document; raw bytes uploaded/downloaded via multipart/octet-stream APIs; no embedded content field).",
        "Contract files carry contract meta headers and are referenced by contract tests."
      ],
      draftUi: { title: "Contract reference", description: "Inspect resource API models and fields.", html: "<div class='text-secondary small'>Demo unavailable.</div>" },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Resource Contracts", version: "0.8.0", description: "Shared resource document, query, page, and option models." },
        paths: {},
        components: {
          schemas: {
            ResourceDocument: { type: "object", properties: { id: { type: "string" }, app: { type: "string" }, type: { type: "string" }, createdAt: { type: "string", format: "date-time" }, updatedAt: { type: "string", format: "date-time" } }, additionalProperties: true },
            ResourceQuery: { type: "object", properties: { id: { type: "string" }, app: { type: "string" }, type: { type: "string" }, createdAt: { type: "string" }, updatedAt: { type: "string" }, fields: { type: "array", items: { $ref: "#/components/schemas/FieldFilter" } }, sort: { type: "array", items: { $ref: "#/components/schemas/SortOrder" } } } },
            FieldFilter: { type: "object", properties: { field: { type: "string" }, value: { type: "string" } } },
            SortOrder: { type: "object", properties: { field: { type: "string" }, direction: { type: "string", enum: ["asc", "desc"] } } },
            ResourcePage: { type: "object", properties: { items: { type: "array", items: { $ref: "#/components/schemas/ResourceDocument" } }, page: { type: "integer" }, size: { type: "integer" }, total: { type: "integer" }, totalPages: { type: "integer" } } },
            ResourceOptions: { type: "object", properties: { field: { type: "string" }, values: { type: "array", items: {} } } },
            ResourceFileDocument: {
              type: "object",
              required: ["id", "app", "type", "filename", "mimeType", "size"],
              properties: {
                id: { type: "string" },
                app: { type: "string" },
                type: { type: "string", const: "file" },
                filename: { type: "string" },
                mimeType: { type: "string" },
                size: { type: "integer" },
                checksum: { type: "string" },
                path: { type: "string" },
                ownerId: { type: "string" }
              }
            }
          }
        }
      },
      interface: `public interface ResourceApi {
  List<String> apps() throws IOException;
  List<ResourceDocument> findAll(String app, ResourceQuery query) throws IOException;
  ResourcePage findPage(String app, ResourceQuery query, int page, int size) throws IOException;
  ResourceOptions options(String app, String field, ResourceQuery query) throws IOException;
  ResponseEntity<ResourceDocument> create(String app, ResourceDocument document) throws IOException;
  ResponseEntity<ResourceDocument> findById(String app, String id) throws IOException;
  ResponseEntity<ResourceDocument> update(String app, String id, ResourceDocument document) throws IOException;
  ResponseEntity<Void> delete(String app, String id) throws IOException;
}`
    },
    {
      id: "resource-storage",
      name: "Resource Storage",
      location: "project/data-resource/resource-api/src/main/java/com/example/resource/api/storage/",
      responsibility: "Storage port plus Nitrite MVStore implementation storing app-scoped resource documents in data/resources.",
      contracts: ["Storage", "NitriteStorage"],
      useCases: ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6", "UC-7", "UC-8"],
      requirements: [
        "Persist documents and raw file blobs in Nitrite MVStore file data/resources/resources.db under the repository data folder; blobs keyed by (app,id) and deleted with metadata.",
        "Index app, id, type columns and keep meta fields id/app/type/createdAt/updatedAt consistent.",
        "Support AND field/meta filters, ordered sort directions, paging with total count, and distinct field options.",
        "Generate UUID ids when absent; preserve createdAt on update and refresh updatedAt; return false/empty for missing ids.",
        "Expose list apps sorted and clear/close lifecycle for tests."
      ],
      draftUi: { title: "Storage explorer", description: "Inspect apps and documents in the in-memory demo store.", html: "<div class='text-secondary small'>Demo unavailable.</div>" },
      apiDef: { openapi: "3.0.3", info: { title: "Resource Storage", version: "0.1.0", description: "Internal storage port exposed through the Resource REST API." }, paths: {} },
      interface: `public interface Storage extends AutoCloseable {
  List<String> apps();
  List<ResourceDocument> findAll(String app, ResourceQuery query);
  ResourcePage findPage(String app, ResourceQuery query, int page, int size);
  ResourceOptions options(String app, String field, ResourceQuery query);
  Optional<ResourceDocument> findById(String app, String id);
  ResourceDocument create(String app, ResourceDocument document);
  Optional<ResourceDocument> update(String app, String id, ResourceDocument document);
  boolean delete(String app, String id);
  void clear();
  @Override void close();
}`
    },
    {
      id: "resource-rest-api",
      name: "Resource REST API",
      location: "project/data-resource/resource-api/src/main/java/com/example/resource/api/",
      responsibility: "Spring REST controller, auto-configuration, error mapping, and web forward controller for /data-resource.",
      contracts: ["ResourceController", "ResourceApiAutoConfiguration", "ResourceWebController"],
      useCases: ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6", "UC-7", "UC-8", "UC-17", "UC-18", "UC-19"],
      requirements: [
        "Act as canonical storage API for all modules, including multipart file upload/download APIs and file metadata ResourceDocuments for dedicated consumer app namespaces.",
        "Enforce module app ownership: every consuming module uses only apps under its own <module-id>-* namespace declared in the namespace registry; cross-module app reads/writes are forbidden.",
        "Expose /data-resource/api endpoints for apps, list, page, options, create, get, update, delete, plus multipart file upload/replace/download/HEAD APIs under /data-resource/api/files.",
        "Bind query parameters using ResourceQuery model attributes (meta fields, fields[i], sort[i], page/size).",
        "Map invalid app/field arguments to 400 with error body; missing ids to 404.",
        "Provide Spring Boot auto-configuration using resource.store.dir with DataPaths repo-root resolution.",
        "Forward /data-resource and /data-resource/ to /data-resource/index.html."
      ],
      draftUi: { title: "REST request explorer", description: "Try simulated Resource API calls against demo documents.", html: "<div class='text-secondary small'>Demo unavailable.</div>" },
      apiDef: {
        openapi: "3.0.3",
        info: { title: "Data Resource API", version: "0.8.0", description: "Generic app-scoped JSON resource CRUD, query, paging, and field options." },
        paths: {
          "/data-resource/api": { get: { summary: "List apps", responses: { "200": { description: "Sorted app names" } } } },
          "/data-resource/api/{app}": {
            get: { summary: "List documents", parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }], responses: { "200": { description: "Matching documents" } } },
            post: { summary: "Create document", parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }], responses: { "201": { description: "Created document" }, "400": { description: "Invalid request" } } }
          },
          "/data-resource/api/{app}/page": { get: { summary: "Page documents", parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }, { name: "page", in: "query", schema: { type: "integer", default: 0 } }, { name: "size", in: "query", schema: { type: "integer", default: 20 } }], responses: { "200": { description: "ResourcePage" } } } },
          "/data-resource/api/{app}/options": { get: { summary: "Distinct field values", parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }, { name: "field", in: "query", required: true, schema: { type: "string" } }], responses: { "200": { description: "ResourceOptions" }, "400": { description: "field is required" } } } },
          "/data-resource/api/{app}/{id}": {
            get: { summary: "Get document", responses: { "200": { description: "Document" }, "404": { description: "Not found" } } },
            put: { summary: "Update document", responses: { "200": { description: "Updated document" }, "404": { description: "Not found" } } },
            delete: { summary: "Delete document", responses: { "204": { description: "Deleted" }, "404": { description: "Not found" } } }
          },
          "/data-resource/api/files/{app}": {
            post: {
              summary: "Upload file document",
              description: "Multipart upload: raw file bytes stored separately; returns metadata ResourceDocument (type=file).",
              parameters: [{ name: "app", in: "path", required: true, schema: { type: "string" } }],
              requestBody: { required: true, content: { "multipart/form-data": { schema: { type: "object", required: ["file"], properties: { file: { type: "string", format: "binary" }, id: { type: "string" }, path: { type: "string" }, ownerId: { type: "string" }, filename: { type: "string" }, mimeType: { type: "string" } } } } } },
              responses: { "201": { description: "File metadata document" }, "400": { description: "Invalid/empty file or size limit" }, "409": { description: "Duplicate file id" } }
            }
          },
          "/data-resource/api/files/{app}/{id}": {
            put: { summary: "Replace file bytes/metadata", responses: { "200": { description: "Updated metadata" }, "404": { description: "Not found" } } },
            get: { summary: "Download file bytes", responses: { "200": { description: "Raw file bytes with Content-Type/Content-Disposition/Length/ETag", content: { "application/octet-stream": { schema: { type: "string", format: "binary" } } } }, "404": { description: "Not found" } } },
            head: { summary: "File metadata headers only", responses: { "200": { description: "Headers" }, "404": { description: "Not found" } } }
          }
        }
      },
      interface: `@RestController
@RequestMapping("/data-resource/api")
public class ResourceController implements ResourceApi {
  @GetMapping public List<String> apps();
  @GetMapping("/{app}") public List<ResourceDocument> findAll(@PathVariable String app, @ModelAttribute ResourceQuery query);
  @GetMapping("/{app}/page") public ResourcePage findPage(@PathVariable String app, @ModelAttribute ResourceQuery query, @RequestParam int page, @RequestParam int size);
  @GetMapping("/{app}/options") public ResourceOptions options(@PathVariable String app, @RequestParam String field, @ModelAttribute ResourceQuery query);
  @PostMapping("/{app}") public ResponseEntity<ResourceDocument> create(@PathVariable String app, @RequestBody ResourceDocument document);
  @GetMapping("/{app}/{id}") public ResponseEntity<ResourceDocument> findById(@PathVariable String app, @PathVariable String id);
  @PutMapping("/{app}/{id}") public ResponseEntity<ResourceDocument> update(@PathVariable String app, @PathVariable String id, @RequestBody ResourceDocument document);
  @DeleteMapping("/{app}/{id}") public ResponseEntity<Void> delete(@PathVariable String app, @PathVariable String id);
  @PostMapping(value = "/files/{app}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE) public ResourceDocument uploadFile(@PathVariable String app, @RequestPart MultipartFile file, @RequestParam(required = false) String id, @RequestParam(required = false) String mimeType);
  @PutMapping(value = "/files/{app}/{id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE) public ResourceDocument replaceFile(@PathVariable String app, @PathVariable String id, @RequestPart MultipartFile file);
  @GetMapping("/files/{app}/{id}") public ResponseEntity<byte[]> downloadFile(@PathVariable String app, @PathVariable String id);
  @RequestMapping(method = RequestMethod.HEAD, value = "/files/{app}/{id}") public ResponseEntity<Void> headFile(@PathVariable String app, @PathVariable String id);
}`
    },
    {
      id: "resource-web",
      name: "Resource Web",
      location: "project/data-resource/resource-web/frontend/src/",
      responsibility: "Redesigned React resource console: app selector, query/filter/sort builder, paging, field options, document list, robust JSON editor lifecycle, error/in-flight states.",
      contracts: ["ResourceEditorPage", "QueryBuilder", "DocumentList", "JsonDocumentEditor", "ResourceEditorClient"],
      useCases: ["UC-9", "UC-10", "UC-11", "UC-12", "UC-13", "UC-14", "UC-15", "UC-16"],
      requirements: [
        "Load app list from GET /data-resource/api into selector; allow entering a new app; switching app loads documents with loading/empty/error states.",
        "Query builder: meta filters (id/app/type/createdAt/updatedAt), repeatable fields[i].field/value filters, ordered sort[i].field/direction rows (asc/desc).",
        "Paging: page/size controls call /page; show items, total, page, totalPages, prev/next controls.",
        "Field options: fetch /options?field=<field>&current query and show distinct values as suggestions for filters/editor.",
        "Document list: id, type, title, updatedAt, selected state; create-new template action.",
        "JSON editor: client-side JSON validation before submit, Format/Prettify, dirty indicator, preserve createdAt on update, inline validation + API error alerts, disable actions while in flight.",
        "Create/Save/Delete flows with delete confirmation; clear status/error feedback; responsive layout and accessible labels."
      ],
      draftUi: { title: "Redesigned Resource Console working demo", description: "In-memory interactive demo of the redone Resource Web UI (no backend).", html: "<div class='text-secondary small'>Demo unavailable.</div>" },
      apiDef: { openapi: "3.0.3", info: { title: "Resource Web", version: "0.1.0", description: "Frontend module; consumes /data-resource/api." }, paths: {} },
      interface: `export interface ResourceEditorClient {
  listApps(): Promise<string[]>;
  listDocuments(app: string, query?: ResourceQuery): Promise<ResourceDocument[]>;
  pageDocuments(app: string, query: ResourceQuery, page: number, size: number): Promise<ResourcePage>;
  fieldOptions(app: string, field: string, query?: ResourceQuery): Promise<ResourceOptions>;
  createDocument(app: string, document: object): Promise<ResourceDocument>;
  updateDocument(app: string, id: string, document: object): Promise<ResourceDocument>;
  deleteDocument(app: string, id: string): Promise<void>;
}

export interface ResourceQuery {
  id?: string; app?: string; type?: string; createdAt?: string; updatedAt?: string;
  fields?: Array<{ field: string; value: string }>;
  sort?: Array<{ field: string; direction: "asc" | "desc" }>;
}`
    },
    {
      id: "resource-integration",
      name: "Tests and Core Integration",
      location: "project/data-resource/resource-api/src/test + project/core/core-app + core-web",
      responsibility: "Backend/UI contract tests with screenshots and HTML report, core-app auto-config hosting, and Core Web tab.",
      contracts: ["ResourceApiTest", "ResourceWebContractTest", "CoreWebModules"],
      useCases: ["UC-1", "UC-2", "UC-3", "UC-4", "UC-5", "UC-6", "UC-7", "UC-8", "UC-9", "UC-10", "UC-11", "UC-12", "UC-13", "UC-14", "UC-15", "UC-16", "UC-17", "UC-18", "UC-19"],
      requirements: [
        "Use-case contract tests run against real Spring Boot app and real Nitrite storage in temp data dirs without mocks.",
        "Playwright ResourceWebContractTest covers baseline plus redo cases UC-9..UC-16 with screenshots and HTML report.",
        "Core Web shows Data Resource tab pointing to /data-resource/index.html; core-app hosts API/UI and resolves data paths.",
        "CoreApplicationTests verify pages, assets, APIs, and DataPaths repo-root resolution."
      ],
      draftUi: { title: "Core Web integration demo", description: "Switch hosted Core Web module tabs.", html: "<div class='text-secondary small'>Demo unavailable.</div>" },
      apiDef: { openapi: "3.0.3", info: { title: "Resource Integration", version: "0.1.0", description: "Testing and core-app hosting integration." }, paths: {} },
      interface: `const MODULES = [
  { id: "home", label: "Home" },
  { id: "platform", label: "Package Platform", src: "/platform/index.html" },
  { id: "data-resource", label: "Data Resource", src: "/data-resource/index.html" },
  { id: "api-index", label: "API Index", src: "/api-index/index.html" }
];`
    }
  ],
  contractUseCases: [
    { contract: "ResourceApi", useCases: ["UC-1 List apps", "UC-2 List/filter/sort documents", "UC-3 Page documents", "UC-4 Field options", "UC-5 Create document", "UC-6 Get document", "UC-7 Update document", "UC-8 Delete document"] },
    { contract: "ResourceEditorClient", useCases: ["UC-9 Load apps and documents", "UC-10 Query/filter/sort documents", "UC-11 Page documents", "UC-12 Field options suggestions", "UC-13 Create document with validation", "UC-14 Edit/save document with dirty/format support", "UC-15 Delete document with confirmation", "UC-16 Error and in-flight states"] },
    { contract: "ResourceFileApi", useCases: ["UC-17 Upload file via multipart API", "UC-18 Download/HEAD file bytes and headers", "UC-19 Replace/delete file metadata+blob and query metadata"] }
  ],
  phases: [
    { phase: 1, name: "Contracts and storage", scope: "Contracts/models, Storage port, Nitrite storage." },
    { phase: 2, name: "REST API", scope: "ResourceController, auto-config, web forward controller." },
    { phase: 3, name: "Web editor baseline", scope: "React Resource Editor UI and assets." },
    { phase: 4, name: "Tests and integration", scope: "Contract tests, Playwright tests, report, Core Web tab." },
    { phase: 5, name: "Web redo — query/paging/options", scope: "Apps selector, query builder, paging, field options, UC-9..UC-12 tests." },
    { phase: 6, name: "Web redo — editor workflow", scope: "Document list, JSON validation/format/dirty, create/save/delete/confirm, errors/in-flight, UC-13..UC-16 tests." },
    { phase: 7, name: "Shared file upload APIs", scope: "File APIs multipart download metadata, limits, checksum, UC-17..UC-19 tests." },
    { phase: 8, name: "Consumer storage integration", scope: "Shared Resource API storage adapter; package-host and api-index migrations." }
  ]
};
