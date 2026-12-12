package com.example.resource.api;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/resources")
public class ResourceController {

  private final ResourceStore store;

  public ResourceController(ResourceStore store) {
    this.store = store;
  }

  @GetMapping
  public List<String> collections() throws IOException {
    return store.collections();
  }

  @GetMapping("/{collection}")
  public List<Map<String, Object>> findAll(@PathVariable String collection) throws IOException {
    return store.findAll(collection);
  }

  @PostMapping("/{collection}")
  public ResponseEntity<Map<String, Object>> create(
      @PathVariable String collection,
      @RequestBody Map<String, Object> document) throws IOException {
    return ResponseEntity.status(HttpStatus.CREATED).body(store.create(collection, document));
  }

  @GetMapping("/{collection}/{id}")
  public ResponseEntity<Map<String, Object>> findById(
      @PathVariable String collection,
      @PathVariable String id) throws IOException {
    return store.findById(collection, id)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.notFound().build());
  }

  @PutMapping("/{collection}/{id}")
  public ResponseEntity<Map<String, Object>> update(
      @PathVariable String collection,
      @PathVariable String id,
      @RequestBody Map<String, Object> document) throws IOException {
    return store.update(collection, id, document)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.notFound().build());
  }

  @DeleteMapping("/{collection}/{id}")
  public ResponseEntity<Void> delete(
      @PathVariable String collection,
      @PathVariable String id) throws IOException {
    return store.delete(collection, id)
        ? ResponseEntity.noContent().build()
        : ResponseEntity.notFound().build();
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity<Map<String, String>> invalidCollection(IllegalArgumentException exception) {
    return ResponseEntity.badRequest().body(Map.of("error", exception.getMessage()));
  }
}
