/*
 * Contract: Package Contracts
 * File: RequestLogEntry
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

import java.util.List;

/** One backend package request log record. */
public record RequestLogEntry(
    String requestId,
    String packageId,
    String version,
    String method,
    String path,
    int status,
    long durationMs,
    String timestamp,
    String error,
    List<String> logLines) {}
