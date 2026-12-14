package com.example.resource.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.common.resource.ResourceAppNamespaces;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Resource app namespace policy")
class ResourceAppNamespaceTest {

  @Test
  @DisplayName("Registered production apps stay under their module namespace")
  void registeredAppsStayUnderModuleNamespace() {
    for (String app : ResourceAppNamespaces.ownedApps(ResourceAppNamespaces.PACKAGE_HOST)) {
      assertTrue(app.startsWith("package-host-"));
      assertTrue(ResourceAppNamespaces.isOwned(ResourceAppNamespaces.PACKAGE_HOST, app));
      assertFalse(ResourceAppNamespaces.isOwned(ResourceAppNamespaces.API_INDEX, app));
    }
    for (String app : ResourceAppNamespaces.ownedApps(ResourceAppNamespaces.API_INDEX)) {
      assertTrue(app.startsWith("api-index-"));
      assertTrue(ResourceAppNamespaces.isOwned(ResourceAppNamespaces.API_INDEX, app));
      assertFalse(ResourceAppNamespaces.isOwned(ResourceAppNamespaces.PACKAGE_HOST, app));
    }
    assertTrue(ResourceAppNamespaces.ownedApps(ResourceAppNamespaces.DATA_RESOURCE).isEmpty());
  }

  @Test
  @DisplayName("Unregistered and cross-module apps are rejected")
  void rejectsForeignApps() {
    assertThrows(IllegalArgumentException.class,
        () -> ResourceAppNamespaces.ownedApp(ResourceAppNamespaces.PACKAGE_HOST, "package-host-extra"));
    assertThrows(IllegalArgumentException.class,
        () -> ResourceAppNamespaces.ownedApp(ResourceAppNamespaces.API_INDEX, "package-host-logs"));
    assertThrows(IllegalArgumentException.class,
        () -> ResourceAppNamespaces.ownedApp(ResourceAppNamespaces.PACKAGE_HOST, "api-index-items"));
  }

  @Test
  @DisplayName("Test apps use the module test prefix")
  void testAppsUseModulePrefix() {
    String app = ResourceAppNamespaces.testApp(ResourceAppNamespaces.DATA_RESOURCE, "web-abc");
    assertEquals("test-data-resource-web-abc", app);
    assertTrue(app.startsWith("test-data-resource-"));
  }
}
