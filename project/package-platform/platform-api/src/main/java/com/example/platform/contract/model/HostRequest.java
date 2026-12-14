/*
 * Contract: Package Contracts
 * File: HostRequest
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

import java.util.List;
import java.util.Map;

/** Incoming request routed to a hosted package. */
public record HostRequest(
    String method,
    String rawPath,
    Map<String, String> query,
    Map<String, List<String>> headers,
    String body) {}
