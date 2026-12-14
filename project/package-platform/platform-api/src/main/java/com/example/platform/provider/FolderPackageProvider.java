package com.example.platform.provider;

import com.example.platform.contract.PackageProvider;
import com.example.platform.contract.model.EntryFile;
import com.example.platform.contract.model.NewPackageRequest;
import com.example.platform.contract.model.PackageArchive;
import com.example.platform.contract.model.PackageFile;
import com.example.platform.contract.model.PackageManifest;
import com.example.platform.contract.model.PackageState;
import com.example.platform.contract.model.PackageType;
import com.example.platform.contract.model.PackageVersion;
import groovy.lang.GroovyClassLoader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Enumeration;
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

/** Folder-backed package provider storing immutable versions under the configured data dir. */
public class FolderPackageProvider
    implements PackageProvider, PackageContentAccess, PackageCatalog {

  private final Path dataDir;
  private final Path packagesDir;
  private final PackageArchiveValidator validator;
  private final ObjectMapper objectMapper;

  public FolderPackageProvider(
      Path dataDir, PackageArchiveValidator validator, ObjectMapper objectMapper) {
    this.dataDir = dataDir;
    this.packagesDir = dataDir.resolve("packages");
    this.validator = validator;
    this.objectMapper = objectMapper;
    try {
      Files.createDirectories(packagesDir);
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to create package store: " + packagesDir, exception);
    }
  }

  @Override
  public PackageVersion store(PackageArchive archive) throws IOException {
    if (archive == null || archive.content() == null || archive.content().length == 0) {
      throw new PackageValidationException("empty package archive");
    }
    Path tempDir = dataDir.resolve(".tmp-" + UUID.randomUUID());
    Path tempZip = tempDir.resolve("package.zip");
    Path stagingDir = dataDir.resolve(".staging-" + UUID.randomUUID());
    try {
      Files.createDirectories(tempDir);
      Files.write(tempZip, archive.content());
      PackageManifest manifest = validator.validate(tempZip);
      Path versionDir = versionDir(manifest.id(), manifest.version());
      if (Files.exists(versionDir)) {
        throw new PackageConflictException(
            "package version already exists: " + manifest.id() + "@" + manifest.version());
      }

      Path contentDir = stagingDir.resolve("content");
      Files.createDirectories(contentDir);
      try (ZipFile zip = new ZipFile(tempZip.toFile())) {
        Enumeration<? extends ZipEntry> entries = zip.entries();
        while (entries.hasMoreElements()) {
          ZipEntry entry = entries.nextElement();
          if (entry.isDirectory()) continue;
          String name = entry.getName();
          if ("manifest.json".equals(name)) {
            try (InputStream input = zip.getInputStream(entry)) {
              Files.copy(input, stagingDir.resolve("manifest.json"), StandardCopyOption.REPLACE_EXISTING);
            }
            continue;
          }
          Path target = contentDir.resolve(name).normalize();
          if (!target.startsWith(contentDir)) {
            throw new PackageValidationException("path traversal not allowed: " + name);
          }
          if (target.getParent() != null) Files.createDirectories(target.getParent());
          try (InputStream input = zip.getInputStream(entry)) {
            Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
          }
        }
      }
      Files.copy(tempZip, stagingDir.resolve("package.zip"), StandardCopyOption.REPLACE_EXISTING);
      Files.createDirectories(versionDir.getParent());
      try {
        Files.move(stagingDir, versionDir, StandardCopyOption.ATOMIC_MOVE);
      } catch (FileAlreadyExistsException exception) {
        throw new PackageConflictException(
            "package version already exists: " + manifest.id() + "@" + manifest.version());
      } catch (IOException atomicFailure) {
        try {
          Files.move(stagingDir, versionDir);
        } catch (FileAlreadyExistsException exception) {
          throw new PackageConflictException(
              "package version already exists: " + manifest.id() + "@" + manifest.version());
        }
      }
      return new PackageVersion(
          manifest.id(), manifest.version(), manifest.type(), PackageState.STORED, false);
    } finally {
      deleteQuietly(tempDir);
      deleteQuietly(stagingDir);
    }
  }

  @Override
  public List<PackageVersion> versions(String packageId) throws IOException {
    Path packageDir = packagesDir.resolve(packageId);
    if (!Files.isDirectory(packageDir)) return List.of();
    List<PackageVersion> result = new ArrayList<>();
    try (Stream<Path> stream = Files.list(packageDir)) {
      List<Path> dirs = stream.filter(Files::isDirectory)
          .sorted(Comparator.comparing(path -> path.getFileName().toString()))
          .toList();
      for (Path dir : dirs) {
        Path manifestFile = dir.resolve("manifest.json");
        if (!Files.isRegularFile(manifestFile)) continue;
        PackageManifest manifest = validator.readManifest(manifestFile);
        result.add(new PackageVersion(
            manifest.id(), manifest.version(), manifest.type(), PackageState.STORED, false));
      }
    }
    return result;
  }

  @Override
  public Optional<PackageVersion> find(String packageId, String version) throws IOException {
    Path manifestFile = versionDir(packageId, version).resolve("manifest.json");
    if (!Files.isRegularFile(manifestFile)) return Optional.empty();
    PackageManifest manifest = validator.readManifest(manifestFile);
    return Optional.of(new PackageVersion(
        manifest.id(), manifest.version(), manifest.type(), PackageState.STORED, false));
  }

  public PackageManifest manifest(String packageId, String version) throws IOException {
    Path manifestFile = versionDir(packageId, version).resolve("manifest.json");
    if (!Files.isRegularFile(manifestFile)) {
      throw new PackageNotFoundException("package version not found: " + packageId + "@" + version);
    }
    return validator.readManifest(manifestFile);
  }

  @Override
  public List<PackageFile> readFiles(String packageId, String version) throws IOException {
    Path content = contentRoot(packageId, version);
    List<PackageFile> files = new ArrayList<>();
    try (Stream<Path> stream = Files.walk(content)) {
      stream.filter(path -> !path.equals(content))
          .sorted()
          .forEach(path -> {
            String relative = content.relativize(path).toString().replace('\\', '/');
            long size = 0;
            try {
              size = Files.isDirectory(path) ? 0 : Files.size(path);
            } catch (IOException ignored) {
              // ignore size failure
            }
            files.add(new PackageFile(relative, Files.isDirectory(path), size));
          });
    }
    return files;
  }

  @Override
  public Optional<PackageFile> readFile(String packageId, String version, String relativePath)
      throws IOException {
    Path content = contentRoot(packageId, version);
    Path target = safeResolve(content, relativePath);
    if (!Files.exists(target)) return Optional.empty();
    return Optional.of(new PackageFile(
        content.relativize(target).toString().replace('\\', '/'),
        Files.isDirectory(target),
        Files.isDirectory(target) ? 0 : Files.size(target)));
  }

  @Override
  public EntryFile readEntry(String packageId, String version) throws IOException {
    PackageManifest manifest = manifest(packageId, version);
    Path contentRoot = contentRoot(packageId, version);
    Path target = contentRoot.resolve(manifest.entry()).normalize();
    if (!target.startsWith(contentRoot) || !Files.isRegularFile(target)) {
      throw new PackageNotFoundException("entry file not found: " + manifest.entry());
    }
    String content = Files.readString(target, StandardCharsets.UTF_8);
    String updatedAt = Instant.ofEpochMilli(Files.getLastModifiedTime(target).toMillis()).toString();
    return new EntryFile(
        packageId, version, manifest.entry(), manifest.type(), content, updatedAt);
  }

  @Override
  public EntryFile updateEntry(String packageId, String version, String content)
      throws IOException {
    if (content == null) {
      throw new PackageValidationException("entry content is required");
    }
    PackageManifest manifest = manifest(packageId, version);
    Path contentRoot = contentRoot(packageId, version);
    Path target = contentRoot.resolve(manifest.entry()).normalize();
    if (!target.startsWith(contentRoot)) {
      throw new PackageValidationException("invalid entry path: " + manifest.entry());
    }
    if (manifest.type() == PackageType.GROOVY) {
      validateGroovySyntax(content, manifest.entry());
    }
    if (target.getParent() != null) Files.createDirectories(target.getParent());
    Path temp = target.resolveSibling(target.getFileName() + ".tmp-" + UUID.randomUUID());
    try {
      Files.writeString(
          temp,
          content,
          StandardCharsets.UTF_8,
          StandardOpenOption.CREATE,
          StandardOpenOption.TRUNCATE_EXISTING);
      try {
        Files.move(temp, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
      } catch (IOException atomicFailure) {
        Files.move(temp, target, StandardCopyOption.REPLACE_EXISTING);
      }
    } finally {
      Files.deleteIfExists(temp);
    }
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

  @Override
  public Path workspaceRoot(String packageId, String version) {
    Path workspace = dataDir.resolve("workspaces").resolve(packageId).resolve(version);
    try {
      Files.createDirectories(workspace);
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to create workspace: " + workspace, exception);
    }
    return workspace;
  }

  @Override
  public boolean remove(String packageId, String version) throws IOException {
    Path target = versionDir(packageId, version);
    if (!Files.exists(target)) return false;
    deleteQuietly(target);
    Path packageDir = packagesDir.resolve(packageId);
    if (Files.isDirectory(packageDir)) {
      try (Stream<Path> remaining = Files.list(packageDir)) {
        if (remaining.findAny().isEmpty()) Files.deleteIfExists(packageDir);
      }
    }
    return true;
  }

  @Override
  public Path contentRoot(String packageId, String version) {
    Path dir = versionDir(packageId, version);
    if (!Files.isDirectory(dir)) {
      throw new PackageNotFoundException("package version not found: " + packageId + "@" + version);
    }
    return dir.resolve("content");
  }

  @Override
  public List<String> packageIds() {
    if (!Files.isDirectory(packagesDir)) return List.of();
    try (Stream<Path> stream = Files.list(packagesDir)) {
      return stream.filter(Files::isDirectory)
          .map(path -> path.getFileName().toString())
          .sorted()
          .toList();
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to list packages", exception);
    }
  }

  private Path versionDir(String packageId, String version) {
    return packagesDir.resolve(packageId).resolve(version);
  }

  private static Path safeResolve(Path root, String relativePath) {
    String cleaned = relativePath == null ? "" : relativePath.replace('\\', '/');
    while (cleaned.startsWith("/")) cleaned = cleaned.substring(1);
    Path resolved = root.resolve(cleaned).normalize();
    if (!resolved.startsWith(root)) {
      throw new PackageValidationException("invalid relative path: " + relativePath);
    }
    return resolved;
  }

  private static void deleteQuietly(Path path) {
    if (path == null || !Files.exists(path)) return;
    try (Stream<Path> stream = Files.walk(path)) {
      stream.sorted(Comparator.reverseOrder()).forEach(item -> {
        try {
          Files.deleteIfExists(item);
        } catch (IOException ignored) {
          // best effort cleanup
        }
      });
    } catch (IOException ignored) {
      // best effort cleanup
    }
  }
}
