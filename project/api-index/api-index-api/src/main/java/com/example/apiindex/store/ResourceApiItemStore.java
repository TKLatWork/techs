package com.example.apiindex.store;

import com.example.apiindex.common.ApiIndexException;
import com.example.apiindex.contract.ApiItemStore;
import com.example.apiindex.contract.model.ApiItem;
import com.example.apiindex.contract.model.ApiItemSource;
import com.example.apiindex.contract.model.OpenApiSnapshot;
import com.example.common.resource.ResourceAppNamespaces;
import com.example.resource.api.storage.Storage;
import com.example.resource.contract.model.ResourceDocument;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import tools.jackson.databind.ObjectMapper;

/** Data Resource API-backed store for API Index items and OpenAPI snapshot files. */
public class ResourceApiItemStore implements ApiItemStore {

  public static final String MODULE = ResourceAppNamespaces.API_INDEX;
  public static final String ITEMS_APP =
      ResourceAppNamespaces.ownedApp(MODULE, "api-index-items");
  public static final String OPENAPI_APP =
      ResourceAppNamespaces.ownedApp(MODULE, "api-index-openapi");
  public static final String GUIDES_APP =
      ResourceAppNamespaces.ownedApp(MODULE, "api-index-guides");

  private final Storage storage;
  private final ObjectMapper objectMapper;

  public ResourceApiItemStore(Storage storage, ObjectMapper objectMapper) {
    this.storage = storage;
    this.objectMapper = objectMapper;
    seedDefaults();
  }

  private void seedDefaults() {
    ApiItem self = new ApiItem(
        "api-index", "API Index", "HATEOAS entry point for all APIs, including itself.",
        "/api-index/api", "/api-index/", "/api-index/", List.of("core", "index"),
        "0.2.0", ApiItemSource.BUILT_IN, true, 0, null, null);
    ApiItem resource = new ApiItem(
        "data-resource", "Data Resource API", "Resource storage and query API.",
        "/data-resource/api", "/data-resource/", "/data-resource/", List.of("data", "resources"),
        "0.8.0", ApiItemSource.BUILT_IN, true, 1,
        new OpenApiSnapshot("Data Resource API", "0.8.0", "Resource storage and query API",
            "/", 7, java.time.Instant.now().toString()),
        null);
    ApiItem packages = new ApiItem(
        "package-host", "Package Host API",
        "Static and Groovy package hosting: deploy ZIPs via /api/packages, load/switch versions, "
            + "invoke hosted packages under /p/{packageId}/**, and inspect request logs and workspaces.",
        "/api/packages", "/api-index/api/items/package-host/openapi", "/platform/",
        List.of("packages", "hosting"), "0.9.0", ApiItemSource.BUILT_IN, true, 2,
        new OpenApiSnapshot("Package Host API", "0.9.0",
            "Static and Groovy package hosting, lifecycle, request logs, and workspace API",
            "/", 17, java.time.Instant.now().toString()),
        null);
    List<ApiItem> builtIns = List.of(self, resource, packages);
    if (list().isEmpty()) {
      for (ApiItem item : builtIns) insert(item);
    } else {
      for (ApiItem builtIn : builtIns) {
        find(builtIn.id()).ifPresent(existing -> {
          save(new ApiItem(
              existing.id(),
              builtIn.title(),
              builtIn.description(),
              builtIn.baseUrl(),
              builtIn.docsUrl(),
              builtIn.uiUrl(),
              builtIn.tags(),
              builtIn.version(),
              builtIn.source(),
              existing.enabled(),
              existing.order(),
              builtIn.openApi(),
              null));
        });
      }
    }
    ensureBuiltInOpenApi("data-resource", DATA_RESOURCE_OPENAPI);
    ensureBuiltInOpenApi("package-host", PACKAGE_HOST_API_OPENAPI);
  }

