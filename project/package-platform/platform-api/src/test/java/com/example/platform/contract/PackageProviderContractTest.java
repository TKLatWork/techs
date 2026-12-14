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
import java.nio.file.Files;
import java.nio.file.Path;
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

    Path versionDir = DATA_DIR.resolve("packages").resolve(id).resolve("1.0.0");
    assertTrue(Files.isRegularFile(versionDir.resolve("manifest.json")));
    assertTrue(Files.isRegularFile(versionDir.resolve("package.zip")));
    assertTrue(Files.isRegularFile(versionDir.resolve("content/index.html")));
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

    Path extracted = DATA_DIR.resolve("packages").resolve(id).resolve("1.0.0")
        .resolve("content/index.html");
    assertEquals(html, Files.readString(extracted));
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
