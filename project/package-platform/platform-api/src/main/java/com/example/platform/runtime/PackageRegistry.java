package com.example.platform.runtime;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** In-memory registry of active package versions and unloaded state. */
public class PackageRegistry {

  private final Map<String, String> activeVersions = new ConcurrentHashMap<>();
  private final Set<String> unloadedVersions = ConcurrentHashMap.newKeySet();

  public String activeVersion(String packageId) {
    return activeVersions.get(packageId);
  }

  public synchronized void activate(String packageId, String version) {
    activeVersions.put(packageId, version);
    unloadedVersions.remove(key(packageId, version));
  }

  public synchronized void unload(String packageId) {
    String previous = activeVersions.remove(packageId);
    if (previous != null) {
      unloadedVersions.add(key(packageId, previous));
    }
  }

  public boolean isActive(String packageId, String version) {
    return version != null && version.equals(activeVersions.get(packageId));
  }

  public boolean isUnloaded(String packageId, String version) {
    return unloadedVersions.contains(key(packageId, version));
  }

  private static String key(String packageId, String version) {
    return packageId + "@" + version;
  }
}
