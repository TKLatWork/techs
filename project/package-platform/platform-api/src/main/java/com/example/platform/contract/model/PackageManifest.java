/*
 * Contract: Package Contracts
 * File: PackageManifest
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Manifest at the ZIP root of every package. */
public record PackageManifest(
    String id,
    String name,
    String version,
    PackageType type,
    String entry) {}
