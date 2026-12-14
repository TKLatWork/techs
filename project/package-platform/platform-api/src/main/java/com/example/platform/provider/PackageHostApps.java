package com.example.platform.provider;

import com.example.common.resource.ResourceAppNamespaces;

public final class PackageHostApps {
  public static final String MODULE = ResourceAppNamespaces.PACKAGE_HOST;
  public static final String PACKAGES = ResourceAppNamespaces.ownedApp(MODULE, "package-host-packages");
  public static final String STATE = ResourceAppNamespaces.ownedApp(MODULE, "package-host-state");
  public static final String FILES = ResourceAppNamespaces.ownedApp(MODULE, "package-host-files");
  public static final String WORKSPACES =
      ResourceAppNamespaces.ownedApp(MODULE, "package-host-workspaces");
  public static final String LOGS = ResourceAppNamespaces.ownedApp(MODULE, "package-host-logs");

  private PackageHostApps() {}
}
