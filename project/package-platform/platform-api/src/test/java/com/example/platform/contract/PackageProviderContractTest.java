/*
 * Contract: Package Provider
 * File: PackageProviderContractTest (contract tests)
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-provider
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.support.PlatformApiTestBase;
import io.restassured.response.Response;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Package Provider contract")
class PackageProviderContractTest extends PlatformApiTestBase {

  @Test
  @DisplayName("UC-7 Store validated package")
  void uc7StoreValidatedPackage() throws Exception {
    String id = newId("store");
    Response submitted = submitStatic(id, "1.0.0", "<h1>stored</h1>");
    assertEquals(201, submitted.statusCode());

    Response metadata = get("/data-resource/api/package-host-packages/" + id + "@1.0.0");
    assertEquals(200, metadata.statusCode());
    Map<String, Object> meta = jsonMap(metadata);
    assertEquals("package-version", meta.get("type"));
    assertEquals(id, meta.get("packageId"));
    assertEquals("1.0.0", meta.get("version"));
    assertEquals("index.html", meta.get("entry"));

    List<Map<String, Object>> files = jsonList(get("/data-resource/api/package-host-files"));
    assertTrue(files.stream().anyMatch(doc -> id.equals(doc.get("packageId"))
        && "1.0.0".equals(doc.get("version"))
        && "__package__.zip".equals(doc.get("path"))));
    assertTrue(files.stream().anyMatch(doc -> id.equals(doc.get("packageId"))
        && "1.0.0".equals(doc.get("version"))
        && "index.html".equals(doc.get("path"))
        && "file".equals(doc.get("type"))));
  }

  @Test
  @DisplayName("UC-8 List stored versions")
  void uc8ListStoredVersions() throws Exception {
    String id = newId("versions");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>one</h1>").statusCode());
    assertEquals(201, submitStatic(id, "1.1.0", "<h1>two</h1>").statusCode());

    Response response = get("/api/packages/" + id + "/versions");
    assertEquals(200, response.statusCode());
    List<String> versions = jsonList(response).stream()
        .map(item -> String.valueOf(item.get("version")))
        .toList();
    assertTrue(versions.contains("1.0.0"));
    assertTrue(versions.contains("1.1.0"));
  }

  @Test
  @DisplayName("UC-9 Read package files")
  void uc9ReadPackageFiles() throws Exception {
    String id = newId("read");
    String html = "<h1>file-content</h1>";
    assertEquals(201, submitStatic(id, "1.0.0", html).statusCode());

    List<Map<String, Object>> files = jsonList(get("/data-resource/api/package-host-files"));
    Map<String, Object> htmlDoc = files.stream()
        .filter(doc -> id.equals(doc.get("packageId"))
            && "1.0.0".equals(doc.get("version"))
            && "index.html".equals(doc.get("path")))
        .findFirst()
        .orElseThrow();
    Response download = get("/data-resource/api/files/package-host-files/"
        + String.valueOf(htmlDoc.get("id")));
    assertEquals(200, download.statusCode());
    assertEquals(html, download.asString());
  }

  @Test
  @DisplayName("UC-11 Remove stored version")
  void uc11RemoveStoredVersion() throws Exception {
    String id = newId("remove");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>one</h1>").statusCode());
    assertEquals(201, submitStatic(id, "1.1.0", "<h1>two</h1>").statusCode());

    Response removed = delete("/api/packages/" + id + "/versions/1.1.0");
    assertEquals(204, removed.statusCode());
    List<String> remaining = jsonList(get("/api/packages/" + id + "/versions")).stream()
        .map(item -> String.valueOf(item.get("version")))
        .toList();
    assertFalse(remaining.contains("1.1.0"));

    loadVersion(id, "1.0.0");
    assertEquals(409, delete("/api/packages/" + id + "/versions/1.0.0").statusCode());
  }
}