  private static final String DATA_RESOURCE_OPENAPI = """
      {
        "openapi": "3.0.3",
        "info": {
          "title": "Data Resource API",
          "version": "0.8.0",
          "description": "Generic app-scoped JSON resource CRUD, query, paging, fields options, and raw file APIs. Consumer modules must use only app names owned by their module namespace (<module-id>-*)."
        },
        "servers": [{ "url": "/" }],
        "paths": {
          "/data-resource/api": {
            "get": {
              "summary": "List apps",
              "responses": { "200": { "description": "Sorted app names", "content": { "application/json": { "schema": { "type": "array", "items": { "type": "string" } } } } } }
            }
          },
          "/data-resource/api/{app}": {
            "get": {
              "summary": "List documents",
              "parameters": [{ "name": "app", "in": "path", "required": true, "schema": { "type": "string" } }],
              "responses": { "200": { "description": "Matching documents", "content": { "application/json": { "schema": { "type": "array", "items": { "type": "object" } } } } } }
            },
            "post": {
              "summary": "Create document",
              "parameters": [{ "name": "app", "in": "path", "required": true, "schema": { "type": "string" } }],
              "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object" } } } },
              "responses": { "201": { "description": "Created document", "content": { "application/json": { "schema": { "type": "object" } } } }, "400": { "description": "Invalid request" } }
            }
          },
          "/data-resource/api/{app}/page": {
            "get": {
              "summary": "Page documents",
              "parameters": [
                { "name": "app", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "page", "in": "query", "schema": { "type": "integer", "default": 0 } },
                { "name": "size", "in": "query", "schema": { "type": "integer", "default": 20 } }
              ],
              "responses": { "200": { "description": "ResourcePage", "content": { "application/json": { "schema": { "type": "object" } } } } }
            }
          },
          "/data-resource/api/{app}/options": {
            "get": {
              "summary": "List field options",
              "parameters": [{ "name": "app", "in": "path", "required": true, "schema": { "type": "string" } }],
              "responses": { "200": { "description": "Field options", "content": { "application/json": { "schema": { "type": "object" } } } } }
            }
          },
          "/data-resource/api/{app}/{id}": {
            "get": {
              "summary": "Get document",
              "parameters": [
                { "name": "app", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Document", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            },
            "put": {
              "summary": "Update document",
              "parameters": [
                { "name": "app", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object" } } } },
              "responses": { "200": { "description": "Updated document", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            },
            "delete": {
              "summary": "Delete document",
              "parameters": [
                { "name": "app", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "204": { "description": "Deleted" }, "404": { "description": "Not found" } }
            }
          },
          "/data-resource/api/files/{app}": {
            "post": {
              "summary": "Upload file document",
              "parameters": [{ "name": "app", "in": "path", "required": true, "schema": { "type": "string" } }],
              "requestBody": { "required": true, "content": { "multipart/form-data": { "schema": { "type": "object", "properties": { "file": { "type": "string", "format": "binary" } } } } } },
              "responses": { "201": { "description": "File metadata", "content": { "application/json": { "schema": { "type": "object" } } } }, "400": { "description": "Invalid file" } }
            }
          },
          "/data-resource/api/files/{app}/{id}": {
            "put": {
              "summary": "Replace file content",
              "parameters": [
                { "name": "app", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "required": true, "content": { "multipart/form-data": { "schema": { "type": "object", "properties": { "file": { "type": "string", "format": "binary" } } } } } },
              "responses": { "200": { "description": "File metadata", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            },
            "get": {
              "summary": "Download file content",
              "parameters": [
                { "name": "app", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Raw file bytes", "content": { "application/octet-stream": { "schema": { "type": "string", "format": "binary" } } } }, "404": { "description": "Not found" } }
            },
            "head": {
              "summary": "Read file metadata",
              "parameters": [
                { "name": "app", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "File metadata headers" }, "404": { "description": "Not found" } }
            }
          }
        }
      }
      """;

