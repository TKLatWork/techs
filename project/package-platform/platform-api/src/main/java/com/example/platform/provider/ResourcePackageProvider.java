package com.example.platform.provider;

import com.example.common.path.DataPaths;
import com.example.platform.contract.PackageProvider;
import com.example.platform.contract.model.EntryFile;
import com.example.platform.contract.model.NewPackageRequest;
import com.example.platform.contract.model.PackageArchive;
import com.example.platform.contract.model.PackageFile;
import com.example.platform.contract.model.PackageManifest;
import com.example.platform.contract.model.PackageState;
import com.example.platform.contract.model.PackageType;
import com.example.platform.contract.model.PackageVersion;
import com.example.resource.api.storage.Storage;
import com.example.resource.contract.model.ResourceDocument;
import groovy.lang.GroovyClassLoader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.util.zip.ZipOutputStream;
import tools.jackson.databind.ObjectMapper;

/** Data Resource API-backed package provider. */
public class ResourcePackageProvider
    implements PackageProvider, PackageContentAccess, PackageCatalog {

  private final Storage storage;
  private final PackageArchiveValidator validator;
  private final ObjectMapper objectMapper;

  public ResourcePackageProvider(
      Storage storage, PackageArchiveValidator validator, ObjectMapper objectMapper) {
    this.storage = storage;
    this.validator = validator;
    this.objectMapper = objectMapper;
  }

  @Override
  public PackageVersion store(PackageArchive archive) throws IOException {
    if (archive == null || archive.content() == null || archive.content().length == 0) {
      throw new PackageValidationException("empty package archive");
    }
    Path tempRoot = DataPaths.resolve("data/package-host-tmp", "data/package-host-tmp");
    Files.createDirectories(tempRoot);
    Path tempZip = Files.createTempFile(tempRoot, "upload-", ".zip");
    try {
      Files.write(tempZip, archive.content());
      PackageManifest manifest = validator.validate(tempZip);
      if (packageDoc(manifest.id(), manifest.version()) != null) {
        throw new PackageConflictException(
            "package version already exists: " + manifest.id() + "@" + manifest.version());
      }
      uploadContentFile(manifest.id(), manifest.version(), "__package__.zip",
          manifest.id() + "-" + manifest.version() + ".zip", "application/zip", archive.content());
      try (ZipFile zip = new ZipFile(tempZip.toFile())) {
        var entries = zip.entries();
        while (entries.hasMoreElements()) {
          ZipEntry entry = entries.nextElement();
          if (entry.isDirectory() || "manifest.json".equals(entry.getName())) continue;
          try (InputStream input = zip.getInputStream(entry)) {
            byte[] bytes = input.readAllBytes();
            uploadContentFile(manifest.id(), manifest.version(), entry.getName(),
                fileName(entry.getName()), mimeFor(entry.getName()), bytes);
          }
        }
      }
      ResourceDocument doc = new ResourceDocument(packageDocId(manifest.id(), manifest.version()), null);
      doc.setType("package-version");
      doc.setValue("packageId", manifest.id());
      doc.setValue("name", manifest.name());
      doc.setValue("version", manifest.version());
      doc.setValue("packageType", manifest.type() == PackageType.STATIC ? "static" : "groovy");
      doc.setValue("entry", manifest.entry());
      doc.setValue("state", "STORED");
      storage.create(PackageHostApps.PACKAGES, doc);
      return new PackageVersion(
          manifest.id(), manifest.version(), manifest.type(), PackageState.STORED, false);
    } finally {
      Files.deleteIfExists(tempZip);
    }
  }

  @Override
  public List<PackageVersion> versions(String packageId) throws IOException {
    List<PackageVersion> result = new ArrayList<>();
    for (ResourceDocument doc : packageDocs()) {
      if (packageId.equals(String.valueOf(doc.values().get("packageId")))) {
        result.add(toVersion(doc));
      }
    }
    result.sort(Comparator.comparing(PackageVersion::version));
    return result;
  }

  @Override
  public Optional<PackageVersion> find(String packageId, String version) throws IOException {
    ResourceDocument doc = packageDoc(packageId, version);
    return doc == null ? Optional.empty() : Optional.of(toVersion(doc));
  }

  @Override
  public List<PackageFile> readFiles(String packageId, String version) throws IOException {
    List<PackageFile> files = new ArrayList<>();
    for (ResourceDocument doc : contentDocs(PackageHostApps.FILES, packageId, version)) {
      String path = String.valueOf(doc.values().get("path"));
      if (path.startsWith("__package__")) continue;
      files.add(new PackageFile(path, false, numberValue(doc.values().get("size"))));
    }
    files.sort(Comparator.comparing(PackageFile::path));
    return files;
  }

  @Override
  public Optional<PackageFile> readFile(String packageId, String version, String relativePath)
      throws IOException {
    ResourceDocument doc = findFileDoc(PackageHostApps.FILES, packageId, version, relativePath);
    if (doc == null) return Optional.empty();
    return Optional.of(new PackageFile(
        relativePath, false, numberValue(doc.values().get("size"))));
  }

  @Override
  public EntryFile readEntry(String packageId, String version) throws IOException {
    PackageManifest manifest = manifest(packageId, version);
    byte[] bytes = readContentFile(packageId, version, manifest.entry());
    String updatedAt = String.valueOf(
        findFileDoc(PackageHostApps.FILES, packageId, version, manifest.entry())
            .values().getOrDefault("updatedAt", ""));
    return new EntryFile(
        packageId, version, manifest.entry(), manifest.type(),
        new String(bytes, StandardCharsets.UTF_8), updatedAt);
  }

  @Override
  public EntryFile updateEntry(String packageId, String version, String content)
      throws IOException {
    if (content == null) throw new PackageValidationException("entry content is required");
    PackageManifest manifest = manifest(packageId, version);
    if (manifest.type() == PackageType.GROOVY) validateGroovySyntax(content, manifest.entry());
    byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
    String fileId = contentFileId(packageId, version, manifest.entry());
    if (storage.findById(PackageHostApps.FILES, fileId).isEmpty()) {
      throw new PackageNotFoundException("entry file not found: " + manifest.entry());
    }
    storage.replaceFile(
        PackageHostApps.FILES, fileId, fileName(manifest.entry()), mimeFor(manifest.entry()), bytes);
    return readEntry(packageId, version);
  }

  @Override
  public PackageVersion createFromEditor(NewPackageRequest request) throws IOException {
    if (request == null) throw new PackageValidationException("package request is required");
    String id = request.id() == null ? "" : request.id().trim();
    String version = request.version() == null ? "" : request.version().trim();
    String typeValue = request.type() == null ? "" : request.type().trim();
    String content = request.content();
    if (id.isBlank() || version.isBlank() || typeValue.isBlank() || content == null) {
      throw new PackageValidationException("id, version, type, and content are required");
    }
    PackageType type;
    if ("static".equalsIgnoreCase(typeValue)) type = PackageType.STATIC;
    else if ("groovy".equalsIgnoreCase(typeValue)) type = PackageType.GROOVY;
    else throw new PackageValidationException("unsupported package type: " + typeValue);
    String entry = type == PackageType.STATIC ? "index.html" : "main.groovy";
    if (type == PackageType.GROOVY) validateGroovySyntax(content, entry);
    String name = request.name() == null || request.name().isBlank() ? id : request.name().trim();
    Map<String, Object> manifest = new LinkedHashMap<>();
    manifest.put("id", id);
    manifest.put("name", name);
    manifest.put("version", version);
    manifest.put("type", type == PackageType.STATIC ? "static" : "groovy");
    manifest.put("entry", entry);
    Map<String, byte[]> entries = new LinkedHashMap<>();
    entries.put("manifest.json", objectMapper.writeValueAsBytes(manifest));
    entries.put(entry, content.getBytes(StandardCharsets.UTF_8));
    return store(new PackageArchive(id + "-" + version + ".zip", zipEntries(entries)));
  }

  @Override
  public Path workspaceRoot(String packageId, String version) {
    Path tempRoot = DataPaths.resolve("data/package-host-tmp", "data/package-host-tmp");
    Path dir = tempRoot.resolve("workspaces").resolve(safe(packageId)).resolve(safe(version));
    try {
      Files.createDirectories(dir);
      for (ResourceDocument doc : contentDocs(PackageHostApps.WORKSPACES, packageId, version)) {
        String rel = String.valueOf(doc.values().get("path"));
        String docId = String.valueOf(doc.getId());
        Optional<byte[]> bytes = storage.readFileContent(PackageHostApps.WORKSPACES, docId);
        if (bytes.isEmpty()) continue;
        Path target = dir.resolve(rel).normalize();
        if (!target.startsWith(dir)) continue;
        if (target.getParent() != null) Files.createDirectories(target.getParent());
        Files.write(target, bytes.get());
      }
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to materialize workspace", exception);
    }
    return dir;
  }

  public void syncWorkspace(String packageId, String version, Path workspaceDir) {
    if (workspaceDir == null || !Files.isDirectory(workspaceDir)) return;
    try (Stream<Path> stream = Files.walk(workspaceDir)) {
      stream.filter(Files::isRegularFile).forEach(file -> {
        try {
          String rel = workspaceDir.relativize(file).toString().replace('\\', '/');
          byte[] bytes = Files.readAllBytes(file);
          String docId = workspaceFileId(packageId, version, rel);
          if (findFileDoc(PackageHostApps.WORKSPACES, packageId, version, rel) == null) {
            storage.uploadFile(PackageHostApps.WORKSPACES, docId, rel, packageId, packageId,
                version, fileName(rel), mimeFor(rel), bytes);
          } else {
            storage.replaceFile(PackageHostApps.WORKSPACES, docId, fileName(rel), mimeFor(rel), bytes);
          }
        } catch (IOException exception) {
          throw new IllegalStateException("Unable to sync workspace file", exception);
        }
      });
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to scan workspace", exception);
    }
  }

  @Override
  public boolean remove(String packageId, String version) throws IOException {
    boolean removed = false;
    for (ResourceDocument doc : contentDocs(PackageHostApps.FILES, packageId, version)) {
      removed |= storage.delete(PackageHostApps.FILES, String.valueOf(doc.getId()));
    }
    ResourceDocument pkg = packageDoc(packageId, version);
    if (pkg != null) {
      removed |= storage.delete(PackageHostApps.PACKAGES, String.valueOf(pkg.getId()));
    }
    return removed;
  }

  @Override
  public Path contentRoot(String packageId, String version) {
    throw new UnsupportedOperationException("Files are stored via Data Resource API");
  }

  public byte[] readContentFile(String packageId, String version, String relativePath)
      throws IOException {
    String path = relativePath;
    while (path.startsWith("/")) path = path.substring(1);
    ResourceDocument doc = findFileDoc(PackageHostApps.FILES, packageId, version, path);
    if (doc == null) {
      throw new PackageNotFoundException("package file not found: " + relativePath);
    }
    return storage.readFileContent(PackageHostApps.FILES, String.valueOf(doc.getId()))
        .orElseThrow(() -> new PackageNotFoundException("package file content missing: " + relativePath));
  }

  @Override
  public PackageManifest manifest(String packageId, String version) throws IOException {
    ResourceDocument doc = packageDoc(packageId, version);
    if (doc == null) {
      throw new PackageNotFoundException("package version not found: " + packageId + "@" + version);
    }
    String type = String.valueOf(doc.values().get("packageType"));
    return new PackageManifest(
        packageId,
        String.valueOf(doc.values().get("name")),
        version,
        "groovy".equalsIgnoreCase(type) ? PackageType.GROOVY : PackageType.STATIC,
        String.valueOf(doc.values().get("entry")));
  }

  @Override
  public List<String> packageIds() {
    return packageDocs().stream()
        .map(doc -> String.valueOf(doc.values().get("packageId")))
        .distinct()
        .sorted()
        .toList();
  }

  private void uploadContentFile(
      String packageId, String version, String path, String filename, String mime, byte[] bytes) {
    String fileId = contentFileId(packageId, version, path);
    storage.uploadFile(PackageHostApps.FILES, fileId, path, packageId, packageId, version,
        filename, mime, bytes);
  }

  private ResourceDocument packageDoc(String packageId, String version) {
    return storage.findById(PackageHostApps.PACKAGES, packageDocId(packageId, version)).orElse(null);
  }

  private List<ResourceDocument> packageDocs() {
    List<ResourceDocument> docs = new ArrayList<>();
    for (ResourceDocument doc : storage.findAll(PackageHostApps.PACKAGES, null)) {
      if ("package-version".equals(doc.getType())) docs.add(doc);
    }
    return docs;
  }

  private List<ResourceDocument> contentDocs(String app, String packageId, String version) {
    List<ResourceDocument> docs = new ArrayList<>();
    for (ResourceDocument doc : storage.findAll(app, null)) {
      if (!"file".equals(doc.getType())) continue;
      if (!packageId.equals(String.valueOf(doc.values().get("packageId")))) continue;
      if (!version.equals(String.valueOf(doc.values().get("version")))) continue;
      docs.add(doc);
    }
    return docs;
  }

  private ResourceDocument findFileDoc(
      String app, String packageId, String version, String relativePath) {
    String path = relativePath == null ? "" : relativePath;
    while (path.startsWith("/")) path = path.substring(1);
    String id = PackageHostApps.FILES.equals(app)
        ? contentFileId(packageId, version, path)
        : workspaceFileId(packageId, version, path);
    return storage.findById(app, id).orElse(null);
  }

  private PackageVersion toVersion(ResourceDocument doc) {
    String type = String.valueOf(doc.values().get("packageType"));
    return new PackageVersion(
        String.valueOf(doc.values().get("packageId")),
        String.valueOf(doc.values().get("version")),
        "groovy".equalsIgnoreCase(type) ? PackageType.GROOVY : PackageType.STATIC,
        PackageState.STORED,
        false);
  }

  private static String packageDocId(String packageId, String version) {
    return packageId + "@" + version;
  }

  private static String contentFileId(String packageId, String version, String path) {
    return "f-" + hash(packageId + "|" + version + "|" + path);
  }

  public static String workspaceFileId(String packageId, String version, String path) {
    return "ws-" + hash(packageId + "|" + version + "|" + path);
  }

  private static String hash(String value) {
    try {
      MessageDigest digest = MessageDigest.getInstance("SHA-256");
      return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)))
          .substring(0, 24);
    } catch (Exception exception) {
      throw new IllegalStateException("hash unavailable", exception);
    }
  }

  private static String fileName(String path) {
    int slash = path.lastIndexOf('/');
    return slash >= 0 ? path.substring(slash + 1) : path;
  }

  private static String mimeFor(String path) {
    if (path.endsWith(".html")) return "text/html; charset=UTF-8";
    if (path.endsWith(".groovy")) return "text/x-groovy; charset=UTF-8";
    if (path.endsWith(".css")) return "text/css; charset=UTF-8";
    if (path.endsWith(".js")) return "application/javascript; charset=UTF-8";
    if (path.endsWith(".json")) return "application/json; charset=UTF-8";
    if (path.endsWith(".txt")) return "text/plain; charset=UTF-8";
    if (path.endsWith(".zip")) return "application/zip";
    return "application/octet-stream";
  }

  private static long numberValue(Object value) {
    return value instanceof Number number ? number.longValue() : 0L;
  }

  private static String safe(String value) {
    return value.replaceAll("[^A-Za-z0-9._-]", "_");
  }

  private static byte[] zipEntries(Map<String, byte[]> entries) throws IOException {
    ByteArrayOutputStream output = new ByteArrayOutputStream();
    try (ZipOutputStream zip = new ZipOutputStream(output)) {
      for (Map.Entry<String, byte[]> item : entries.entrySet()) {
        zip.putNextEntry(new ZipEntry(item.getKey()));
        zip.write(item.getValue());
        zip.closeEntry();
      }
    }
    return output.toByteArray();
  }

  private void validateGroovySyntax(String content, String fileName) {
    try {
      GroovyClassLoader loader = new GroovyClassLoader(getClass().getClassLoader());
      loader.parseClass(content, fileName);
    } catch (Throwable throwable) {
      String message = throwable.getMessage() == null
          ? throwable.getClass().getSimpleName()
          : throwable.getMessage();
      throw new PackageValidationException("invalid Groovy script: " + message, throwable);
    }
  }
}
