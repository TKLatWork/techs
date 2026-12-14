/*
 * Contract: Package Contracts
 * File: PackageSummary
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Package list item with active version and version count. */
public record PackageSummary(
    String id,
    String name,
    PackageType type,
    String activeVersion,
    int versions) {}
