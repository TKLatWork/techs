/*
 * Contract: Package Contracts
 * File: PackageProvider
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.2.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import com.example.platform.contract.model.EntryFile;
import com.example.platform.contract.model.NewPackageRequest;
import com.example.platform.contract.model.PackageArchive;
import com.example.platform.contract.model.PackageFile;
import com.example.platform.contract.model.PackageVersion;
import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

/** Port for package storage, version lookup, file access, and workspace roots. */
public interface PackageProvider {

  PackageVersion store(PackageArchive archive) throws IOException;

  List<PackageVersion> versions(String packageId) throws IOException;

  Optional<PackageVersion> find(String packageId, String version) throws IOException;

  List<PackageFile> readFiles(String packageId, String version) throws IOException;

  Optional<PackageFile> readFile(String packageId, String version, String relativePath)
      throws IOException;

  EntryFile readEntry(String packageId, String version) throws IOException;

  EntryFile updateEntry(String packageId, String version, String content) throws IOException;

  PackageVersion createFromEditor(NewPackageRequest request) throws IOException;

  Path workspaceRoot(String packageId, String version);

  boolean remove(String packageId, String version) throws IOException;
}
