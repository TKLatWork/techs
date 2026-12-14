/*
 * Contract: Package Contracts
 * File: PackageAdminApi
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.2.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import com.example.platform.contract.model.EntryFile;
import com.example.platform.contract.model.EntryUpdateRequest;
import com.example.platform.contract.model.NewPackageRequest;
import com.example.platform.contract.model.PackageDetail;
import com.example.platform.contract.model.PackageSummary;
import com.example.platform.contract.model.PackageVersion;
import com.example.platform.contract.model.SwitchVersionRequest;
import java.io.IOException;
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

/** Management API for submitted packages, versions, and active-version lifecycle. */
public interface PackageAdminApi {

  List<PackageSummary> listPackages(String query) throws IOException;

  default List<PackageSummary> listPackages() throws IOException {
    return listPackages(null);
  }

  PackageDetail getPackage(String packageId) throws IOException;

  PackageVersion submitPackage(MultipartFile archive) throws IOException;

  List<PackageVersion> listVersions(String packageId) throws IOException;

  PackageVersion loadVersion(String packageId, String version) throws IOException;

  void unloadPackage(String packageId) throws IOException;

  PackageVersion switchVersion(String packageId, SwitchVersionRequest request) throws IOException;

  void deleteVersion(String packageId, String version) throws IOException;

  void deletePackage(String packageId) throws IOException;

  EntryFile readEntry(String packageId, String version) throws IOException;

  EntryFile updateEntry(String packageId, String version, EntryUpdateRequest request)
      throws IOException;

  PackageVersion createFromEditor(NewPackageRequest request) throws IOException;
}
