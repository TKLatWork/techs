/*
 * Contract: Package Contracts
 * File: PackageVersion
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Stored package version and lifecycle state. */
public record PackageVersion(
    String id,
    String version,
    PackageType type,
    PackageState state,
    boolean active) {}
