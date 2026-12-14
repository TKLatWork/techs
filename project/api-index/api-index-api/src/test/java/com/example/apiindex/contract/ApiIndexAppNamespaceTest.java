package com.example.apiindex.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.apiindex.store.ResourceApiItemStore;
import com.example.common.resource.ResourceAppNamespaces;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("API Index app namespace policy")
class ApiIndexAppNamespaceTest {

  @Test
  @DisplayName("All API Index app constants are owned by the api-index namespace")
  void allAppConstantsUseOwnedNamespace() throws Exception {
    Set<String> actual = new HashSet<>();
    for (Field field : ResourceApiItemStore.class.getDeclaredFields()) {
      if (!Modifier.isStatic(field.getModifiers()) || field.getType() != String.class) continue;
      if ("MODULE".equals(field.getName())) {
        assertEquals(ResourceAppNamespaces.API_INDEX, field.get(null));
        continue;
      }
      if (!field.getName().endsWith("_APP")) continue;
      actual.add(String.valueOf(field.get(null)));
    }
    assertEquals(ResourceAppNamespaces.ownedApps(ResourceAppNamespaces.API_INDEX), actual);
    for (String app : actual) {
      assertTrue(app.startsWith("api-index-"));
      assertTrue(ResourceAppNamespaces.isOwned(ResourceAppNamespaces.API_INDEX, app));
    }
  }

  @Test
  @DisplayName("Foreign module apps are rejected")
  void rejectsForeignApps() {
    assertThrows(IllegalArgumentException.class,
        () -> ResourceAppNamespaces.ownedApp(ResourceAppNamespaces.API_INDEX, "package-host-logs"));
  }
}
