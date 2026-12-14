/*
 * Contract: Observability API
 * File: PackageObservabilityContractTest (contract tests)
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-observability
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.support.PlatformApiTestBase;
import com.example.platform.support.TestGroovyScripts;
import io.restassured.response.Response;
import java.nio.file.Files;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Package Observability contract")
class PackageObservabilityContractTest extends PlatformApiTestBase {

  private String id;

  @BeforeEach
  void prepareGroovyPackage() throws Exception {
    id = newId("obs");
    assertEquals(201, submitGroovy(id, "1.0.0", TestGroovyScripts.HANDLE_SCRIPT).statusCode());
    loadVersion(id, "1.0.0");
    assertEquals(200, given().port(port).queryParam("name", "ada")
        .get("/p/" + id + "/ping").statusCode());
  }

  @Test
  @DisplayName("UC-16 List request logs")
  void uc16ListRequestLogs() throws Exception {
    Response response = get("/api/packages/" + id + "/logs", Map.of("version", "1.0.0"));
    assertEquals(200, response.statusCode());
    List<Map<String, Object>> logs = jsonList(response);
    Map<String, Object> entry = logs.stream()
        .filter(item -> "/ping".equals(item.get("path")))
        .findFirst()
        .orElseThrow();
    assertEquals("GET", entry.get("method"));
    assertEquals(200, ((Number) entry.get("status")).intValue());
    assertNotNull(entry.get("requestId"));
  }

  @Test
  @DisplayName("UC-17 View request detail and log lines")
  void uc17ViewRequestDetailAndLogLines() throws Exception {
    List<Map<String, Object>> logs = jsonList(
        get("/api/packages/" + id + "/logs", Map.of("version", "1.0.0")));
    String requestId = logs.stream()
        .filter(item -> "/ping".equals(item.get("path")))
        .map(item -> String.valueOf(item.get("requestId")))
        .findFirst()
        .orElseThrow();

    Response detail = get("/api/packages/" + id + "/logs/" + requestId);
    assertEquals(200, detail.statusCode());
    Map<String, Object> entry = jsonMap(detail);
    assertEquals(requestId, entry.get("requestId"));
    String text = detail.asString();
    assertTrue(text.contains("marker-log-line"));
  }

  @Test
  @DisplayName("UC-18 Browse workspace files")
  void uc18BrowseWorkspaceFiles() throws Exception {
    Response response = get("/api/packages/" + id + "/workspace",
        Map.of("version", "1.0.0", "path", "data"));
    assertEquals(200, response.statusCode());
    List<Map<String, Object>> entries = jsonList(response);
    assertTrue(entries.stream().anyMatch(item ->
        String.valueOf(item.get("path")).endsWith("data/current.json")));
  }

  @Test
  @DisplayName("UC-19 Preview workspace file")
  void uc19PreviewWorkspaceFile() throws Exception {
    Response file = get("/api/packages/" + id + "/workspace/file",
        Map.of("version", "1.0.0", "path", "data/current.json"));
    assertEquals(200, file.statusCode());
    assertTrue(file.asString().contains("/ping"));

    Response traversal = get("/api/packages/" + id + "/workspace/file",
        Map.of("version", "1.0.0", "path", "../secret.txt"));
    assertEquals(400, traversal.statusCode());
  }

  @Test
  @DisplayName("UC-20 Read and write workspace from Groovy request")
  void uc20WorkspaceFromGroovyRequest() throws Exception {
    List<Map<String, Object>> workspaceDocs = jsonList(
        get("/data-resource/api/package-host-workspaces"));
    Map<String, Object> workspaceDoc = workspaceDocs.stream()
        .filter(doc -> id.equals(doc.get("packageId"))
            && "1.0.0".equals(doc.get("version"))
            && "data/current.json".equals(doc.get("path")))
        .findFirst()
        .orElseThrow();
    Response download = get("/data-resource/api/files/package-host-workspaces/"
        + String.valueOf(workspaceDoc.get("id")));
    assertEquals(200, download.statusCode());
    assertEquals("{\"path\":\"/ping\"}", download.asString());

    List<Map<String, Object>> logDocs = jsonList(get("/data-resource/api/package-host-logs"));
    assertTrue(logDocs.stream().anyMatch(doc -> id.equals(doc.get("packageId"))
        && "/ping".equals(doc.get("path"))
        && "request-log".equals(doc.get("type"))));
  }
}
