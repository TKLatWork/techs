/*
 * Contract: Package Contracts
 * File: PackageDetail
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

import java.util.List;

/** Package detail with active version, stored versions, and host URL. */
public record PackageDetail(
    String id,
    String name,
    String activeVersion,
    List<PackageVersion> versions,
    String hostUrl) {}
