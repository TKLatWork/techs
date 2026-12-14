/*
 * Contract: Package Contracts
 * File: NewPackageRequest
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.2.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Request body for creating a new package directly from editor source. */
public record NewPackageRequest(
    String id,
    String name,
    String version,
    String type,
    String content) {}
