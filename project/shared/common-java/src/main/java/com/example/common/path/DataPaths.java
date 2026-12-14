package com.example.common.path;

import java.nio.file.Files;
import java.nio.file.Path;

/** Resolves repository-relative data directories from module or workspace working dirs. */
public final class DataPaths {

  private DataPaths() {}

  public static Path resolve(String configured, String defaultPath) {
    String value = configured == null || configured.isBlank() ? defaultPath : configured.trim();
    Path path = Path.of(value);
    if (path.isAbsolute()) return path.normalize();
    String normalized = value.replace('\\', '/');
    boolean repoDataPath = normalized.equals("data")
        || normalized.startsWith("data/")
        || normalized.startsWith("./data/");
    if (!repoDataPath) return path.toAbsolutePath().normalize();

    while (normalized.startsWith("./")) normalized = normalized.substring(2);
    Path root = findRepositoryRoot(Path.of("").toAbsolutePath());
    if (root != null) return root.resolve(normalized).normalize();
    return path.toAbsolutePath().normalize();
  }

  private static Path findRepositoryRoot(Path start) {
    Path current = start;
    while (current != null) {
      if (Files.isDirectory(current.resolve("project"))
          && Files.isDirectory(current.resolve("data"))) {
        return current;
      }
      current = current.getParent();
    }
    return null;
  }
}
