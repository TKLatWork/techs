package com.example.platform.provider;

import com.example.platform.contract.PackageProvider;
import com.example.platform.contract.model.PackageArchive;
import com.example.platform.contract.model.PackageFile;
import com.example.platform.contract.model.PackageManifest;
import com.example.platform.contract.model.PackageState;
import com.example.platform.contract.model.PackageVersion;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Enumeration;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Stream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** Folder-backed package provider storing immutable versions under the configured data dir. */
public class FolderPackageProvider
    implements PackageProvider, PackageContentAccess, PackageCatalog {

  private final Path dataDir;
  private final Path packagesDir;
  private final PackageArchiveValidator validator;

  public FolderPackageProvider(Path dataDir, PackageArchiveValidator validator) {
    this.dataDir = dataDir;
    this.packagesDir = dataDir.resolve("packages");
    this.validator = validator;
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
