package com.example.platform.provider;

import com.example.platform.contract.model.PackageManifest;
import java.io.IOException;
import java.util.List;

/** Internal package enumeration for folder-backed packages. */
public interface PackageCatalog {

  List<String> packageIds();

  PackageManifest manifest(String packageId, String version) throws IOException;
}