  private static final String PACKAGE_HOST_API_OPENAPI = """
      {
        "openapi": "3.0.3",
        "info": {
          "title": "Package Host API",
          "version": "0.9.0",
          "description": "Static and Groovy package hosting, lifecycle, request logs, and workspace APIs. Deploy ZIPs with POST /api/packages, activate versions with POST /api/packages/{id}/versions/{version}/load, invoke active hosted packages under /p/{packageId}/** or pinned /p/{packageId}@{version}/**, and inspect request logs under /api/packages/{id}/logs."
        },
        "servers": [{ "url": "/" }],
        "paths": {
          "/api/packages": {
            "get": {
              "summary": "List packages",
              "responses": { "200": { "description": "Package summaries", "content": { "application/json": { "schema": { "type": "array", "items": { "type": "object" } } } } } }
            },
            "post": {
              "summary": "Submit package ZIP",
              "requestBody": { "required": true, "content": { "multipart/form-data": { "schema": { "type": "object", "properties": { "file": { "type": "string", "format": "binary" } } } } } },
              "responses": { "201": { "description": "Stored package version", "content": { "application/json": { "schema": { "type": "object" } } } }, "400": { "description": "Invalid archive" }, "409": { "description": "Version exists" } }
            }
          },
          "/api/packages/from-editor": {
            "post": {
              "summary": "Create package from editor",
              "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "id": { "type": "string" }, "name": { "type": "string" }, "version": { "type": "string" }, "type": { "type": "string", "enum": ["static", "groovy"] }, "content": { "type": "string" } } } } } },
              "responses": { "201": { "description": "Stored package version", "content": { "application/json": { "schema": { "type": "object" } } } }, "400": { "description": "Invalid package" }, "409": { "description": "Version exists" } }
            }
          },
          "/api/packages/{id}": {
            "get": {
              "summary": "Get package detail",
              "parameters": [{ "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }],
              "responses": { "200": { "description": "Package detail", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            },
            "delete": {
              "summary": "Delete unloaded package",
              "parameters": [{ "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }],
              "responses": { "204": { "description": "Deleted" }, "404": { "description": "Not found" }, "409": { "description": "Package is active" } }
            }
          },
          "/api/packages/{id}/versions": {
            "get": {
              "summary": "List stored versions",
              "parameters": [{ "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }],
              "responses": { "200": { "description": "Versions", "content": { "application/json": { "schema": { "type": "array", "items": { "type": "object" } } } } } }
            }
          },
          "/api/packages/{id}/versions/{version}": {
            "delete": {
              "summary": "Delete package version",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "204": { "description": "Deleted" }, "404": { "description": "Not found" }, "409": { "description": "Version is active" } }
            }
          },
          "/api/packages/{id}/versions/{version}/load": {
            "post": {
              "summary": "Load package version",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Loaded version", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            }
          },
          "/api/packages/{id}/versions/{version}/entry": {
            "get": {
              "summary": "Read entry file",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Entry file content", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            },
            "put": {
              "summary": "Update entry file",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "content": { "type": "string" } } } } } },
              "responses": { "200": { "description": "Updated entry file", "content": { "application/json": { "schema": { "type": "object" } } } }, "400": { "description": "Invalid content" }, "404": { "description": "Not found" } }
            }
          },
          "/api/packages/{id}/unload": {
            "post": {
              "summary": "Unload active version",
              "parameters": [{ "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }],
              "responses": { "204": { "description": "Unloaded" }, "404": { "description": "Not found" } }
            }
          },
          "/api/packages/{id}/switch": {
            "post": {
              "summary": "Switch active version",
              "parameters": [{ "name": "id", "in": "path", "required": true, "schema": { "type": "string" } }],
              "requestBody": { "required": true, "content": { "application/json": { "schema": { "type": "object", "properties": { "version": { "type": "string" } }, "required": ["version"] } } } },
              "responses": { "200": { "description": "Active version", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            }
          },
          "/api/packages/{id}/logs": {
            "get": {
              "summary": "List request logs",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "query", "schema": { "type": "string" } },
                { "name": "status", "in": "query", "schema": { "type": "integer" } },
                { "name": "method", "in": "query", "schema": { "type": "string" } },
                { "name": "path", "in": "query", "schema": { "type": "string" } },
                { "name": "page", "in": "query", "schema": { "type": "integer", "default": 0 } },
                { "name": "size", "in": "query", "schema": { "type": "integer", "default": 20 } }
              ],
              "responses": { "200": { "description": "Request logs", "content": { "application/json": { "schema": { "type": "array", "items": { "type": "object" } } } } } }
            }
          },
          "/api/packages/{id}/logs/{requestId}": {
            "get": {
              "summary": "Get request log detail",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "requestId", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Request log entry with log lines", "content": { "application/json": { "schema": { "type": "object" } } } }, "404": { "description": "Not found" } }
            }
          },
          "/api/packages/{id}/workspace": {
            "get": {
              "summary": "Browse workspace",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "query", "schema": { "type": "string" } },
                { "name": "path", "in": "query", "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Workspace entries", "content": { "application/json": { "schema": { "type": "array", "items": { "type": "object" } } } } } }
            }
          },
          "/api/packages/{id}/workspace/file": {
            "get": {
              "summary": "Read workspace file",
              "parameters": [
                { "name": "id", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "query", "schema": { "type": "string" } },
                { "name": "path", "in": "query", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Workspace file bytes", "content": { "application/octet-stream": { "schema": { "type": "string", "format": "binary" } } } }, "404": { "description": "Not found" } }
            }
          },
          "/p/{packageId}": {
            "get": {
              "summary": "Invoke active hosted package root",
              "description": "Resolves the active version. Static packages serve their entry file; Groovy packages execute main.groovy with the request.",
              "parameters": [{ "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } }],
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" }, "409": { "description": "Package is unloaded" } }
            }
          },
          "/p/{packageId}/{path}": {
            "get": {
              "summary": "Invoke active hosted package subpath",
              "description": "Catch-all route for the active version; any HTTP method and body are forwarded to the package. The {path} template represents all subpaths, including trailing slash.",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" }, "409": { "description": "Package is unloaded" } }
            },
            "post": {
              "summary": "POST to active hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "content": { "*/*": { "schema": { "type": "string" } } } },
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" }, "409": { "description": "Package is unloaded" } }
            },
            "put": {
              "summary": "PUT to active hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "content": { "*/*": { "schema": { "type": "string" } } } },
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" }, "409": { "description": "Package is unloaded" } }
            },
            "patch": {
              "summary": "PATCH to active hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "content": { "*/*": { "schema": { "type": "string" } } } },
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" }, "409": { "description": "Package is unloaded" } }
            },
            "delete": {
              "summary": "DELETE active hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" }, "409": { "description": "Package is unloaded" } }
            }
          },
          "/p/{packageId}@{version}": {
            "get": {
              "summary": "Invoke pinned hosted package root",
              "description": "Resolves the specified version regardless of the active version.",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" } }
            }
          },
          "/p/{packageId}@{version}/{path}": {
            "get": {
              "summary": "Invoke pinned hosted package subpath",
              "description": "Catch-all route for a pinned version; any HTTP method and body are forwarded to the package.",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" } }
            },
            "post": {
              "summary": "POST to pinned hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "content": { "*/*": { "schema": { "type": "string" } } } },
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" } }
            },
            "put": {
              "summary": "PUT to pinned hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "content": { "*/*": { "schema": { "type": "string" } } } },
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" } }
            },
            "patch": {
              "summary": "PATCH to pinned hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "requestBody": { "content": { "*/*": { "schema": { "type": "string" } } } },
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" } }
            },
            "delete": {
              "summary": "DELETE pinned hosted package subpath",
              "parameters": [
                { "name": "packageId", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "version", "in": "path", "required": true, "schema": { "type": "string" } },
                { "name": "path", "in": "path", "required": true, "schema": { "type": "string" } }
              ],
              "responses": { "200": { "description": "Hosted package response" }, "404": { "description": "Package or route not found" } }
            }
          }
        }
      }
      """;

