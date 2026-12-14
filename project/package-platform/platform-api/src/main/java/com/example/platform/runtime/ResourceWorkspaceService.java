package com.example.platform.runtime;

import com.example.platform.contract.WorkspaceApi;
import com.example.platform.contract.model.WorkspaceEntry;
import com.example.platform.provider.PackageHostApps;
import com.example.platform.provider.PackageNotFoundException;
import com.example.platform.provider.PackageValidationException;
import com.example.resource.api.storage.Storage;
import com.example.resource.contract.model.ResourceDocument;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/** Data Resource API-backed workspace file browsing (app package-host-workspaces). */
public class ResourceWorkspaceService implements WorkspaceApi {

  private final Storage storage;

  public ResourceWorkspaceService(Storage storage) {
    this.storage = storage;
  }

  @Override
  public List<WorkspaceEntry> list(String packageId, String version, String relativePath)
      throws IOException {
    String prefix = normalize(relativePath);
    if (prefix.contains("..")) throw new PackageValidationException("invalid workspace path");
    List<WorkspaceEntry> entries = new ArrayList<>();
    for (ResourceDocument doc : docs(packageId, version)) {
      String path = String.valueOf(doc.values().get("path"));
      if (!prefix.isEmpty() && !path.equals(prefix) && !path.startsWith(prefix + "/")) continue;
      if (path.equals(prefix)) continue;
      entries.add(toEntry(doc, path));
    }
    entries.sort((a, b) -> a.path().compareTo(b.path()));
    return entries;
  }

  @Override
  public Optional<WorkspaceEntry> stat(String packageId, String version, String relativePath)
      throws IOException {
    String path = normalize(relativePath);
    if (path.contains("..")) throw new PackageValidationException("invalid workspace path");
    for (ResourceDocument doc : docs(packageId, version)) {
      if (path.equals(String.valueOf(doc.values().get("path")))) {
        return Optional.of(toEntry(doc, path));
      }
    }
    return Optional.empty();
  }

  @Override
  public byte[] readFile(String packageId, String version, String relativePath)
      throws IOException {
    String path = normalize(relativePath);
    if (path.contains("..")) throw new PackageValidationException("invalid workspace path");
    for (ResourceDocument doc : docs(packageId, version)) {
      if (path.equals(String.valueOf(doc.values().get("path")))) {
        return storage.readFileContent(PackageHostApps.WORKSPACES, String.valueOf(doc.getId()))
            .orElseThrow(() -> new PackageNotFoundException("workspace file not found: " + path));
      }
    }
    throw new PackageNotFoundException("workspace file not found: " + path);
  }

  private List<ResourceDocument> docs(String packageId, String version) {
    List<ResourceDocument> docs = new ArrayList<>();
    for (ResourceDocument doc : storage.findAll(PackageHostApps.WORKSPACES, null)) {
      if (!"file".equals(doc.getType())) continue;
      if (!packageId.equals(String.valueOf(doc.values().get("packageId")))) continue;
      if (!version.equals(String.valueOf(doc.values().get("version")))) continue;
      docs.add(doc);
    }
    return docs;
  }

  private static WorkspaceEntry toEntry(ResourceDocument doc, String path) {
    Object size = doc.values().get("size");
    long length = size instanceof Number number ? number.longValue() : 0L;
    Object updated = doc.values().getOrDefault("updatedAt", "");
    return new WorkspaceEntry(path, false, length, String.valueOf(updated));
  }

  private static String normalize(String value) {
    String cleaned = value == null ? "" : value.replace('\\', '/');
    while (cleaned.startsWith("/")) cleaned = cleaned.substring(1);
    while (cleaned.endsWith("/")) cleaned = cleaned.substring(0, cleaned.length() - 1);
    return cleaned;
  }
}
