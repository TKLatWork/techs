/*
 * Contract: Package Contracts
 * File: SwitchVersionRequest
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Request body for switching a package's active version. */
public record SwitchVersionRequest(String version) {}
