/*
 * Contract: Package Contracts
 * File: HostResponse
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

import java.util.List;
import java.util.Map;

/** Response returned by a static or Groovy hosted package. */
public record HostResponse(
    int status,
    Map<String, List<String>> headers,
    byte[] body) {}
