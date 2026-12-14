/*
 * Contract: Package Contracts
 * File: WorkspaceEntry
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** One file or directory entry inside a package workspace. */
public record WorkspaceEntry(
    String path,
    boolean directory,
    long size,
    String modifiedAt) {}
