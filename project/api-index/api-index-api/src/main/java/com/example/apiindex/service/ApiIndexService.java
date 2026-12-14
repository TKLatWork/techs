package com.example.apiindex.service;

import com.example.apiindex.common.ApiIndexException;
import com.example.apiindex.contract.ApiItemStore;
import com.example.apiindex.contract.model.ApiItem;
import com.example.apiindex.contract.model.ApiItemDraft;
import com.example.apiindex.contract.model.ApiItemSource;
import com.example.apiindex.contract.model.HateoasLink;
import com.example.apiindex.contract.model.OpenApiUrlRequest;
import com.example.apiindex.openapi.OpenApiImporter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.web.multipart.MultipartFile;
import tools.jackson.databind.ObjectMapper;

public class ApiIndexService {

  private final ApiItemStore store;
  private final OpenApiImporter importer;
  private final ObjectMapper objectMapper;

  public ApiIndexService(ApiItemStore store, OpenApiImporter importer, ObjectMapper objectMapper) {
    this.store = store;
    this.importer = importer;
    this.objectMapper = objectMapper;
  }

  public Map<String, Object> root() {
    Map<String, Object> links = new LinkedHashMap<>();
    links.put("self", HateoasLink.of("/api-index/api"));
    links.put("items", HateoasLink.of("/api-index/api/items"));
    links.put("openapi", HateoasLink.of("/api-index/api/openapi"));
    links.put("ui", HateoasLink.of("/api-index/"));
    List<Map<String, Object>> embedded = new ArrayList<>();
    for (ApiItem item : store.list()) {
      if (item.enabled()) embedded.add(itemMap(item));
    }
    Map<String, Object> response = new LinkedHashMap<>();
    response.put("_links", links);
    response.put("_embedded", Map.of("items", embedded));
    return response;
  }

  public Map<String, Object> itemsCollection() {
    List<Map<String, Object>> items = new ArrayList<>();
    for (ApiItem item : store.list()) items.add(itemMap(item));
    Map<String, Object> response = new LinkedHashMap<>();
    response.put("_links", Map.of(
        "self", HateoasLink.of("/api-index/api/items"),
        "root", HateoasLink.of("/api-index/api")));
    response.put("_embedded", Map.of("items", items));
    return response;
  }

  public Map<String, Object> item(String id) {
    return itemMap(require(id));
  }

  public Map<String, Object> create(ApiItemDraft draft) {
    if (draft == null || blank(draft.id()) || blank(draft.title()) || blank(draft.baseUrl())) {
      throw new ApiIndexException(400, "id, title, and baseUrl are required");
    }
    String id = draft.id().trim();
    if (!id.matches("[A-Za-z0-9][A-Za-z0-9._-]*")) {
      throw new ApiIndexException(400, "invalid item id");
    }
    int order = draft.order() != null
        ? draft.order()
        : store.list().stream().mapToInt(ApiItem::order).max().orElse(-1) + 1;
    ApiItem item = new ApiItem(
        id,
        draft.title().trim(),
        draft.description() == null ? "" : draft.description(),
        draft.baseUrl().trim(),
        draft.docsUrl() == null ? "" : draft.docsUrl(),
        draft.uiUrl() == null ? "" : draft.uiUrl(),
        draft.tags() == null ? List.of() : draft.tags(),
        draft.version() == null || draft.version().isBlank() ? "1.0.0" : draft.version(),
        ApiItemSource.MANUAL,
        draft.enabled() == null || draft.enabled(),
        order,
        null,
        null);
    return itemMap(store.insert(item));
  }

  public Map<String, Object> update(String id, ApiItemDraft draft) {
    ApiItem existing = require(id);
    if (draft == null || blank(draft.title()) || blank(draft.baseUrl())) {
      throw new ApiIndexException(400, "title and baseUrl are required");
    }
    ApiItem updated = new ApiItem(
        id,
        draft.title().trim(),
        draft.description() == null ? existing.description() : draft.description(),
        draft.baseUrl().trim(),
        draft.docsUrl() == null ? existing.docsUrl() : draft.docsUrl(),
        draft.uiUrl() == null ? existing.uiUrl() : draft.uiUrl(),
        draft.tags() == null ? existing.tags() : draft.tags(),
        draft.version() == null || draft.version().isBlank() ? existing.version() : draft.version(),
        existing.source(),
        draft.enabled() == null ? existing.enabled() : draft.enabled(),
        draft.order() == null ? existing.order() : draft.order(),
        existing.openApi(),
        null);
    return itemMap(store.save(updated));
  }

  public void delete(String id) {
    require(id);
    store.delete(id);
  }

  public Map<String, Object> importFile(MultipartFile file, ApiItemDraft overrides) {
    return itemMap(importer.importFile(file, overrides));
  }

  public Map<String, Object> importUrl(OpenApiUrlRequest request) {
    return itemMap(importer.importUrl(request));
  }

  public Object openapiForItem(String id) {
    require(id);
    if ("api-index".equals(id)) return indexOpenApi();
    String snapshot = store.readOpenApi(id)
        .orElseThrow(() -> new ApiIndexException(404, "No OpenAPI snapshot for item: " + id));
    try {
      return objectMapper.readValue(snapshot, Map.class);
    } catch (Exception exception) {
      throw new IllegalStateException("Invalid OpenAPI snapshot", exception);
    }
  }

