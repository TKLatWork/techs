package com.example.platform.runtime;

import com.example.platform.contract.RequestLogApi;
import com.example.platform.contract.model.RequestLogEntry;
import com.example.platform.contract.model.RequestLogFilter;
import com.example.platform.provider.PackageNotFoundException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import tools.jackson.databind.ObjectMapper;

/** File-backed JSONL store for backend package request logs. */
public class FileRequestLogStore implements RequestLogApi {

  private final Path logsDir;
  private final ObjectMapper objectMapper;

  public FileRequestLogStore(Path dataDir, ObjectMapper objectMapper) {
    this.logsDir = dataDir.resolve("logs");
    this.objectMapper = objectMapper;
  }

  @Override
  public synchronized void record(RequestLogEntry entry) throws IOException {
    Path file = logFile(entry.packageId(), entry.version());
    Files.createDirectories(file.getParent());
    String line = objectMapper.writeValueAsString(entry) + "\n";
    Files.writeString(file, line, StandardCharsets.UTF_8,
        StandardOpenOption.CREATE, StandardOpenOption.APPEND);
  }

  @Override
  public List<RequestLogEntry> list(String packageId, RequestLogFilter filter) throws IOException {
    List<Path> files = new ArrayList<>();
    if (filter != null && filter.version() != null && !filter.version().isBlank()) {
      Path file = logFile(packageId, filter.version());
      if (Files.isRegularFile(file)) files.add(file);
    } else {
      Path packageLogs = logsDir.resolve(packageId);
      if (Files.isDirectory(packageLogs)) {
        try (Stream<Path> stream = Files.walk(packageLogs)) {
          files.addAll(stream.filter(Files::isRegularFile)
              .filter(path -> path.getFileName().toString().equals("requests.jsonl"))
              .sorted()
              .toList());
        }
      }
    }

    List<RequestLogEntry> entries = new ArrayList<>();
    for (Path file : files) {
      for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
        if (line.isBlank()) continue;
        RequestLogEntry entry = objectMapper.readValue(line, RequestLogEntry.class);
        if (matches(entry, filter)) entries.add(entry);
      }
    }

    if (filter != null && (filter.page() != null || filter.size() != null)) {
      int page = filter.page() == null ? 0 : Math.max(0, filter.page());
      int size = filter.size() == null ? 20 : Math.max(1, filter.size());
      int from = Math.min(entries.size(), page * size);
      int to = Math.min(entries.size(), from + size);
      return new ArrayList<>(entries.subList(from, to));
    }
    return entries;
  }

  @Override
  public Optional<RequestLogEntry> find(String packageId, String requestId) throws IOException {
    return list(packageId, null).stream()
        .filter(entry -> requestId.equals(entry.requestId()))
        .findFirst();
  }

  private static boolean matches(RequestLogEntry entry, RequestLogFilter filter) {
    if (filter == null) return true;
    if (filter.version() != null && !filter.version().isBlank()
        && !filter.version().equals(entry.version())) return false;
    if (filter.status() != null && entry.status() != filter.status()) return false;
    if (filter.method() != null && !filter.method().isBlank()
        && !filter.method().equalsIgnoreCase(entry.method())) return false;
    if (filter.path() != null && !filter.path().isBlank()
        && !entry.path().contains(filter.path())) return false;
    return true;
  }

  private Path logFile(String packageId, String version) {
    return logsDir.resolve(packageId).resolve(version).resolve("requests.jsonl");
  }
}
