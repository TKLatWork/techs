package com.example.apiindex.api;

import com.example.apiindex.contract.model.ApiItemDraft;
import com.example.apiindex.contract.model.OpenApiUrlRequest;
import com.example.apiindex.service.ApiIndexService;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api-index/api")
public class ApiIndexController {

  private final ApiIndexService service;

  public ApiIndexController(ApiIndexService service) {
    this.service = service;
  }

  @GetMapping(produces = "application/hal+json")
  public Map<String, Object> root() {
    return service.root();
  }

  @GetMapping("/items")
  public Map<String, Object> items() {
    return service.itemsCollection();
  }

  @GetMapping("/items/{id}")
  public Map<String, Object> item(@PathVariable String id) {
    return service.item(id);
  }

  @PostMapping("/items")
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, Object> create(@RequestBody ApiItemDraft draft) {
    return service.create(draft);
  }

  @PutMapping("/items/{id}")
  public Map<String, Object> update(@PathVariable String id, @RequestBody ApiItemDraft draft) {
    return service.update(id, draft);
  }

  @DeleteMapping("/items/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(@PathVariable String id) {
    service.delete(id);
  }

  @PostMapping(value = "/items/from-openapi", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, Object> importFile(
      @RequestParam("file") MultipartFile file,
      @RequestParam(required = false) String id,
      @RequestParam(required = false) String title,
      @RequestParam(required = false) String description,
      @RequestParam(required = false) String baseUrl,
      @RequestParam(required = false) String tags) {
    List<String> tagList = tags == null || tags.isBlank()
        ? List.of()
        : Arrays.stream(tags.split(",")).map(String::trim).filter(value -> !value.isBlank()).toList();
    ApiItemDraft overrides = new ApiItemDraft(
        id, title, description, baseUrl, null, null, tagList, null, true, null);
    return service.importFile(file, overrides);
  }

  @PostMapping("/items/from-openapi-url")
  @ResponseStatus(HttpStatus.CREATED)
  public Map<String, Object> importUrl(@RequestBody OpenApiUrlRequest request) {
    return service.importUrl(request);
  }

  @GetMapping("/openapi")
  public Map<String, Object> openapi() {
    return service.indexOpenApi();
  }

  @GetMapping("/items/{id}/openapi")
  public ResponseEntity<Object> itemOpenapi(@PathVariable String id) {
    return ResponseEntity.ok(service.openapiForItem(id));
  }
}
