/*
 * Contract: Package Contracts
 * File: PackageAdminApiContractTest (contract tests)
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#platform-admin-api
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.support.PlatformApiTestBase;
import io.restassured.response.Response;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Package Admin API contract")
class PackageAdminApiContractTest extends PlatformApiTestBase {

  @Test
  @DisplayName("UC-1 List packages and versions")
  void uc1ListPackagesAndVersions() throws Exception {
    String id = newId("admin");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>v1</h1>").statusCode());

    Response list = get("/api/packages");
    assertEquals(200, list.statusCode());
    List<Map<String, Object>> packages = jsonList(list);
    assertTrue(packages.stream().anyMatch(item -> id.equals(item.get("id"))));

    Response versions = get("/api/packages/" + id + "/versions");
    assertEquals(200, versions.statusCode());
    List<Map<String, Object>> versionList = jsonList(versions);
    assertTrue(versionList.stream().anyMatch(item -> "1.0.0".equals(item.get("version"))));
  }

  @Test
  @DisplayName("UC-2 Submit ZIP package")
  void uc2SubmitZipPackage() throws Exception {
    String id = newId("submit");
    Response submitted = submitStatic(id, "1.0.0", "<h1>submitted</h1>");
    assertEquals(201, submitted.statusCode());
    Map<String, Object> body = jsonMap(submitted);
    assertEquals(id, body.get("id"));
    assertEquals("1.0.0", body.get("version"));
    assertEquals("static", String.valueOf(body.get("type")).toLowerCase());

    Response duplicate = submitStatic(id, "1.0.0", "<h1>duplicate</h1>");
    assertEquals(409, duplicate.statusCode());

    Response missingManifest = submitZip(id + "-bad.zip", rawZip(Map.of(
        "index.html", utf8("<h1>no manifest</h1>"))));
    assertEquals(400, missingManifest.statusCode());

    Response badType = submitZip(id + "-type.zip", zip(
        id + "-type", "Bad Type", "1.0.0", "binary", "index.html",
        Map.of("index.html", "<h1>x</h1>")));
    assertEquals(400, badType.statusCode());

    byte[] traversal = rawZip(Map.of(
        "manifest.json", utf8(manifestJson(id + "-trav", "Traversal", "1.0.0", "static", "index.html")),
        "../evil.txt", utf8("escape"),
        "index.html", utf8("<h1>x</h1>")));
    assertEquals(400, submitZip(id + "-trav.zip", traversal).statusCode());
  }

  @Test
  @DisplayName("UC-6 Inspect package metadata")
  void uc6InspectPackageMetadata() throws Exception {
    String id = newId("meta");
    assertEquals(201, submitStatic(id, "2.0.0", "<h1>meta</h1>").statusCode());

    Response response = get("/api/packages/" + id);
    assertEquals(200, response.statusCode());
    Map<String, Object> body = jsonMap(response);
    assertEquals(id, body.get("id"));
    assertNull(body.get("activeVersion"));
    assertNotNull(body.get("hostUrl"));
    assertTrue(String.valueOf(body.get("hostUrl")).contains("/p/" + id));
    List<?> versions = (List<?>) body.get("versions");
    assertNotNull(versions);
    assertEquals(1, versions.size());
  }
}
