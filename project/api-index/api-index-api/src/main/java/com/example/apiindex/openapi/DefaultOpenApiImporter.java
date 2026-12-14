package com.example.apiindex.openapi;

import com.example.apiindex.common.ApiIndexException;
import com.example.apiindex.contract.ApiItemStore;
import com.example.apiindex.contract.model.ApiItem;
import com.example.apiindex.contract.model.ApiItemDraft;
import com.example.apiindex.contract.model.ApiItemSource;
import com.example.apiindex.contract.model.OpenApiSnapshot;
import com.example.apiindex.contract.model.OpenApiUrlRequest;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.web.multipart.MultipartFile;
import org.yaml.snakeyaml.Yaml;
import tools.jackson.databind.ObjectMapper;

public class DefaultOpenApiImporter implements OpenApiImporter {

  private static final int MAX_BYTES = 2 * 1024 * 1024;
  private final ApiItemStore store;
  private final ObjectMapper objectMapper;

  public DefaultOpenApiImporter(ApiItemStore store, ObjectMapper objectMapper) {
    this.store = store;
    this.objectMapper = objectMapper;
  }

  @Override
  public ApiItem importFile(MultipartFile file, ApiItemDraft overrides) {
    if (file == null || file.isEmpty()) {
      throw new ApiIndexException(400, "OpenAPI file is required");
    }
    try {
      if (file.getSize() > MAX_BYTES) throw new ApiIndexException(400, "OpenAPI file too large");
      String text = new String(file.getBytes(), StandardCharsets.UTF_8);
      return importDocument(text, overrides, ApiItemSource.OPENAPI_FILE);
    } catch (ApiIndexException exception) {
      throw exception;
    } catch (Exception exception) {
      throw new ApiIndexException(400, "Invalid OpenAPI file: " + exception.getMessage());
    }
  }

  @Override
  public ApiItem importUrl(OpenApiUrlRequest request) {
    if (request == null || request.url() == null || request.url().isBlank()) {
      throw new ApiIndexException(400, "OpenAPI URL is required");
    }
    try {
      URI uri = URI.create(request.url().trim());
      if (!"http".equalsIgnoreCase(uri.getScheme()) && !"https".equalsIgnoreCase(uri.getScheme())) {
        throw new ApiIndexException(400, "Only http/https URLs are allowed");
      }
      HttpClient client = HttpClient.newBuilder()
          .followRedirects(HttpClient.Redirect.NORMAL)
          .connectTimeout(Duration.ofSeconds(5))
          .build();
      HttpRequest httpRequest = HttpRequest.newBuilder(uri)
          .timeout(Duration.ofSeconds(10))
          .GET()
          .header("Accept", "application/json, application/yaml, text/yaml, */*")
          .build();
      HttpResponse<byte[]> response = client.send(httpRequest, HttpResponse.BodyHandlers.ofByteArray());
      if (response.statusCode() < 200 || response.statusCode() >= 300) {
        throw new ApiIndexException(400, "OpenAPI URL returned HTTP " + response.statusCode());
      }
      byte[] body = response.body();
      if (body == null || body.length == 0) throw new ApiIndexException(400, "OpenAPI URL returned empty body");
      if (body.length > MAX_BYTES) throw new ApiIndexException(400, "OpenAPI document too large");
      ApiItemDraft overrides = new ApiItemDraft(
          request.id(), request.title(), request.description(), request.baseUrl(),
          null, null, request.tags(), null, true, null);
      return importDocument(new String(body, StandardCharsets.UTF_8), overrides, ApiItemSource.OPENAPI_URL);
    } catch (ApiIndexException exception) {
      throw exception;
    } catch (Exception exception) {
      throw new ApiIndexException(400, "Unable to fetch OpenAPI URL: " + exception.getMessage());
    }
  }

