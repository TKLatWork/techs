/*
 * Contract: Package Admin API
 * File: PackageEntryFileContractTest (contract tests)
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#platform-admin-api
 * Version: 0.2.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.support.PlatformApiTestBase;
import com.example.platform.support.TestGroovyScripts;
import io.restassured.response.Response;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Package management and entry file contract")
class PackageEntryFileContractTest extends PlatformApiTestBase {

  @Test
  @DisplayName("UC-24 Query and delete existing packages")
  void uc24QueryAndDeletePackages() throws Exception {
    String first = newId("query-a");
    String second = newId("query-b");
    assertEquals(201, submitStatic(first, "1.0.0", "<h1>a</h1>").statusCode());
    assertEquals(201, submitStatic(second, "1.0.0", "<h1>b</h1>").statusCode());

    Response filtered = get("/api/packages", Map.of("q", first));
    assertEquals(200, filtered.statusCode());
    List<Map<String, Object>> results = jsonList(filtered);
    assertTrue(results.stream().anyMatch(item -> first.equals(item.get("id"))));
    assertFalse(results.stream().anyMatch(item -> second.equals(item.get("id"))));

    loadVersion(first, "1.0.0");
    assertEquals(409, delete("/api/packages/" + first).statusCode());
    assertEquals(204, post("/api/packages/" + first + "/unload").statusCode());
    assertEquals(204, delete("/api/packages/" + first).statusCode());
    assertEquals(404, get("/api/packages/" + first).statusCode());
    assertEquals(404, delete("/api/packages/" + newId("missing")).statusCode());
  }

  @Test
  @DisplayName("UC-25 Edit static entry file and serve updated content")
  void uc25EditStaticEntryFile() throws Exception {
    String id = newId("edit-static");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>old static</h1>").statusCode());
    loadVersion(id, "1.0.0");

    Response entry = get("/api/packages/" + id + "/versions/1.0.0/entry");
    assertEquals(200, entry.statusCode());
    Map<String, Object> entryBody = jsonMap(entry);
    assertEquals("index.html", entryBody.get("path"));
    assertEquals("static", String.valueOf(entryBody.get("type")).toLowerCase());
    assertTrue(String.valueOf(entryBody.get("content")).contains("old static"));

    Response updated = putJson(
        "/api/packages/" + id + "/versions/1.0.0/entry",
        Map.of("content", "<h1>new static</h1>"));
    assertEquals(200, updated.statusCode());
    assertTrue(String.valueOf(jsonMap(updated).get("content")).contains("new static"));

    Response hosted = get("/p/" + id + "/");
    assertEquals(200, hosted.statusCode());
    assertTrue(hosted.asString().contains("new static"));

    Response reread = get("/api/packages/" + id + "/versions/1.0.0/entry");
    assertEquals(200, reread.statusCode());
    assertTrue(String.valueOf(jsonMap(reread).get("content")).contains("new static"));
  }

  @Test
  @DisplayName("UC-25 Edit Groovy entry file, reject syntax errors, invalidate cache")
  void uc25EditGroovyEntryFile() throws Exception {
    String id = newId("edit-groovy");
    assertEquals(201, submitGroovy(id, "1.0.0", TestGroovyScripts.HANDLE_SCRIPT).statusCode());
    loadVersion(id, "1.0.0");

    Response entry = get("/api/packages/" + id + "/versions/1.0.0/entry");
    assertEquals(200, entry.statusCode());
    Map<String, Object> entryBody = jsonMap(entry);
    assertEquals("main.groovy", entryBody.get("path"));
    assertEquals("groovy", String.valueOf(entryBody.get("type")).toLowerCase());
    assertTrue(String.valueOf(entryBody.get("content")).contains("marker-log-line"));

    Response invalid = putJson(
        "/api/packages/" + id + "/versions/1.0.0/entry",
        Map.of("content", "import org.slf4j.Logger\nMap handle(Map request, File workspace, Logger log) { if ("));
    assertEquals(400, invalid.statusCode());

    Response unchanged = get("/api/packages/" + id + "/versions/1.0.0/entry");
    assertEquals(200, unchanged.statusCode());
    assertTrue(String.valueOf(jsonMap(unchanged).get("content")).contains("marker-log-line"));

    String updatedScript = TestGroovyScripts.HANDLE_SCRIPT.replace(
        "method: request.method,",
        "method: request.method,\n            edited: true,");
    Response updated = putJson(
        "/api/packages/" + id + "/versions/1.0.0/entry",
        Map.of("content", updatedScript));
    assertEquals(200, updated.statusCode());

    Response hosted = get("/p/" + id + "/after-edit");
    assertEquals(200, hosted.statusCode());
    assertTrue(hosted.asString().contains("edited"));
  }

  @Test
  @DisplayName("UC-26 Create package from editor source")
  void uc26CreatePackageFromEditor() throws Exception {
    String staticId = newId("editor-static");
    Response createdStatic = postJson("/api/packages/from-editor", Map.of(
        "id", staticId,
        "name", "Editor Static",
        "version", "1.0.0",
        "type", "static",
        "content", "<h1>created by editor</h1>"));
    assertEquals(201, createdStatic.statusCode());
    assertEquals(200, get("/api/packages/" + staticId).statusCode());
    Response entry = get("/api/packages/" + staticId + "/versions/1.0.0/entry");
    assertEquals(200, entry.statusCode());
    assertEquals("<h1>created by editor</h1>", jsonMap(entry).get("content"));
    assertEquals(409, postJson("/api/packages/from-editor", Map.of(
        "id", staticId,
        "name", "Editor Static",
        "version", "1.0.0",
        "type", "static",
        "content", "<h1>duplicate</h1>")).statusCode());
    loadVersion(staticId, "1.0.0");
    assertTrue(get("/p/" + staticId + "/").asString().contains("created by editor"));

    String groovyId = newId("editor-groovy");
    assertEquals(400, postJson("/api/packages/from-editor", Map.of(
        "id", groovyId,
        "name", "Editor Groovy",
        "version", "1.0.0",
        "type", "groovy",
        "content", "Map handle( {")).statusCode());
    Response createdGroovy = postJson("/api/packages/from-editor", Map.of(
        "id", groovyId,
        "name", "Editor Groovy",
        "version", "1.0.0",
        "type", "groovy",
        "content", TestGroovyScripts.HANDLE_SCRIPT));
    assertEquals(201, createdGroovy.statusCode());
    loadVersion(groovyId, "1.0.0");
    Response hosted = get("/p/" + groovyId + "/editor-path");
    assertEquals(200, hosted.statusCode());
    assertTrue(hosted.asString().contains("/editor-path"));
  }
}
