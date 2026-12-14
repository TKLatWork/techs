package com.example.resource.api;

import com.example.resource.api.storage.Storage;
import com.example.resource.contract.ResourceApi;
import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.contract.model.ResourceQuery;
import com.example.resource.contract.model.ResourceOptions;
import com.example.resource.contract.model.ResourcePage;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/data-resource/api")
public class ResourceController implements ResourceApi {

  private final Storage storage;

  public ResourceController(Storage storage) {
    this.storage = storage;
  }

  @GetMapping
  public List<String> apps() throws IOException {
    return storage.apps();
  }

  @GetMapping("/{app}")
  public List<ResourceDocument> findAll(
      @PathVariable String app,
      @ModelAttribute ResourceQuery query) throws IOException {
    return storage.findAll(app, query);
  }

  @GetMapping("/{app}/page")
  public ResourcePage findPage(
      @PathVariable String app,
      @ModelAttribute ResourceQuery query,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "20") int size) throws IOException {
    return storage.findPage(app, query, page, size);
  }

  @GetMapping("/{app}/options")
  public ResourceOptions options(
      @PathVariable String app,
      @RequestParam String field,
      @ModelAttribute ResourceQuery query) throws IOException {
    return storage.options(app, field, query);
  }

  @PostMapping("/{app}")
  public ResponseEntity<ResourceDocument> create(
      @PathVariable String app,
      @RequestBody ResourceDocument document) throws IOException {
    return ResponseEntity.status(HttpStatus.CREATED).body(storage.create(app, document));
  }

  @GetMapping("/{app}/{id}")
  public ResponseEntity<ResourceDocument> findById(
      @PathVariable String app,
      @PathVariable String id) throws IOException {
    return storage.findById(app, id)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.notFound().build());
  }

  @PutMapping("/{app}/{id}")
  public ResponseEntity<ResourceDocument> update(
      @PathVariable String app,
      @PathVariable String id,
      @RequestBody ResourceDocument document) throws IOException {
    return storage.update(app, id, document)
        .map(ResponseEntity::ok)
        .orElseGet(() -> ResponseEntity.notFound().build());
  }

  @DeleteMapping("/{app}/{id}")
  public ResponseEntity<Void> delete(
      @PathVariable String app,
      @PathVariable String id) throws IOException {
    return storage.delete(app, id)
        ? ResponseEntity.noContent().build()
        : ResponseEntity.notFound().build();
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity<Map<String, String>> invalidApp(IllegalArgumentException exception) {
    return ResponseEntity.badRequest().body(Map.of("error", exception.getMessage()));
  }
}
