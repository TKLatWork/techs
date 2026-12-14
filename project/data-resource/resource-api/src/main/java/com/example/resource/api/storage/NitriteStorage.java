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
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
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

  public NitriteStorage(Path baseDir) throws IOException {
    Files.createDirectories(baseDir);
    this.database = Nitrite.builder()
        .loadModule(new MVStoreModule(baseDir.resolve("resources.db").toString()))
        .openOrCreate();
    this.collection = database.getCollection("resources");
    collection.createIndex(
        IndexOptions.indexOptions(IndexType.NON_UNIQUE), "app", "id", "type");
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
    return Optional.of(updated);
  }

  @Override
  public synchronized boolean delete(String app, String id) {
    return collection.remove(byId(app, id)).getAffectedCount() > 0;
  }

  @Override
  public synchronized void clear() {
    collection.clear();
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

  private static boolean hasText(String value) {
    return value != null && !value.isBlank();
  }
}
