package com.example.platform.runtime;

import com.example.platform.contract.PackageProvider;
import com.example.platform.contract.model.PackageDetail;
import com.example.platform.contract.model.PackageManifest;
import com.example.platform.contract.model.PackageState;
import com.example.platform.contract.model.PackageSummary;
import com.example.platform.contract.model.PackageVersion;
import com.example.platform.contract.model.SwitchVersionRequest;
import com.example.platform.provider.PackageCatalog;
import com.example.platform.provider.PackageConflictException;
import com.example.platform.provider.PackageNotFoundException;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

/** Registry-backed package lifecycle operations. */
public class PackageLifecycleService {

  private final PackageProvider provider;
  private final PackageCatalog catalog;
  private final PackageRegistry registry;

  public PackageLifecycleService(
      PackageProvider provider, PackageCatalog catalog, PackageRegistry registry) {
    this.provider = provider;
    this.catalog = catalog;
    this.registry = registry;
  }

  public List<PackageSummary> listPackages() throws IOException {
    return listPackages(null);
  }

  public List<PackageSummary> listPackages(String query) throws IOException {
    String needle = query == null ? "" : query.trim().toLowerCase();
    List<PackageSummary> result = new ArrayList<>();
    for (String packageId : catalog.packageIds()) {
      List<PackageVersion> versions = versions(packageId);
      if (versions.isEmpty()) continue;
      PackageManifest manifest = catalog.manifest(packageId, versions.get(0).version());
      if (!needle.isEmpty()
          && !packageId.toLowerCase().contains(needle)
          && !manifest.name().toLowerCase().contains(needle)) {
        continue;
      }
      result.add(new PackageSummary(
          packageId,
          manifest.name(),
          manifest.type(),
          registry.activeVersion(packageId),
          versions.size()));
    }
    return result;
  }

  public PackageDetail detail(String packageId) throws IOException {
    List<PackageVersion> versions = versions(packageId);
    if (versions.isEmpty()) {
      throw new PackageNotFoundException("package not found: " + packageId);
    }
    PackageManifest manifest = catalog.manifest(packageId, versions.get(0).version());
    return new PackageDetail(
        packageId,
        manifest.name(),
        registry.activeVersion(packageId),
        versions,
        "/p/" + packageId + "/");
  }

  public List<PackageVersion> versions(String packageId) throws IOException {
    List<PackageVersion> decorated = new ArrayList<>();
    for (PackageVersion version : provider.versions(packageId)) {
      decorated.add(decorate(version));
    }
    return decorated;
  }

  public PackageVersion loadVersion(String packageId, String version) throws IOException {
    PackageVersion found = requireVersion(packageId, version);
    registry.activate(packageId, version);
    return decorate(found);
  }

  public void unloadPackage(String packageId) throws IOException {
    if (catalog.packageIds().stream().noneMatch(packageId::equals)) {
      throw new PackageNotFoundException("package not found: " + packageId);
    }
    registry.unload(packageId);
  }

  public PackageVersion switchVersion(String packageId, SwitchVersionRequest request)
      throws IOException {
    if (request == null || request.version() == null || request.version().isBlank()) {
      throw new IllegalArgumentException("version is required");
    }
    PackageVersion found = requireVersion(packageId, request.version());
    registry.activate(packageId, request.version());
    return decorate(found);
  }

  public void deleteVersion(String packageId, String version) throws IOException {
    requireVersion(packageId, version);
    if (registry.isActive(packageId, version)) {
      throw new PackageConflictException("cannot delete active version: " + packageId + "@" + version);
    }
    if (!provider.remove(packageId, version)) {
      throw new PackageNotFoundException("package version not found: " + packageId + "@" + version);
    }
  }

  public void deletePackage(String packageId) throws IOException {
    if (catalog.packageIds().stream().noneMatch(packageId::equals)) {
      throw new PackageNotFoundException("package not found: " + packageId);
    }
    if (registry.activeVersion(packageId) != null) {
      throw new PackageConflictException("cannot delete active package: " + packageId);
    }
    for (PackageVersion version : provider.versions(packageId)) {
      provider.remove(packageId, version.version());
    }
  }

  public String activeVersion(String packageId) {
    return registry.activeVersion(packageId);
  }

  private PackageVersion requireVersion(String packageId, String version) throws IOException {
    return provider.find(packageId, version)
        .orElseThrow(() -> new PackageNotFoundException(
            "package version not found: " + packageId + "@" + version));
  }

  private PackageVersion decorate(PackageVersion version) {
    boolean active = registry.isActive(version.id(), version.version());
    PackageState state;
    if (active) state = PackageState.LOADED;
    else if (registry.isUnloaded(version.id(), version.version())) state = PackageState.UNLOADED;
    else state = version.state();
    return new PackageVersion(version.id(), version.version(), version.type(), state, active);
  }
}
