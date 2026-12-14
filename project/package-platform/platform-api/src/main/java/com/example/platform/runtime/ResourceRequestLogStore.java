package com.example.platform.runtime;

import com.example.platform.contract.RequestLogApi;
import com.example.platform.contract.model.RequestLogEntry;
import com.example.platform.contract.model.RequestLogFilter;
import com.example.platform.provider.PackageHostApps;
import com.example.platform.provider.PackageNotFoundException;
import com.example.resource.api.storage.Storage;
import com.example.resource.contract.model.ResourceDocument;
import java.io.IOException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

/** Data Resource API-backed request log store (app package-host-logs). */
public class ResourceRequestLogStore implements RequestLogApi {

  private final Storage storage;

  public ResourceRequestLogStore(Storage storage) {
    this.storage = storage;
  }

  @Override
  public synchronized void record(RequestLogEntry entry) throws IOException {
    ResourceDocument doc = new ResourceDocument(entry.requestId(), null);
    doc.setType("request-log");
    doc.setValue("requestId", entry.requestId());
    doc.setValue("packageId", entry.packageId());
    doc.setValue("version", entry.version());
    doc.setValue("method", entry.method());
    doc.setValue("path", entry.path());
    doc.setValue("status", entry.status());
    doc.setValue("durationMs", entry.durationMs());
    doc.setValue("timestamp", entry.timestamp());
    if (entry.error() != null) doc.setValue("error", entry.error());
    if (entry.logLines() != null) doc.setValue("logLines", entry.logLines());
    if (storage.findById(PackageHostApps.LOGS, entry.requestId()).isPresent()) {
      storage.update(PackageHostApps.LOGS, entry.requestId(), doc);
    } else {
      storage.create(PackageHostApps.LOGS, doc);
    }
  }

  @Override
  public List<RequestLogEntry> list(String packageId, RequestLogFilter filter) throws IOException {
    List<RequestLogEntry> entries = new ArrayList<>();
    for (ResourceDocument doc : storage.findAll(PackageHostApps.LOGS, null)) {
      if (!"request-log".equals(doc.getType())) continue;
      MapView values = new MapView(doc);
      if (!packageId.equals(values.string("packageId"))) continue;
      if (filter != null) {
        if (filter.version() != null && !filter.version().isBlank()
            && !filter.version().equals(values.string("version"))) continue;
        if (filter.status() != null && values.integer("status") != filter.status()) continue;
        if (filter.method() != null && !filter.method().isBlank()
            && !filter.method().equalsIgnoreCase(values.string("method"))) continue;
        if (filter.path() != null && !filter.path().isBlank()
            && !values.string("path").contains(filter.path())) continue;
      }
      entries.add(toEntry(doc));
    }
    entries.sort(Comparator.comparing(RequestLogEntry::timestamp));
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
    ResourceDocument doc = storage.findById(PackageHostApps.LOGS, requestId).orElse(null);
    if (doc == null) return Optional.empty();
    RequestLogEntry entry = toEntry(doc);
    if (!packageId.equals(entry.packageId())) {
      throw new PackageNotFoundException("request log not found: " + requestId);
    }
    return Optional.of(entry);
  }

  private static RequestLogEntry toEntry(ResourceDocument doc) {
    MapView values = new MapView(doc);
    List<String> lines = new ArrayList<>();
    Object raw = doc.values().get("logLines");
    if (raw instanceof List<?> list) {
      for (Object item : list) lines.add(String.valueOf(item));
    }
    Object error = doc.values().get("error");
    return new RequestLogEntry(
        doc.getId(),
        values.string("packageId"),
        values.string("version"),
        values.string("method"),
        values.string("path"),
        values.integer("status"),
        values.longValue("durationMs"),
        values.string("timestamp"),
        error == null ? null : String.valueOf(error),
        lines);
  }

  private static final class MapView {
    private final ResourceDocument doc;
    MapView(ResourceDocument doc) { this.doc = doc; }
    String string(String key) {
      Object value = doc.values().get(key);
      return value == null ? "" : String.valueOf(value);
    }
    int integer(String key) {
      Object value = doc.values().get(key);
      return value instanceof Number number ? number.intValue() : 0;
    }
    long longValue(String key) {
      Object value = doc.values().get(key);
      return value instanceof Number number ? number.longValue() : 0L;
    }
  }
}
