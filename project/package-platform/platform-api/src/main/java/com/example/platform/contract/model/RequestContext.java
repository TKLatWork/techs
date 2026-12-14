/*
 * Contract: Package Contracts
 * File: RequestContext
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

import java.nio.file.Path;
import java.util.List;
import java.util.Map;

/** Request context supplied to a backend Groovy package. */
public record RequestContext(
    String requestId,
    String packageId,
    String version,
    String method,
    String path,
    Map<String, String> query,
    Map<String, List<String>> headers,
    String body,
    Path workspaceDir) {}
