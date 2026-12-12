package com.example.resource.api;

import com.example.resource.contract.model.FieldFilter;
import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.contract.model.ResourceOptions;
import com.example.resource.contract.model.ResourcePage;
import com.example.resource.contract.model.ResourceQuery;
import com.example.resource.contract.model.SortOrder;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

public class ResourceStore {

  private static final Pattern APP_NAME = Pattern.compile("[A-Za-z0-9_-]{1,64}");

  private final ObjectMapper mapper;
  private final Path baseDir;

  public ResourceStore(ObjectMapper mapper, Path baseDir) throws IOException {
    this.mapper = mapper;
    this.baseDir = baseDir;
    Files.createDirectories(baseDir);
  }

  public synchronized List<String> apps() throws IOException {
    if (!Files.isDirectory(baseDir)) {
      return List.of();
    }
    try (var stream = Files.list(baseDir)) {
      return stream
          .map(path -> path.getFileName().toString())
          .filter(name -> name.endsWith(".json"))
          .map(name -> name.substring(0, name.length() - ".json".length()))
          .filter(name -> APP_NAME.matcher(name).matches())
          .sorted()
          .toList();
    }
  }

  public synchronized List<ResourceDocument> findAll(String app) throws IOException {
    return findAll(app, new ResourceQuery());
  }

  public synchronized List<ResourceDocument> findAll(String app, ResourceQuery query)
      throws IOException {
    return queryDocuments(app, query);
  }

  public synchronized Optional<ResourceDocument> findById(String app, String id) throws IOException {
    return read(app).stream()
        .filter(document -> id.equals(document.getId()))
        .findFirst();
  }

  public synchronized ResourcePage findPage(String app, int page, int size) throws IOException {
    return findPage(app, new ResourceQuery(), page, size);
  }

  public synchronized ResourcePage findPage(
      String app, ResourceQuery query, int page, int size) throws IOException {
    List<ResourceDocument> documents = queryDocuments(app, query);
    int safeSize = Math.max(1, size);
    int safePage = Math.max(0, page);
    long offset = (long) safePage * safeSize;
    int from = (int) Math.min(offset, documents.size());
    int to = Math.min(from + safeSize, documents.size());
    return new ResourcePage(
        new ArrayList<>(documents.subList(from, to)),
        safePage,
        safeSize,
        documents.size());
  }

  public synchronized ResourceOptions options(String app, String field) throws IOException {
    return options(app, field, new ResourceQuery());
  }

  public synchronized ResourceOptions options(String app, String field, ResourceQuery query)
      throws IOException {
    if (field == null || field.isBlank()) {
      throw new IllegalArgumentException("field is required");
    }
    Set<Object> values = new LinkedHashSet<>();
    for (ResourceDocument document : read(app)) {
      if (!matches(document, query)) {
        continue;
      }
      Object value = fieldValue(document, field);
      if (value != null) {
        values.add(value);
      }
    }
    return new ResourceOptions(field, new ArrayList<>(values));
  }

  private List<ResourceDocument> queryDocuments(String app, ResourceQuery query) throws IOException {
    List<ResourceDocument> documents = new ArrayList<>(read(app).stream()
        .filter(document -> matches(document, query))
        .toList());
    sort(documents, query);
    return documents;
  }

  private boolean matches(ResourceDocument document, ResourceQuery query) {
    if (query == null) {
      return true;
    }
    if (hasText(query.getId()) && !query.getId().equals(document.getId())) {
      return false;
    }
    if (hasText(query.getApp()) && !query.getApp().equals(document.getApp())) {
      return false;
    }
    if (hasText(query.getType()) && !query.getType().equals(document.getType())) {
      return false;
    }
    if (hasText(query.getCreatedAt()) && !query.getCreatedAt().equals(document.getCreatedAt())) {
      return false;
    }
    if (hasText(query.getUpdatedAt()) && !query.getUpdatedAt().equals(document.getUpdatedAt())) {
      return false;
    }
    for (FieldFilter field : query.getFields()) {
      Object value = document.values().get(field.getField());
      if (value == null || !String.valueOf(value).equals(field.getValue())) {
        return false;
      }
    }
    return true;
  }

