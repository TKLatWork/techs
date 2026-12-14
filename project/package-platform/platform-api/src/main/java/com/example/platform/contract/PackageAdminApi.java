/*
 * Contract: Package Contracts
 * File: PackageAdminApi
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import com.example.platform.contract.model.PackageDetail;
import com.example.platform.contract.model.PackageSummary;
import com.example.platform.contract.model.PackageVersion;
import com.example.platform.contract.model.SwitchVersionRequest;
import java.io.IOException;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

/** Management API for submitted packages, versions, and active-version lifecycle. */
public interface PackageAdminApi {

  List<PackageSummary> listPackages() throws IOException;

  PackageDetail getPackage(String packageId) throws IOException;

  PackageVersion submitPackage(MultipartFile archive) throws IOException;

  List<PackageVersion> listVersions(String packageId) throws IOException;

  PackageVersion loadVersion(String packageId, String version) throws IOException;

  void unloadPackage(String packageId) throws IOException;

  PackageVersion switchVersion(String packageId, SwitchVersionRequest request) throws IOException;

  void deleteVersion(String packageId, String version) throws IOException;
}
