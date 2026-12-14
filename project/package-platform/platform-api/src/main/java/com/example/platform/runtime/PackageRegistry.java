package com.example.platform.runtime;

import com.example.platform.provider.PackageHostApps;
import com.example.resource.api.storage.Storage;
import com.example.resource.contract.model.ResourceDocument;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Registry of active versions persisted in Data Resource API app package-host-state. */
public class PackageRegistry {

  private final Storage storage;
  private final Map<String, String> activeVersions = new ConcurrentHashMap<>();
  private final Map<String, java.util.Set<String>> unloadedByPackage = new ConcurrentHashMap<>();

  public PackageRegistry(Storage storage) {
    this.storage = storage;
    load();
  }

  private void load() {
    for (ResourceDocument doc : storage.findAll(PackageHostApps.STATE, null)) {
      if (!"package-state".equals(doc.getType())) continue;
      String packageId = String.valueOf(doc.values().getOrDefault("packageId", doc.getId()));
      Object active = doc.values().get("activeVersion");
      if (active != null && !String.valueOf(active).isBlank()) {
        activeVersions.put(packageId, String.valueOf(active));
      }
      Object unloaded = doc.values().get("unloadedVersions");
      java.util.Set<String> set = ConcurrentHashMap.newKeySet();
      if (unloaded instanceof List<?> list) {
        for (Object item : list) set.add(String.valueOf(item));
      }
      if (!set.isEmpty()) unloadedByPackage.put(packageId, set);
    }
  }

  public String activeVersion(String packageId) {
    return activeVersions.get(packageId);
  }

  public synchronized void activate(String packageId, String version) {
    activeVersions.put(packageId, version);
    java.util.Set<String> unloaded = unloadedByPackage.computeIfAbsent(packageId, k -> ConcurrentHashMap.newKeySet());
    unloaded.remove(version);
    persist(packageId);
  }

  public synchronized void unload(String packageId) {
    String previous = activeVersions.remove(packageId);
    if (previous != null) {
      unloadedByPackage.computeIfAbsent(packageId, k -> ConcurrentHashMap.newKeySet()).add(previous);
    }
    persist(packageId);
  }

  public boolean isActive(String packageId, String version) {
    return version != null && version.equals(activeVersions.get(packageId));
  }

  public boolean isUnloaded(String packageId, String version) {
    java.util.Set<String> set = unloadedByPackage.get(packageId);
    return set != null && set.contains(version);
  }

  private void persist(String packageId) {
    ResourceDocument doc = new ResourceDocument(packageId, null);
    doc.setType("package-state");
    doc.setValue("packageId", packageId);
    String active = activeVersions.get(packageId);
    if (active != null) doc.setValue("activeVersion", active);
    java.util.Set<String> unloaded = unloadedByPackage.get(packageId);
    if (unloaded != null && !unloaded.isEmpty()) doc.setValue("unloadedVersions", new ArrayList<>(unloaded));
    if (storage.findById(PackageHostApps.STATE, packageId).isPresent()) {
      storage.update(PackageHostApps.STATE, packageId, doc);
    } else {
      storage.create(PackageHostApps.STATE, doc);
    }
  }
}
