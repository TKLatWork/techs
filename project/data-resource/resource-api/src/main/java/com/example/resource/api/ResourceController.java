package com.example.resource.api;

import com.example.resource.api.storage.ResourceConflictException;
import com.example.resource.api.storage.ResourceNotFoundException;
import com.example.resource.api.storage.Storage;
import com.example.resource.contract.ResourceApi;
import com.example.resource.contract.ResourceFileApi;
import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.contract.model.ResourceOptions;
import com.example.resource.contract.model.ResourcePage;
import com.example.resource.contract.model.ResourceQuery;
import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/data-resource/api")
public class ResourceController implements ResourceApi, ResourceFileApi {

  private final Storage storage;
  private final long maxFileSize;

  public ResourceController(
      Storage storage,
      @Value("${resource.file.max-size:10485760}") long maxFileSize) {
    this.storage = storage;
    this.maxFileSize = maxFileSize;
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

  @Override
  @PostMapping(value = "/files/{app}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @ResponseStatus(HttpStatus.CREATED)
  public ResourceDocument uploadFile(
      @PathVariable String app,
      @RequestParam(required = false) String id,
      @RequestParam(required = false) String path,
      @RequestParam(required = false) String ownerId,
      @RequestParam(required = false) String packageId,
      @RequestParam(required = false) String version,
      @RequestParam(required = false) String filename,
      @RequestParam(required = false) String mimeType,
      @RequestPart("file") MultipartFile file) throws IOException {
    if (file == null || file.isEmpty()) throw new IllegalArgumentException("file is required");
    if (file.getSize() > maxFileSize) throw new IllegalArgumentException("file exceeds max size: " + maxFileSize);
    String finalFilename = filename == null || filename.isBlank()
        ? file.getOriginalFilename() : filename;
    String finalMime = mimeType == null || mimeType.isBlank() ? file.getContentType() : mimeType;
    return storage.uploadFile(
        app, id, path, ownerId, packageId, version, finalFilename, finalMime, file.getBytes());
  }

  @Override
  @PutMapping(value = "/files/{app}/{*id}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public ResourceDocument replaceFile(
      @PathVariable String app,
      @PathVariable String id,
      @RequestParam(required = false) String filename,
      @RequestParam(required = false) String mimeType,
      @RequestPart("file") MultipartFile file) throws IOException {
    if (file == null || file.isEmpty()) throw new IllegalArgumentException("file is required");
    if (file.getSize() > maxFileSize) throw new IllegalArgumentException("file exceeds max size: " + maxFileSize);
    String fileId = cleanId(id);
    String finalFilename = filename == null || filename.isBlank()
        ? file.getOriginalFilename() : filename;
    String finalMime = mimeType == null || mimeType.isBlank() ? file.getContentType() : mimeType;
    return storage.replaceFile(app, fileId, finalFilename, finalMime, file.getBytes())
        .orElseThrow(() -> new ResourceNotFoundException("file not found: " + fileId));
  }

  @Override
  @GetMapping("/files/{app}/{*id}")
  public ResponseEntity<byte[]> downloadFile(
      @PathVariable String app, @PathVariable String id) throws IOException {
    String fileId = cleanId(id);
    ResourceDocument metadata = storage.findById(app, fileId).orElse(null);
    if (metadata == null) return ResponseEntity.notFound().build();
    byte[] content = storage.readFileContent(app, fileId).orElse(null);
    if (content == null) return ResponseEntity.notFound().build();
    return ResponseEntity.ok().headers(fileHeaders(metadata)).body(content);
  }

  @Override
  @RequestMapping(value = "/files/{app}/{*id}", method = RequestMethod.HEAD)
  public ResponseEntity<Void> headFile(
      @PathVariable String app, @PathVariable String id) throws IOException {
    String fileId = cleanId(id);
    ResourceDocument metadata = storage.findById(app, fileId).orElse(null);
    if (metadata == null || storage.readFileContent(app, fileId).isEmpty()) {
      return ResponseEntity.notFound().build();
    }
    return ResponseEntity.ok().headers(fileHeaders(metadata)).build();
  }

  private HttpHeaders fileHeaders(ResourceDocument metadata) {
    Map<String, Object> values = metadata.values();
    String mime = String.valueOf(values.getOrDefault("mimeType", "application/octet-stream"));
    String filename = String.valueOf(values.getOrDefault("filename", metadata.getId()));
    String checksum = String.valueOf(values.getOrDefault("checksum", ""));
    Object size = values.get("size");
    HttpHeaders headers = new HttpHeaders();
    headers.setContentType(MediaType.parseMediaType(mime));
    headers.set(HttpHeaders.CONTENT_DISPOSITION,
        "attachment; filename=\"" + filename.replace("\"", "") + "\"");
    if (size instanceof Number number) headers.setContentLength(number.longValue());
    if (!checksum.isBlank() && !"null".equals(checksum)) headers.setETag("\"" + checksum + "\"");
    return headers;
  }

  private static String cleanId(String id) {
    if (id == null) return "";
    String cleaned = id;
    while (cleaned.startsWith("/")) cleaned = cleaned.substring(1);
    try {
      return java.net.URLDecoder.decode(cleaned.replace("+", "%2B"), StandardCharsets.UTF_8);
    } catch (Exception ignored) {
      return cleaned;
    }
  }

  @ExceptionHandler(ResourceConflictException.class)
  public ResponseEntity<Map<String, String>> conflict(ResourceConflictException exception) {
    return ResponseEntity.status(HttpStatus.CONFLICT)
        .body(Map.of("error", exception.getMessage()));
  }

  @ExceptionHandler(ResourceNotFoundException.class)
  public ResponseEntity<Map<String, String>> notFound(ResourceNotFoundException exception) {
    return ResponseEntity.status(HttpStatus.NOT_FOUND)
        .body(Map.of("error", exception.getMessage()));
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity<Map<String, String>> invalidApp(IllegalArgumentException exception) {
    return ResponseEntity.badRequest().body(Map.of("error", exception.getMessage()));
  }
}
