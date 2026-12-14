package com.example.apiindex.store;

import com.example.apiindex.common.ApiIndexException;
import com.example.apiindex.contract.ApiItemStore;
import com.example.apiindex.contract.model.ApiItem;
import com.example.apiindex.contract.model.ApiItemSource;
import com.example.apiindex.contract.model.OpenApiSnapshot;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import tools.jackson.databind.ObjectMapper;

public class FileApiItemStore implements ApiItemStore {

  private final Path dataDir;
  private final Path indexFile;
  private final Path openapiDir;
  private final ObjectMapper objectMapper;

  public FileApiItemStore(Path dataDir, ObjectMapper objectMapper) {
    this.dataDir = dataDir;
    this.indexFile = dataDir.resolve("index.json");
    this.openapiDir = dataDir.resolve("openapi");
    this.objectMapper = objectMapper;
    try {
      Files.createDirectories(openapiDir);
      if (!Files.exists(indexFile)) seedDefaults();
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to initialize API Index store", exception);
    }
  }

  private void seedDefaults() throws IOException {
    List<ApiItem> defaults = new ArrayList<>();
    defaults.add(new ApiItem("api-index", "API Index",
        "HATEOAS entry point for all APIs, including itself.",
        "/api-index/api", "/api-index/", "/api-index/",
        List.of("core", "index"), "0.2.0", ApiItemSource.BUILT_IN, true, 0, null, null));
    String resourceSpec = "{\"openapi\":\"3.0.3\",\"info\":{\"title\":\"Data Resource API\",\"version\":\"0.8.0\","
        + "\"description\":\"Resource storage and query API\"},\"servers\":[{\"url\":\"/data-resource/api\"}],"
        + "\"paths\":{\"/\":{\"get\":{\"summary\":\"List resources\"},"
        + "\"post\":{\"summary\":\"Create resource\"}},"
        + "\"/apps\":{\"get\":{\"summary\":\"List apps\"},\"post\":{\"summary\":\"Create app\"}}}}";
    writeRawOpenApi("data-resource", resourceSpec);
    defaults.add(new ApiItem("data-resource", "Data Resource API",
        "Resource storage and query API.",
        "/data-resource/api", "/data-resource/", "/data-resource/",
        List.of("data", "resources"), "0.8.0", ApiItemSource.BUILT_IN, true, 1,
        new OpenApiSnapshot("Data Resource API", "0.8.0",
            "Resource storage and query API", "/data-resource/api", 2, Instant.now().toString()),
        null));
    String packageSpec = "{\"openapi\":\"3.0.3\",\"info\":{\"title\":\"Package Host API\",\"version\":\"0.9.0\","
        + "\"description\":\"Static and Groovy package hosting API\"},\"servers\":[{\"url\":\"/api\"}],"
        + "\"paths\":{\"/packages\":{\"get\":{\"summary\":\"List packages\"},\"post\":{\"summary\":\"Submit package ZIP\"}},"
        + "\"/packages/{id}\":{\"get\":{\"summary\":\"Get package detail\"}},"
        + "\"/packages/{id}/logs\":{\"get\":{\"summary\":\"List request logs\"}}}}";
    writeRawOpenApi("package-host", packageSpec);
    defaults.add(new ApiItem("package-host", "Package Host API",
        "Static and Groovy package hosting and lifecycle API.",
        "/api/packages", "/api-index/api/items/package-host/openapi", "/platform/",
        List.of("packages", "hosting"), "0.9.0", ApiItemSource.BUILT_IN, true, 2,
        new OpenApiSnapshot("Package Host API", "0.9.0",
            "Static and Groovy package hosting API", "/api", 3, Instant.now().toString()),
        null));
    writeAll(defaults);
  }

  @Override public synchronized List<ApiItem> list() {
    return readAll().stream()
        .sorted(Comparator.comparingInt(ApiItem::order).thenComparing(ApiItem::id))
        .toList();
  }

  @Override public synchronized Optional<ApiItem> find(String id) {
    return readAll().stream().filter(item -> item.id().equals(id)).findFirst();
  }

  @Override public synchronized ApiItem insert(ApiItem item) {
    List<ApiItem> items = new ArrayList<>(readAll());
    if (items.stream().anyMatch(existing -> existing.id().equals(item.id()))) {
      throw new ApiIndexException(409, "API item already exists: " + item.id());
    }
    items.add(item.withoutLinks());
    writeAll(items);
    return item.withoutLinks();
  }

  @Override public synchronized ApiItem save(ApiItem item) {
    List<ApiItem> items = new ArrayList<>(readAll());
    for (int i = 0; i < items.size(); i++) {
      if (items.get(i).id().equals(item.id())) {
        items.set(i, item.withoutLinks());
        writeAll(items);
        return item.withoutLinks();
      }
    }
    throw new ApiIndexException(404, "API item not found: " + item.id());
  }

  @Override public synchronized boolean delete(String id) {
    if ("api-index".equals(id)) {
      throw new ApiIndexException(409, "Built-in self item api-index cannot be deleted");
    }
    List<ApiItem> items = new ArrayList<>(readAll());
    boolean removed = items.removeIf(item -> item.id().equals(id));
    if (removed) {
      writeAll(items);
      try { Files.deleteIfExists(openapiDir.resolve(id + ".json")); } catch (IOException ignored) {}
    }
    return removed;
  }

  @Override public synchronized Optional<String> readOpenApi(String id) {
    Path file = openapiDir.resolve(id + ".json");
    if (!Files.isRegularFile(file)) return Optional.empty();
    try {
      return Optional.of(Files.readString(file, StandardCharsets.UTF_8));
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to read OpenAPI snapshot", exception);
    }
  }

  @Override public synchronized void writeOpenApi(String id, String json) {
    try {
      writeRawOpenApi(id, json);
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to write OpenAPI snapshot", exception);
    }
  }

  @Override public synchronized boolean hasOpenApi(String id) {
    return Files.isRegularFile(openapiDir.resolve(id + ".json"));
  }

  private void writeRawOpenApi(String id, String json) throws IOException {
    Files.createDirectories(openapiDir);
    Path target = openapiDir.resolve(id + ".json");
    Path temp = openapiDir.resolve(id + "." + UUID.randomUUID() + ".tmp");
    Files.writeString(temp, json, StandardCharsets.UTF_8,
        StandardOpenOption.CREATE, StandardOpenOption.TRUNCATE_EXISTING);
    try {
      Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
    } catch (IOException atomicFailure) {
      Files.move(temp, target, StandardCopyOption.REPLACE_EXISTING);
    }
  }

  private List<ApiItem> readAll() {
    if (!Files.isRegularFile(indexFile)) return new ArrayList<>();
    try {
      ApiItem[] items = objectMapper.readValue(Files.readAllBytes(indexFile), ApiItem[].class);
      List<ApiItem> list = new ArrayList<>();
      if (items != null) for (ApiItem item : items) list.add(item);
      return list;
    } catch (Exception exception) {
      throw new IllegalStateException("Unable to read API Index store", exception);
    }
  }

  private void writeAll(List<ApiItem> items) {
    try {
      Files.createDirectories(dataDir);
      byte[] bytes = objectMapper.writeValueAsBytes(items);
      Path temp = dataDir.resolve("index." + UUID.randomUUID() + ".tmp");
      Files.write(temp, bytes);
      try {
        Files.move(temp, indexFile, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
      } catch (IOException atomicFailure) {
        Files.move(temp, indexFile, StandardCopyOption.REPLACE_EXISTING);
      }
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to write API Index store", exception);
    }
  }
}
