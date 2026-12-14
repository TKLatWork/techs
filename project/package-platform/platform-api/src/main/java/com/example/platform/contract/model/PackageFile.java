/*
 * Contract: Package Contracts
 * File: PackageFile
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** A stored package file entry relative to the package content root. */
public record PackageFile(
    String path,
    boolean directory,
    long size) {}