  public Map<String, Object> indexOpenApi() {
    Map<String, Object> ok = Map.of("description", "Successful response",
        "content", Map.of("application/hal+json", Map.of("schema", Map.of("type", "object"))));
    Map<String, Object> created = Map.of("description", "Created");
    Map<String, Object> noContent = Map.of("description", "No content");
    Map<String, Object> paths = new LinkedHashMap<>();
    paths.put("/api-index/api", Map.of("get", Map.of(
        "summary", "Single-URL HATEOAS entry point",
        "responses", Map.of("200", ok))));
    paths.put("/api-index/api/items", Map.of(
        "get", Map.of("summary", "List API items", "responses", Map.of("200", ok)),
        "post", Map.of("summary", "Create manual API item", "responses",
            Map.of("201", created, "409", Map.of("description", "Duplicate id")))));
    paths.put("/api-index/api/items/{id}", Map.of(
        "get", Map.of("summary", "Get API item", "responses", Map.of("200", ok)),
        "put", Map.of("summary", "Update API item", "responses", Map.of("200", ok)),
        "delete", Map.of("summary", "Delete API item", "responses",
            Map.of("204", noContent, "409", Map.of("description", "Self item protected")))));
    paths.put("/api-index/api/items/from-openapi", Map.of(
        "post", Map.of(
            "summary", "Import API item from OpenAPI file",
            "requestBody", Map.of("required", true, "content", Map.of(
                "multipart/form-data", Map.of("schema", Map.of(
                    "type", "object",
                    "properties", Map.of(
                        "file", Map.of("type", "string", "format", "binary"),
                        "id", Map.of("type", "string"),
                        "title", Map.of("type", "string"),
                        "description", Map.of("type", "string"),
                        "baseUrl", Map.of("type", "string"),
                        "tags", Map.of("type", "string")))))),
            "responses", Map.of("201", created,
                "400", Map.of("description", "Invalid OpenAPI document")))));
    paths.put("/api-index/api/items/from-openapi-url", Map.of(
        "post", Map.of(
            "summary", "Import API item from OpenAPI URL",
            "requestBody", Map.of("required", true, "content", Map.of(
                "application/json", Map.of("schema", Map.of(
                    "type", "object",
                    "properties", Map.of(
                        "url", Map.of("type", "string"),
                        "id", Map.of("type", "string")),
                    "required", List.of("url"))))),
            "responses", Map.of("201", created,
                "400", Map.of("description", "Invalid OpenAPI URL or document")))));
    paths.put("/api-index/api/items/{id}/openapi", Map.of(
        "get", Map.of(
            "summary", "Get item OpenAPI snapshot",
            "parameters", List.of(Map.of(
                "name", "id", "in", "path", "required", true,
                "schema", Map.of("type", "string"))),
            "responses", Map.of(
                "200", Map.of("description", "OpenAPI JSON",
                    "content", Map.of("application/json",
                        Map.of("schema", Map.of("type", "object")))),
                "404", Map.of("description", "Not found")))));
    paths.put("/api-index/api/openapi", Map.of("get", Map.of(
        "summary", "API Index OpenAPI document",
        "responses", Map.of("200", Map.of("description", "OpenAPI JSON",
            "content", Map.of("application/json", Map.of("schema", Map.of("type", "object"))))))));
    Map<String, Object> document = new LinkedHashMap<>();
    document.put("openapi", "3.0.3");
    document.put("info", Map.of(
        "title", "API Index HATEOAS API",
        "version", "0.2.0",
        "description", "Single-URL HAL entry point: start at /api-index/api and walk links."));
    document.put("servers", List.of(Map.of("url", "/")));
    document.put("paths", paths);
    return document;
  }

  private ApiItem require(String id) {
    return store.find(id).orElseThrow(() -> new ApiIndexException(404, "API item not found: " + id));
  }

  public Map<String, Object> itemMap(ApiItem item) {
    boolean hasOpenApi = "api-index".equals(item.id()) || store.hasOpenApi(item.id());
    Map<String, Object> map = new LinkedHashMap<>();
    map.put("id", item.id());
    map.put("title", item.title());
    map.put("description", item.description());
    map.put("baseUrl", item.baseUrl());
    if (!blank(item.docsUrl())) map.put("docsUrl", item.docsUrl());
    if (!blank(item.uiUrl())) map.put("uiUrl", item.uiUrl());
    map.put("tags", item.tags() == null ? List.of() : item.tags());
    map.put("version", item.version());
    map.put("source", item.source());
    map.put("enabled", item.enabled());
    map.put("order", item.order());
    if (item.openApi() != null) map.put("openApi", item.openApi());
    map.put("_links", linksFor(item, hasOpenApi));
    return map;
  }

  public static Map<String, HateoasLink> linksFor(ApiItem item, boolean hasOpenApi) {
    Map<String, HateoasLink> links = new LinkedHashMap<>();
    links.put("self", HateoasLink.of("/api-index/api/items/" + item.id()));
    links.put("base", HateoasLink.of(item.baseUrl()));
    if ("api-index".equals(item.id())) {
      links.put("openapi", HateoasLink.of("/api-index/api/openapi"));
    } else if (hasOpenApi) {
      links.put("openapi", HateoasLink.of("/api-index/api/items/" + item.id() + "/openapi"));
    }
    if (!blank(item.docsUrl())) links.put("docs", HateoasLink.of(item.docsUrl()));
    if (!blank(item.uiUrl())) links.put("ui", HateoasLink.of(item.uiUrl()));
    return links;
  }

  private static boolean blank(String value) {
    return value == null || value.isBlank();
  }
}
