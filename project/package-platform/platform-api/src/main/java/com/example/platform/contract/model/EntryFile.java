/*
 * Contract: Package Contracts
 * File: EntryFile
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.2.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Editable content of a package version's manifest entry file. */
public record EntryFile(
    String packageId,
    String version,
    String path,
    PackageType type,
    String content,
    String updatedAt) {}