  private ApiItem importDocument(String text, ApiItemDraft overrides, ApiItemSource source) {
    Map<?, ?> document = parseDocument(text);
    Map<?, ?> info = asMap(document.get("info"));
    if (info == null) throw new ApiIndexException(400, "OpenAPI info is required");
    String title = stringValue(info.get("title"));
    if (title.isBlank()) throw new ApiIndexException(400, "OpenAPI info.title is required");
    String version = stringValue(info.get("version"));
    if (version.isBlank()) version = "1.0.0";
    String description = stringValue(info.get("description"));
    String serverUrl = "";
    Object serversRaw = document.get("servers");
    if (serversRaw instanceof List<?> servers && !servers.isEmpty()) {
      Map<?, ?> first = asMap(servers.get(0));
      if (first != null) serverUrl = stringValue(first.get("url"));
    }
    int pathCount = 0;
    Map<?, ?> paths = asMap(document.get("paths"));
    if (paths != null) pathCount = paths.size();
    List<String> extractedTags = new ArrayList<>();
    Object tagsRaw = info.get("tags");
    if (tagsRaw instanceof List<?> tags) {
      for (Object tag : tags) {
        Map<?, ?> tagMap = asMap(tag);
        if (tagMap != null && tagMap.get("name") != null) extractedTags.add(String.valueOf(tagMap.get("name")));
      }
    }

    String id = overrides != null && notBlank(overrides.id()) ? overrides.id().trim() : slugify(title);
    String finalTitle = overrides != null && notBlank(overrides.title()) ? overrides.title().trim() : title;
    String finalDescription = overrides != null && notBlank(overrides.description())
        ? overrides.description() : description;
    String finalBaseUrl = overrides != null && notBlank(overrides.baseUrl())
        ? overrides.baseUrl() : (serverUrl.isBlank() ? "/" + id : serverUrl);
    List<String> finalTags = overrides != null && overrides.tags() != null && !overrides.tags().isEmpty()
        ? overrides.tags() : extractedTags;
    String finalVersion = overrides != null && notBlank(overrides.version())
        ? overrides.version() : version;

    if (store.find(id).isPresent()) {
      throw new ApiIndexException(409, "API item already exists: " + id);
    }
    OpenApiSnapshot snapshot = new OpenApiSnapshot(
        title, version, description, serverUrl, pathCount, Instant.now().toString());
    int order = overrides != null && overrides.order() != null
        ? overrides.order()
        : store.list().stream().mapToInt(ApiItem::order).max().orElse(-1) + 1;
    ApiItem item = new ApiItem(
        id,
        finalTitle,
        finalDescription,
        finalBaseUrl,
        "/api-index/api/items/" + id + "/openapi",
        "",
        finalTags,
        finalVersion,
        source,
        overrides == null || overrides.enabled() == null || overrides.enabled(),
        order,
        snapshot,
        null);
    ApiItem saved = store.insert(item);
    try {
      store.writeOpenApi(id, objectMapper.writeValueAsString(document));
      return saved.withLinks(com.example.apiindex.service.ApiIndexService.linksFor(saved, true));
    } catch (Exception exception) {
      throw new IllegalStateException("Unable to store OpenAPI snapshot", exception);
    }
  }

  private Map<?, ?> parseDocument(String text) {
    String trimmed = text == null ? "" : text.trim();
    if (trimmed.isEmpty()) throw new ApiIndexException(400, "OpenAPI document is empty");
    try {
      Object parsed = objectMapper.readValue(trimmed, Map.class);
      Map<?, ?> map = asMap(parsed);
      if (map == null) throw new IllegalStateException("not an object");
      if (map.containsKey("swagger")) throw new ApiIndexException(400, "Only OpenAPI 3.x is supported");
      return map;
    } catch (ApiIndexException exception) {
      throw exception;
    } catch (Exception jsonFailure) {
      if (trimmed.startsWith("{")) throw new ApiIndexException(400, "Invalid OpenAPI JSON");
      try {
        Object parsed = new Yaml().load(trimmed);
        Map<?, ?> map = asMap(parsed);
        if (map == null) throw new IllegalStateException("not an object");
        return map;
      } catch (Exception yamlFailure) {
        throw new ApiIndexException(400, "Invalid OpenAPI document: " + yamlFailure.getMessage());
      }
    }
  }

  private static Map<?, ?> asMap(Object value) {
    return value instanceof Map<?, ?> map ? map : null;
  }

  private static String stringValue(Object value) {
    return value == null ? "" : String.valueOf(value).trim();
  }

  private static boolean notBlank(String value) {
    return value != null && !value.isBlank();
  }

  private static String slugify(String value) {
    String slug = value.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
    return slug.isBlank() ? "api-item" : slug;
  }
}
