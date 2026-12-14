/*
 * Contract: Package Contracts
 * File: RequestLogFilter
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Filter and pagination options for backend request log queries. */
public record RequestLogFilter(
    String version,
    Integer status,
    String method,
    String path,
    Integer page,
    Integer size) {}
