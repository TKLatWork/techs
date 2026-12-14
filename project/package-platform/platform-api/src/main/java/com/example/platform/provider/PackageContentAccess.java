package com.example.platform.provider;

import java.nio.file.Path;

/** Internal content access used by the host runtime for folder-backed packages. */
public interface PackageContentAccess {

  Path contentRoot(String packageId, String version);
}
