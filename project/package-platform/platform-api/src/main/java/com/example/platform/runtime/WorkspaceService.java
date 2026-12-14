package com.example.platform.runtime;

import com.example.platform.contract.WorkspaceApi;
import com.example.platform.contract.model.WorkspaceEntry;
import com.example.platform.provider.PackageNotFoundException;
import com.example.platform.provider.PackageValidationException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/** Workspace directory browsing backed by the configured data directory. */
public class WorkspaceService implements WorkspaceApi {

  private final Path workspacesDir;

  public WorkspaceService(Path dataDir) {
    this.workspacesDir = dataDir.resolve("workspaces");
  }

  @Override
  public List<WorkspaceEntry> list(String packageId, String version, String relativePath)
      throws IOException {
    Path root = root(packageId, version);
    Path target = resolveSafe(root, relativePath);
    if (!Files.exists(target)) return List.of();
    if (!Files.isDirectory(target)) {
      return List.of(toEntry(root, target));
    }
    List<WorkspaceEntry> entries = new ArrayList<>();
    try (Stream<Path> stream = Files.list(target)) {
      stream.sorted(Comparator.comparing(path -> path.getFileName().toString()))
          .forEach(path -> {
            try {
              entries.add(toEntry(root, path));
            } catch (IOException ignored) {
              // skip unreadable entry
            }
          });
    }
    return entries;
  }

  @Override
  public Optional<WorkspaceEntry> stat(String packageId, String version, String relativePath)
      throws IOException {
    Path root = root(packageId, version);
    Path target = resolveSafe(root, relativePath);
    if (!Files.exists(target)) return Optional.empty();
    return Optional.of(toEntry(root, target));
  }

  @Override
  public byte[] readFile(String packageId, String version, String relativePath)
      throws IOException {
    Path root = root(packageId, version);
    Path target = resolveSafe(root, relativePath);
    if (!Files.isRegularFile(target)) {
      throw new PackageNotFoundException("workspace file not found: " + relativePath);
    }
    return Files.readAllBytes(target);
  }

  private Path root(String packageId, String version) {
    return workspacesDir.resolve(packageId).resolve(version);
  }

  private static Path resolveSafe(Path root, String relativePath) {
    String cleaned = relativePath == null ? "" : relativePath.replace('\\', '/');
    while (cleaned.startsWith("/")) cleaned = cleaned.substring(1);
    for (String part : cleaned.split("/")) {
      if ("..".equals(part)) {
        throw new PackageValidationException("invalid workspace path: " + relativePath);
      }
    }
    Path resolved = root.resolve(cleaned).normalize();
    if (!resolved.startsWith(root)) {
      throw new PackageValidationException("invalid workspace path: " + relativePath);
    }
    return resolved;
  }

  private static WorkspaceEntry toEntry(Path root, Path path) throws IOException {
    String relative = root.relativize(path).toString().replace('\\', '/');
    boolean directory = Files.isDirectory(path);
    long size = directory ? 0 : Files.size(path);
    FileTime modified = Files.getLastModifiedTime(path);
    return new WorkspaceEntry(relative, directory, size, Instant.ofEpochMilli(modified.toMillis()).toString());
  }
}
