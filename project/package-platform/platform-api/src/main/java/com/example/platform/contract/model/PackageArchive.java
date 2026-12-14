/*
 * Contract: Package Contracts
 * File: PackageArchive
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Submitted ZIP archive bytes and original filename. */
public record PackageArchive(
    String filename,
    byte[] content) {}
