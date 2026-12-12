package com.example.resource.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import tools.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Path;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ResourceStoreTest {

  @TempDir
  Path directory;

  private ResourceStore store;

  @BeforeEach
  void setUp() throws IOException {
    store = new ResourceStore(new ObjectMapper(), directory);
  }

  @Test
  void crud() throws IOException {
    Map<String, Object> created = store.create("todos", Map.of("title", "one"));
    String id = String.valueOf(created.get("id"));
    assertFalse(id.isBlank());
    assertEquals(1, store.findAll("todos").size());
    assertEquals("one", store.findById("todos", id).orElseThrow().get("title"));

    Map<String, Object> updated = store.update("todos", id, Map.of("title", "two")).orElseThrow();
    assertEquals("two", updated.get("title"));
    assertEquals("two", store.findById("todos", id).orElseThrow().get("title"));

    assertTrue(store.delete("todos", id));
    assertEquals(0, store.findAll("todos").size());
    assertTrue(store.findById("todos", id).isEmpty());
  }

  @Test
  void rejectsInvalidCollection() {
    assertThrows(IllegalArgumentException.class, () -> store.findAll("../escape"));
  }
}
