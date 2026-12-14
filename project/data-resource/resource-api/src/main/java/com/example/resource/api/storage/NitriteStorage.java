package com.example.resource.api.storage;

import static org.dizitart.no2.filters.FluentFilter.where;

import com.example.resource.contract.model.FieldFilter;
import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.contract.model.ResourceOptions;
import com.example.resource.contract.model.ResourcePage;
import com.example.resource.contract.model.ResourceQuery;
import com.example.resource.contract.model.SortOrder;
import org.dizitart.no2.Nitrite;
import org.dizitart.no2.collection.Document;
import org.dizitart.no2.collection.FindOptions;
import org.dizitart.no2.collection.NitriteCollection;
import org.dizitart.no2.filters.Filter;
import org.dizitart.no2.index.IndexOptions;
import org.dizitart.no2.index.IndexType;
import org.dizitart.no2.mvstore.MVStoreModule;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Nitrite MVStore implementation of {@link Storage}. */
public class NitriteStorage implements Storage {

  private static final Set<String> META =
      Set.of("id", "app", "type", "createdAt", "updatedAt");

  private final Nitrite database;
  private final NitriteCollection collection;
  private final NitriteCollection fileBlobs;

  public NitriteStorage(Path baseDir) throws IOException {
    Files.createDirectories(baseDir);
    this.database = Nitrite.builder()
        .loadModule(new MVStoreModule(baseDir.resolve("resources.db").toString()))
        .openOrCreate();
    this.collection = database.getCollection("resources");
    collection.createIndex(
        IndexOptions.indexOptions(IndexType.NON_UNIQUE), "app", "id", "type");
    this.fileBlobs = database.getCollection("file_blobs");
    fileBlobs.createIndex(IndexOptions.indexOptions(IndexType.NON_UNIQUE), "app", "id");
  }

  @Override
  public synchronized List<String> apps() {
    return collection.find().toList().stream()
        .map(document -> document.get("app", String.class))
        .filter(Objects::nonNull)
        .distinct()
        .sorted()
        .toList();
  }

  @Override
  public synchronized List<ResourceDocument> findAll(String app, ResourceQuery query) {
    return collection.find(filter(app, query), options(query)).toList().stream()
        .map(NitriteStorage::toResourceDocument)
        .toList();
  }

  @Override
  public synchronized ResourcePage findPage(
      String app, ResourceQuery query, int page, int size) {
    Filter filter = filter(app, query);
    int safeSize = Math.max(1, size);
    int safePage = Math.max(0, page);
    long offset = (long) safePage * safeSize;
    long total = collection.find(filter).size();
    FindOptions findOptions = options(query).skip(offset).limit((long) safeSize);
    List<ResourceDocument> items = collection.find(filter, findOptions).toList().stream()
        .map(NitriteStorage::toResourceDocument)
        .toList();
    return new ResourcePage(items, safePage, safeSize, total);
  }

  @Override
  public synchronized ResourceOptions options(
      String app, String field, ResourceQuery query) {
    if (field == null || field.isBlank()) {
      throw new IllegalArgumentException("field is required");
    }
    Set<Object> values = new LinkedHashSet<>();
    for (Document document : collection.find(filter(app, query)).toList()) {
      Object value = fieldValue(document, field);
      if (value != null) {
        values.add(value);
      }
    }
    return new ResourceOptions(field, new ArrayList<>(values));
  }

  @Override
  public synchronized Optional<ResourceDocument> findById(String app, String id) {
    Document document = collection.find(byId(app, id)).firstOrNull();
    return Optional.ofNullable(document).map(NitriteStorage::toResourceDocument);
  }

  @Override
  public synchronized ResourceDocument create(String app, ResourceDocument document) {
    ResourceDocument created = new ResourceDocument(document.getId(), document.values());
    if (created.getId() == null || created.getId().isBlank()) {
      created.setId(UUID.randomUUID().toString());
    }
    created.setApp(app);
    created.setType(document.getType());
    String now = Instant.now().toString();
    created.setCreatedAt(now);
    created.setUpdatedAt(now);
    collection.insert(toDocument(created));
    database.commit();
    return created;
  }