  private void ensureBuiltInOpenApi(String id, String spec) {
    Optional<String> existing = readOpenApi(id);
    if (existing.isEmpty() || !existing.get().equals(spec)) {
      writeOpenApi(id, spec);
    }
  }

  @Override
  public synchronized List<ApiItem> list() {
    List<ApiItem> items = new ArrayList<>();
    for (ResourceDocument doc : storage.findAll(ITEMS_APP, null)) {
      if ("api-item".equals(doc.getType())) items.add(toItem(doc));
    }
    items.sort(Comparator.comparingInt(ApiItem::order).thenComparing(ApiItem::id));
    return items;
  }

  @Override
  public synchronized Optional<ApiItem> find(String id) {
    ResourceDocument doc = storage.findById(ITEMS_APP, id).orElse(null);
    if (doc == null || !"api-item".equals(doc.getType())) return Optional.empty();
    return Optional.of(toItem(doc));
  }

  @Override
  public synchronized ApiItem insert(ApiItem item) {
    if (storage.findById(ITEMS_APP, item.id()).isPresent()) {
      throw new ApiIndexException(409, "API item already exists: " + item.id());
    }
    storage.create(ITEMS_APP, toDocument(item));
    return item.withoutLinks();
  }

  @Override
  public synchronized ApiItem save(ApiItem item) {
    if (storage.findById(ITEMS_APP, item.id()).isEmpty()) {
      throw new ApiIndexException(404, "API item not found: " + item.id());
    }
    storage.update(ITEMS_APP, item.id(), toDocument(item));
    return item.withoutLinks();
  }