  private void sort(List<ResourceDocument> documents, ResourceQuery query) {
    if (query == null || query.getSort().isEmpty()) {
      return;
    }
    documents.sort((left, right) -> compare(left, right, query.getSort()));
  }

  private int compare(ResourceDocument left, ResourceDocument right, List<SortOrder> orders) {
    for (SortOrder order : orders) {
      if (order == null || order.getField() == null || order.getField().isBlank()) {
        continue;
      }
      int result = compareValues(
          fieldValue(left, order.getField()),
          fieldValue(right, order.getField()));
      if (result != 0) {
        return order.isDescending() ? -result : result;
      }
    }
    return 0;
  }

  @SuppressWarnings({ "rawtypes", "unchecked" })
  private int compareValues(Object left, Object right) {
    if (left == null && right == null) {
      return 0;
    }
    if (left == null) {
      return -1;
    }
    if (right == null) {
      return 1;
    }
    if (left instanceof Comparable && left.getClass().isInstance(right)) {
      return ((Comparable) left).compareTo(right);
    }
    return String.valueOf(left).compareTo(String.valueOf(right));
  }

  private Object fieldValue(ResourceDocument document, String field) {
    return switch (field) {
      case "id" -> document.getId();
      case "app" -> document.getApp();
      case "type" -> document.getType();
      case "createdAt" -> document.getCreatedAt();
      case "updatedAt" -> document.getUpdatedAt();
      default -> document.values().get(field);
    };
  }

  private boolean hasText(String value) {
    return value != null && !value.isBlank();
  }

  public synchronized ResourceDocument create(String app, ResourceDocument document)
      throws IOException {
    List<ResourceDocument> documents = read(app);
    ResourceDocument created = new ResourceDocument(document.getId(), document.values());
    if (created.getId() == null || created.getId().isBlank()) {
      created.setId(UUID.randomUUID().toString());
    }
    created.setApp(app);
    created.setType(document.getType());
    String now = Instant.now().toString();
    created.setCreatedAt(now);
    created.setUpdatedAt(now);
    documents.add(created);
    write(app, documents);
    return created;
  }

  public synchronized Optional<ResourceDocument> update(
      String app, String id, ResourceDocument document) throws IOException {
    List<ResourceDocument> documents = read(app);
    for (int index = 0; index < documents.size(); index++) {
      if (id.equals(documents.get(index).getId())) {
        ResourceDocument existing = documents.get(index);
        String now = Instant.now().toString();
        String createdAt = existing.getCreatedAt();
        String type = document.getType() == null || document.getType().isBlank()
            ? existing.getType()
            : document.getType();
        ResourceDocument updated = new ResourceDocument(id, document.values());
        updated.setApp(app);
        updated.setType(type);
        updated.setCreatedAt(createdAt == null ? now : createdAt);
        updated.setUpdatedAt(now);
        documents.set(index, updated);
        write(app, documents);
        return Optional.of(updated);
      }
    }
    return Optional.empty();
  }

  public synchronized boolean delete(String app, String id) throws IOException {
    List<ResourceDocument> documents = read(app);
    boolean removed = documents.removeIf(document -> id.equals(document.getId()));
    if (removed) {
      write(app, documents);
    }
    return removed;
  }

  private List<ResourceDocument> read(String app) throws IOException {
    Path file = file(app);
    if (!Files.exists(file)) {
      return new ArrayList<>();
    }
    return mapper.readValue(file.toFile(), new TypeReference<List<ResourceDocument>>() {
    });
  }

  private void write(String app, List<ResourceDocument> documents) throws IOException {
    Path file = file(app);
    Path temporary = Files.createTempFile(baseDir, app + "-", ".json");
    mapper.writerWithDefaultPrettyPrinter().writeValue(temporary.toFile(), documents);
    try {
      Files.move(temporary, file,
          StandardCopyOption.REPLACE_EXISTING,
          StandardCopyOption.ATOMIC_MOVE);
    } catch (AtomicMoveNotSupportedException exception) {
      Files.move(temporary, file, StandardCopyOption.REPLACE_EXISTING);
    }
  }

  private Path file(String app) {
    validate(app);
    return baseDir.resolve(app + ".json");
  }

  private void validate(String app) {
    if (app == null || !APP_NAME.matcher(app).matches()) {
      throw new IllegalArgumentException("Invalid app name: " + app);
    }
  }
}
