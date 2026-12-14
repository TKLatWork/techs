package com.example.platform.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.common.resource.ResourceAppNamespaces;
import com.example.platform.provider.PackageHostApps;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Package host app namespace policy")
class PackageHostAppNamespaceTest {

  @Test
  @DisplayName("All PackageHostApps constants are owned by the package-host namespace")
  void allConstantsUseOwnedNamespace() throws Exception {
    Set<String> actual = new HashSet<>();
    for (Field field : PackageHostApps.class.getDeclaredFields()) {
      if (!Modifier.isStatic(field.getModifiers()) || field.getType() != String.class) continue;
      if ("MODULE".equals(field.getName())) {
        assertEquals(ResourceAppNamespaces.PACKAGE_HOST, field.get(null));
        continue;
      }
      actual.add(String.valueOf(field.get(null)));
    }
    assertEquals(ResourceAppNamespaces.ownedApps(ResourceAppNamespaces.PACKAGE_HOST), actual);
    for (String app : actual) {
      assertTrue(app.startsWith("package-host-"));
      assertTrue(ResourceAppNamespaces.isOwned(ResourceAppNamespaces.PACKAGE_HOST, app));
    }
  }

  @Test
  @DisplayName("Foreign module apps are rejected")
  void rejectsForeignApps() {
    assertThrows(IllegalArgumentException.class,
        () -> ResourceAppNamespaces.ownedApp(ResourceAppNamespaces.PACKAGE_HOST, "api-index-items"));
  }
}
