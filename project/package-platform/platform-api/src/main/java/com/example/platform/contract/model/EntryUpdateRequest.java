/*
 * Contract: Package Contracts
 * File: EntryUpdateRequest
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.2.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Request body for updating a package version entry file. */
public record EntryUpdateRequest(String content) {}