  @Override
  public synchronized Optional<ResourceDocument> update(
      String app, String id, ResourceDocument document) {
    Document existing = collection.find(byId(app, id)).firstOrNull();
    if (existing == null) {
      return Optional.empty();
    }
    ResourceDocument existingModel = toResourceDocument(existing);
    String now = Instant.now().toString();
    String type = document.getType() == null || document.getType().isBlank()
        ? existingModel.getType()
        : document.getType();
    ResourceDocument updated = new ResourceDocument(id, document.values());
    updated.setApp(app);
    updated.setType(type);
    updated.setCreatedAt(existingModel.getCreatedAt() == null ? now : existingModel.getCreatedAt());
    updated.setUpdatedAt(now);
    collection.remove(byId(app, id));
    collection.insert(toDocument(updated));
    database.commit();
    return Optional.of(updated);
  }

  @Override
  public synchronized ResourceDocument uploadFile(
      String app,
      String id,
      String path,
      String ownerId,
      String packageId,
      String version,
      String filename,
      String mimeType,
      byte[] content) {
    if (content == null) throw new IllegalArgumentException("file content is required");
    String fileId = id == null || id.isBlank() ? UUID.randomUUID().toString() : id.trim();
    if (collection.find(byId(app, fileId)).firstOrNull() != null) {
      throw new ResourceConflictException("file id already exists: " + fileId);
    }
    String now = Instant.now().toString();
    String finalFilename = hasText(filename) ? filename.trim() : defaultFilename(path, fileId);
    String finalMime = hasText(mimeType) ? mimeType.trim() : "application/octet-stream";
    ResourceDocument document = new ResourceDocument(fileId, null);
    document.setApp(app);
    document.setType("file");
    document.setCreatedAt(now);
    document.setUpdatedAt(now);
    document.setValue("filename", finalFilename);
    document.setValue("mimeType", finalMime);
    document.setValue("size", content.length);
    document.setValue("checksum", sha256(content));
    if (hasText(path)) document.setValue("path", path);
    if (hasText(ownerId)) document.setValue("ownerId", ownerId);
    if (hasText(packageId)) document.setValue("packageId", packageId);
    if (hasText(version)) document.setValue("version", version);
    collection.insert(toDocument(document));
    writeBlob(app, fileId, content);
    database.commit();
    return document;
  }

  @Override
  public synchronized Optional<ResourceDocument> replaceFile(
      String app, String id, String filename, String mimeType, byte[] content) {
    if (content == null) throw new IllegalArgumentException("file content is required");
    Document existing = collection.find(byId(app, id)).firstOrNull();
    if (existing == null) return Optional.empty();
    ResourceDocument model = toResourceDocument(existing);
    if (!"file".equals(model.getType())) {
      throw new IllegalArgumentException("document is not a file: " + id);
    }
    String finalFilename = hasText(filename)
        ? filename.trim()
        : String.valueOf(model.values().getOrDefault("filename", defaultFilename(null, id)));
    String finalMime = hasText(mimeType)
        ? mimeType.trim()
        : String.valueOf(model.values().getOrDefault("mimeType", "application/octet-stream"));
    Map<String, Object> values = new LinkedHashMap<>(model.values());
    values.put("filename", finalFilename);
    values.put("mimeType", finalMime);
    values.put("size", content.length);
    values.put("checksum", sha256(content));
    String now = Instant.now().toString();
    ResourceDocument updated = new ResourceDocument(id, values);
    updated.setApp(app);
    updated.setType("file");
    updated.setCreatedAt(model.getCreatedAt() == null ? now : model.getCreatedAt());
    updated.setUpdatedAt(now);
    collection.remove(byId(app, id));
    collection.insert(toDocument(updated));
    writeBlob(app, id, content);
    database.commit();
    return Optional.of(updated);
  }

  @Override
  public synchronized Optional<byte[]> readFileContent(String app, String id) {
    Document blob = fileBlobs.find(byId(app, id)).firstOrNull();
    if (blob == null) return Optional.empty();
    Object content = blob.get("content");
    if (content instanceof byte[] bytes) return Optional.of(bytes);
    return Optional.empty();
  }

  @Override
  public synchronized boolean delete(String app, String id) {
    boolean removed = collection.remove(byId(app, id)).getAffectedCount() > 0;
    fileBlobs.remove(byId(app, id));
    database.commit();
    return removed;
  }

  @Override
  public synchronized void clear() {
    collection.clear();
    fileBlobs.clear();
    database.commit();
  }

