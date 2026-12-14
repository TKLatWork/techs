/*
 * Contract: Package Contracts
 * File: PackageState
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract.model;

/** Stored package version lifecycle states. */
public enum PackageState {
  STORED,
  LOADED,
  UNLOADED,
  ERROR
}
