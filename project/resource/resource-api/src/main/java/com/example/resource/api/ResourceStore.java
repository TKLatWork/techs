package com.example.resource.api;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

public class ResourceStore {

  private static final Pattern COLLECTION_NAME = Pattern.compile("[A-Za-z0-9_-]{1,64}");

  private final ObjectMapper mapper;
  private final Path baseDir;

  public ResourceStore(ObjectMapper mapper, Path baseDir) throws IOException {
    this.mapper = mapper;
    this.baseDir = baseDir;
    Files.createDirectories(baseDir);
  }

  public synchronized List<String> collections() throws IOException {
    if (!Files.isDirectory(baseDir)) {
      return List.of();
    }
    try (var stream = Files.list(baseDir)) {
      return stream
          .map(path -> path.getFileName().toString())
          .filter(name -> name.endsWith(".json"))
          .map(name -> name.substring(0, name.length() - ".json".length()))
          .filter(name -> COLLECTION_NAME.matcher(name).matches())
          .sorted()
          .toList();
    }
  }

  public synchronized List<Map<String, Object>> findAll(String collection) throws IOException {
    return new ArrayList<>(read(collection));
  }

  public synchronized Optional<Map<String, Object>> findById(String collection, String id)
      throws IOException {
    return read(collection).stream()
        .filter(document -> id.equals(String.valueOf(document.get("id"))))
        .findFirst();
  }

  public synchronized Map<String, Object> create(String collection, Map<String, Object> document)
      throws IOException {
    List<Map<String, Object>> documents = read(collection);
    Map<String, Object> created = new LinkedHashMap<>(document);
    Object id = created.get("id");
    if (id == null || String.valueOf(id).isBlank()) {
      id = UUID.randomUUID().toString();
    }
    created.put("id", String.valueOf(id));
    documents.add(created);
    write(collection, documents);
    return created;
  }

  public synchronized Optional<Map<String, Object>> update(
      String collection, String id, Map<String, Object> document) throws IOException {
    List<Map<String, Object>> documents = read(collection);
    for (int index = 0; index < documents.size(); index++) {
      if (id.equals(String.valueOf(documents.get(index).get("id")))) {
        Map<String, Object> updated = new LinkedHashMap<>(document);
        updated.put("id", id);
        documents.set(index, updated);
        write(collection, documents);
        return Optional.of(updated);
      }
    }
    return Optional.empty();
  }

  public synchronized boolean delete(String collection, String id) throws IOException {
    List<Map<String, Object>> documents = read(collection);
    boolean removed = documents.removeIf(
        document -> id.equals(String.valueOf(document.get("id"))));
    if (removed) {
      write(collection, documents);
    }
    return removed;
  }

  private List<Map<String, Object>> read(String collection) throws IOException {
    Path file = file(collection);
    if (!Files.exists(file)) {
      return new ArrayList<>();
    }
    return mapper.readValue(file.toFile(), new TypeReference<List<Map<String, Object>>>() {
    });
  }

  private void write(String collection, List<Map<String, Object>> documents) throws IOException {
    Path file = file(collection);
    Path temporary = Files.createTempFile(baseDir, collection + "-", ".json");
    mapper.writerWithDefaultPrettyPrinter().writeValue(temporary.toFile(), documents);
    try {
      Files.move(temporary, file,
          StandardCopyOption.REPLACE_EXISTING,
          StandardCopyOption.ATOMIC_MOVE);
    } catch (AtomicMoveNotSupportedException exception) {
      Files.move(temporary, file, StandardCopyOption.REPLACE_EXISTING);
    }
  }

  private Path file(String collection) {
    validate(collection);
    return baseDir.resolve(collection + ".json");
  }

  private void validate(String collection) {
    if (collection == null || !COLLECTION_NAME.matcher(collection).matches()) {
      throw new IllegalArgumentException("Invalid collection name: " + collection);
    }
  }
}
