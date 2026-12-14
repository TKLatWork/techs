package com.example.common.resource;

import java.util.Map;
import java.util.Set;

/** Central registry enforcing module-owned Data Resource API app namespaces. */
public final class ResourceAppNamespaces {

  public static final String DATA_RESOURCE = "data-resource";
  public static final String PACKAGE_HOST = "package-host";
  public static final String API_INDEX = "api-index";

  private static final Map<String, Set<String>> OWNED_APPS = Map.of(
      PACKAGE_HOST, Set.of(
          "package-host-packages",
          "package-host-state",
          "package-host-files",
          "package-host-workspaces",
          "package-host-logs"),
      API_INDEX, Set.of(
          "api-index-items",
          "api-index-openapi",
          "api-index-guides"));

  private ResourceAppNamespaces() {}

  public static String ownedApp(String moduleId, String app) {
    String module = require(moduleId, "module id");
    String normalizedApp = require(app, "app name");
    if (!normalizedApp.startsWith(module + "-")) {
      throw new IllegalArgumentException(
          "Resource API app must use the module namespace prefix " + module + "-: " + normalizedApp);
    }
    Set<String> registered = OWNED_APPS.getOrDefault(module, Set.of());
    if (!registered.contains(normalizedApp)) {
      throw new IllegalArgumentException(
          "Unregistered Resource API app for module " + module + ": " + normalizedApp);
    }
    return normalizedApp;
  }

  public static boolean isOwned(String moduleId, String app) {
    try {
      ownedApp(moduleId, app);
      return true;
    } catch (IllegalArgumentException exception) {
      return false;
    }
  }

  public static Set<String> ownedApps(String moduleId) {
    String module = require(moduleId, "module id");
    return Set.copyOf(OWNED_APPS.getOrDefault(module, Set.of()));
  }

  public static String testApp(String moduleId, String label) {
    String module = require(moduleId, "module id");
    String suffix = require(label, "test app label");
    return "test-" + module + "-" + suffix;
  }

  private static String require(String value, String label) {
    if (value == null || value.isBlank()) {
      throw new IllegalArgumentException(label + " is required");
    }
    return value.trim();
  }
}