  @Override
  public synchronized boolean delete(String id) {
    if ("api-index".equals(id)) {
      throw new ApiIndexException(409, "Built-in self item api-index cannot be deleted");
    }
    if (storage.findById(ITEMS_APP, id).isEmpty()) return false;
    storage.delete(ITEMS_APP, id);
    String openApiDocId = openApiDocId(id);
    if (storage.findById(OPENAPI_APP, openApiDocId).isPresent()) {
      storage.delete(OPENAPI_APP, openApiDocId);
    }
    return true;
  }

  @Override
  public synchronized Optional<String> readOpenApi(String id) {
    String docId = openApiDocId(id);
    if (storage.findById(OPENAPI_APP, docId).isEmpty()) return Optional.empty();
    Optional<byte[]> content = storage.readFileContent(OPENAPI_APP, docId);
    return content.map(bytes -> new String(bytes, StandardCharsets.UTF_8));
  }

  @Override
  public synchronized void writeOpenApi(String id, String json) {
    byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
    String docId = openApiDocId(id);
    String filename = id + ".json";
    if (storage.findById(OPENAPI_APP, docId).isPresent()) {
      storage.replaceFile(OPENAPI_APP, docId, filename, "application/json; charset=UTF-8", bytes);
    } else {
      storage.uploadFile(OPENAPI_APP, docId, filename, id, null, null, filename,
          "application/json; charset=UTF-8", bytes);
    }
  }

  @Override
  public synchronized boolean hasOpenApi(String id) {
    return storage.findById(OPENAPI_APP, openApiDocId(id)).isPresent();
  }

  private static String openApiDocId(String id) {
    return "openapi-" + id;
  }

  private ResourceDocument toDocument(ApiItem item) {
    ResourceDocument doc = new ResourceDocument(item.id(), null);
    doc.setType("api-item");
    doc.setValue("title", item.title());
    if (item.description() != null) doc.setValue("description", item.description());
    doc.setValue("baseUrl", item.baseUrl());
    if (item.docsUrl() != null) doc.setValue("docsUrl", item.docsUrl());
    if (item.uiUrl() != null) doc.setValue("uiUrl", item.uiUrl());
    doc.setValue("tags", item.tags() == null ? List.of() : item.tags());
    doc.setValue("version", item.version());
    doc.setValue("source", item.source() == null ? "MANUAL" : item.source().name());
    doc.setValue("enabled", item.enabled());
    doc.setValue("order", item.order());
    if (item.openApi() != null) {
      try {
        doc.setValue("openApi", objectMapper.writeValueAsString(item.openApi()));
      } catch (Exception exception) {
        throw new IllegalStateException("Unable to serialize OpenAPI snapshot metadata", exception);
      }
    }
    return doc;
  }

  private ApiItem toItem(ResourceDocument doc) {
    List<String> tags = new ArrayList<>();
    Object rawTags = doc.values().get("tags");
    if (rawTags instanceof List<?> list) for (Object tag : list) tags.add(String.valueOf(tag));
    ApiItemSource source = ApiItemSource.MANUAL;
    Object rawSource = doc.values().get("source");
    if (rawSource != null) {
      try {
        source = ApiItemSource.valueOf(String.valueOf(rawSource));
      } catch (IllegalArgumentException ignored) {
        source = ApiItemSource.MANUAL;
      }
    }
    OpenApiSnapshot snapshot = null;
    Object rawOpenApi = doc.values().get("openApi");
    if (rawOpenApi != null) {
      try {
        snapshot = objectMapper.readValue(String.valueOf(rawOpenApi), OpenApiSnapshot.class);
      } catch (Exception ignored) {
        snapshot = null;
      }
    }
    Object order = doc.values().get("order");
    Object enabled = doc.values().get("enabled");
    return new ApiItem(
        doc.getId(),
        string(doc, "title"),
        string(doc, "description"),
        string(doc, "baseUrl"),
        string(doc, "docsUrl"),
        string(doc, "uiUrl"),
        tags,
        string(doc, "version"),
        source,
        enabled instanceof Boolean flag ? flag : true,
        order instanceof Number number ? number.intValue() : 0,
        snapshot,
        null);
  }

  private static String string(ResourceDocument doc, String key) {
    Object value = doc.values().get(key);
    return value == null ? "" : String.valueOf(value);
  }
}
