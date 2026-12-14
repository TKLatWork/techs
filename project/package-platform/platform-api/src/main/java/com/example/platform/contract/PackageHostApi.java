/*
 * Contract: Package Contracts
 * File: PackageHostApi
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import com.example.platform.contract.model.HostRequest;
import com.example.platform.contract.model.HostResponse;
import java.io.IOException;

/** Request entry point for packages hosted under the package URL pattern. */
public interface PackageHostApi {

  HostResponse handle(HostRequest request) throws IOException;
}
