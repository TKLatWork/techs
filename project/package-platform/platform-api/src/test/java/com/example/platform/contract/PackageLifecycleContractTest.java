/*
 * Contract: Package Lifecycle
 * File: PackageLifecycleContractTest (contract tests)
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-lifecycle
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.support.PlatformApiTestBase;
import io.restassured.response.Response;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Package Lifecycle contract")
class PackageLifecycleContractTest extends PlatformApiTestBase {

  @Test
  @DisplayName("UC-3 Load package")
  void uc3LoadPackage() throws Exception {
    String id = newId("load");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>load</h1>").statusCode());

    Response loaded = post("/api/packages/" + id + "/versions/1.0.0/load");
    assertEquals(200, loaded.statusCode());

    Map<String, Object> detail = jsonMap(get("/api/packages/" + id));
    assertEquals("1.0.0", detail.get("activeVersion"));
    List<Map<String, Object>> versions = (List<Map<String, Object>>) detail.get("versions");
    Map<String, Object> version = versions.get(0);
    assertTrue("loaded".equalsIgnoreCase(String.valueOf(version.get("state"))));
    assertEquals(Boolean.TRUE, version.get("active"));

    assertEquals(404, post("/api/packages/" + id + "/versions/9.9.9/load").statusCode());
  }

  @Test
  @DisplayName("UC-4 Unload package")
  void uc4UnloadPackage() throws Exception {
    String id = newId("unload");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>unload</h1>").statusCode());
    loadVersion(id, "1.0.0");

    Response unloaded = post("/api/packages/" + id + "/unload");
    assertEquals(204, unloaded.statusCode());

    Map<String, Object> detail = jsonMap(get("/api/packages/" + id));
    assertNull(detail.get("activeVersion"));
    List<Map<String, Object>> versions = (List<Map<String, Object>>) detail.get("versions");
    assertTrue("unloaded".equalsIgnoreCase(String.valueOf(versions.get(0).get("state"))));
  }

  @Test
  @DisplayName("UC-5 Switch active version")
  void uc5SwitchActiveVersion() throws Exception {
    String id = newId("switch");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>one</h1>").statusCode());
    assertEquals(201, submitStatic(id, "1.1.0", "<h1>two</h1>").statusCode());
    loadVersion(id, "1.0.0");

    Response switched = postJson("/api/packages/" + id + "/switch", Map.of("version", "1.1.0"));
    assertEquals(200, switched.statusCode());
    assertEquals("1.1.0", jsonMap(get("/api/packages/" + id)).get("activeVersion"));

    Response failed = postJson("/api/packages/" + id + "/switch", Map.of("version", "9.9.9"));
    assertEquals(404, failed.statusCode());
    assertEquals("1.1.0", jsonMap(get("/api/packages/" + id)).get("activeVersion"));
  }
}
