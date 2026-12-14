/*
 * Contract: Package Contracts
 * File: WorkspaceApi
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import com.example.platform.contract.model.WorkspaceEntry;
import java.io.IOException;
import java.util.List;
import java.util.Optional;

/** Read contract for package workspace directories. */
public interface WorkspaceApi {

  List<WorkspaceEntry> list(String packageId, String version, String relativePath)
      throws IOException;

  Optional<WorkspaceEntry> stat(String packageId, String version, String relativePath)
      throws IOException;

  byte[] readFile(String packageId, String version, String relativePath) throws IOException;
}