  @Override
  public synchronized void close() {
    database.close();
  }

  private Filter filter(String app, ResourceQuery query) {
    List<Filter> filters = new ArrayList<>();
    filters.add(where("app").eq(app));
    if (query != null) {
      if (hasText(query.getId())) {
        filters.add(where("id").eq(query.getId()));
      }
      if (hasText(query.getApp())) {
        filters.add(where("app").eq(query.getApp()));
      }
      if (hasText(query.getType())) {
        filters.add(where("type").eq(query.getType()));
      }
      if (hasText(query.getCreatedAt())) {
        filters.add(where("createdAt").eq(query.getCreatedAt()));
      }
      if (hasText(query.getUpdatedAt())) {
        filters.add(where("updatedAt").eq(query.getUpdatedAt()));
      }
      for (FieldFilter field : query.getFields()) {
        filters.add(where(field.getField()).eq(field.getValue()));
      }
    }
    if (filters.size() == 1) return filters.get(0);
    return Filter.and(filters.toArray(Filter[]::new));
  }

  private Filter byId(String app, String id) {
    return Filter.and(where("app").eq(app), where("id").eq(id));
  }

  private FindOptions options(ResourceQuery query) {
    FindOptions options = new FindOptions();
    if (query == null || query.getSort().isEmpty()) {
      return options;
    }
    boolean first = true;
    for (SortOrder sort : query.getSort()) {
      if (sort == null || sort.getField() == null || sort.getField().isBlank()) {
        continue;
      }
      org.dizitart.no2.common.SortOrder order = sort.isDescending()
          ? org.dizitart.no2.common.SortOrder.Descending
          : org.dizitart.no2.common.SortOrder.Ascending;
      if (first) {
        options = FindOptions.orderBy(sort.getField(), order);
        first = false;
      } else {
        options.thenOrderBy(sort.getField(), order);
      }
    }
    return options;
  }

  private static Document toDocument(ResourceDocument document) {
    Document result = Document.createDocument();
    result.put("id", document.getId());
    result.put("app", document.getApp());
    if (document.getType() != null) {
      result.put("type", document.getType());
    }
    if (document.getCreatedAt() != null) {
      result.put("createdAt", document.getCreatedAt());
    }
    if (document.getUpdatedAt() != null) {
      result.put("updatedAt", document.getUpdatedAt());
    }
    document.values().forEach(result::put);
    return result;
  }

  private static ResourceDocument toResourceDocument(Document document) {
    ResourceDocument result = new ResourceDocument(document.get("id", String.class), null);
    result.setApp(document.get("app", String.class));
    result.setType(document.get("type", String.class));
    result.setCreatedAt(document.get("createdAt", String.class));
    result.setUpdatedAt(document.get("updatedAt", String.class));
    for (String field : document.getFields()) {
      if (!field.startsWith("_") && !META.contains(field)) {
        result.values().put(field, document.get(field));
      }
    }
    return result;
  }

  private static Object fieldValue(Document document, String field) {
    return switch (field) {
      case "id" -> document.get("id");
      case "app" -> document.get("app");
      case "type" -> document.get("type");
      case "createdAt" -> document.get("createdAt");
      case "updatedAt" -> document.get("updatedAt");
      default -> document.get(field);
    };
  }

  private void writeBlob(String app, String id, byte[] content) {
    fileBlobs.remove(byId(app, id));
    Document blob = Document.createDocument();
    blob.put("app", app);
    blob.put("id", id);
    blob.put("content", content);
    fileBlobs.insert(blob);
  }

  private static String defaultFilename(String path, String id) {
    String source = hasText(path) ? path : id;
    if (source == null) return "file";
    int slash = Math.max(source.lastIndexOf('/'), source.lastIndexOf('\\'));
    String name = slash >= 0 ? source.substring(slash + 1) : source;
    return name.isBlank() ? "file" : name;
  }

  private static String sha256(byte[] content) {
    try {
      MessageDigest digest = MessageDigest.getInstance("SHA-256");
      return "sha256:" + HexFormat.of().formatHex(digest.digest(content));
    } catch (Exception exception) {
      throw new IllegalStateException("SHA-256 unavailable", exception);
    }
  }

  private static boolean hasText(String value) {
    return value != null && !value.isBlank();
  }
}
