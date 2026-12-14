/*
 * Contract: API
 * File: ResourceFileApiTest (contract tests)
 * Spec: doc/spec-changes/data-resource/assets/modules-data.js#resource-rest-api
 * Version: 0.9.0
 * Change requires user approval.
 */
package com.example.resource.contract;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.common.resource.ResourceAppNamespaces;
import com.example.resource.support.ResourceApiTestBase;
import io.restassured.response.Response;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Resource File API contract")
class ResourceFileApiTest extends ResourceApiTestBase {

  private static String newApp() {
    return ResourceAppNamespaces.testApp(
        ResourceAppNamespaces.DATA_RESOURCE,
        "files-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8));
  }

  @Test
  @DisplayName("UC-17/UC-18 Upload, download, HEAD, metadata and list file")
  void uploadDownloadAndHeadFile() {
    String app = newApp();
    byte[] content = "hello raw file".getBytes(StandardCharsets.UTF_8);
    Response upload = given().port(port)
        .multiPart("file", "readme.txt", content, "text/plain")
        .formParam("id", "file-1")
        .formParam("path", "docs/readme.txt")
        .formParam("ownerId", "owner-1")
        .formParam("packageId", "pkg-1")
        .formParam("version", "1.0.0")
        .post("/data-resource/api/files/" + app);
    assertEquals(201, upload.statusCode());
    Map<String, Object> metadata = upload.jsonPath().getMap("$");
    assertEquals("file-1", metadata.get("id"));
    assertEquals(app, metadata.get("app"));
    assertEquals("file", metadata.get("type"));
    assertEquals("readme.txt", metadata.get("filename"));
    assertEquals("text/plain", metadata.get("mimeType"));
    assertEquals(content.length, ((Number) metadata.get("size")).intValue());
    assertTrue(String.valueOf(metadata.get("checksum")).startsWith("sha256:"));
    assertFalse(metadata.containsKey("content"));

    Response duplicate = given().port(port)
        .multiPart("file", "readme.txt", content, "text/plain")
        .formParam("id", "file-1")
        .post("/data-resource/api/files/" + app);
    assertEquals(409, duplicate.statusCode());

    Response download = get("/data-resource/api/files/" + app + "/file-1");
    assertEquals(200, download.statusCode());
    assertArrayEquals(content, download.asByteArray());
    assertTrue(download.contentType().startsWith("text/plain"));
    assertTrue(download.header("Content-Disposition").contains("readme.txt"));
    assertTrue(download.header("ETag").contains("sha256:"));

    Response head = given().port(port).head("/data-resource/api/files/" + app + "/file-1");
    assertEquals(200, head.statusCode());
    assertEquals(String.valueOf(content.length), head.header("Content-Length"));

    Response metadataResponse = get("/data-resource/api/" + app + "/file-1");
    assertEquals(200, metadataResponse.statusCode());
    Map<String, Object> stored = metadataResponse.jsonPath().getMap("$");
    assertEquals("file", stored.get("type"));
    assertEquals("docs/readme.txt", stored.get("path"));
    assertFalse(stored.containsKey("content"));

    Response list = get("/data-resource/api/" + app, Map.of("type", "file"));
    assertEquals(200, list.statusCode());
    List<Map<String, Object>> docs = list.jsonPath().getList("$");
    assertTrue(docs.stream().anyMatch(doc -> "file-1".equals(doc.get("id"))));

    Response empty = given().port(port)
        .multiPart("file", "empty.txt", new byte[0], "text/plain")
        .formParam("id", "empty")
        .post("/data-resource/api/files/" + app);
    assertEquals(400, empty.statusCode());
    assertEquals(404, get("/data-resource/api/files/" + app + "/missing").statusCode());
    assertEquals(404, given().port(port).head("/data-resource/api/files/" + app + "/missing").statusCode());
  }

  @Test
  @DisplayName("UC-19 Replace and delete file with metadata/blob consistency")
  void replaceAndDeleteFile() {
    String app = newApp();
    byte[] first = "first content".getBytes(StandardCharsets.UTF_8);
    byte[] second = "second content changed".getBytes(StandardCharsets.UTF_8);
    Response upload = given().port(port)
        .multiPart("file", "a.txt", first, "text/plain")
        .formParam("id", "file-2")
        .post("/data-resource/api/files/" + app);
    assertEquals(201, upload.statusCode());
    Map<String, Object> created = upload.jsonPath().getMap("$");
    String createdAt = String.valueOf(created.get("createdAt"));
    String firstChecksum = String.valueOf(created.get("checksum"));

    Response replaced = given().port(port)
        .multiPart("file", "b.md", second, "text/markdown")
        .put("/data-resource/api/files/" + app + "/file-2");
    assertEquals(200, replaced.statusCode());
    Map<String, Object> updated = replaced.jsonPath().getMap("$");
    assertEquals("b.md", updated.get("filename"));
    assertEquals("text/markdown", updated.get("mimeType"));
    assertEquals(second.length, ((Number) updated.get("size")).intValue());
    assertEquals(createdAt, updated.get("createdAt"));
    assertNotEquals(firstChecksum, updated.get("checksum"));

    Response download = get("/data-resource/api/files/" + app + "/file-2");
    assertEquals(200, download.statusCode());
    assertArrayEquals(second, download.asByteArray());

    Response delete = given().port(port).delete("/data-resource/api/" + app + "/file-2");
    assertEquals(204, delete.statusCode());
    assertEquals(404, get("/data-resource/api/files/" + app + "/file-2").statusCode());
    assertEquals(404, get("/data-resource/api/" + app + "/file-2").statusCode());
    assertEquals(404, given().port(port)
        .multiPart("file", "c.txt", first, "text/plain")
        .put("/data-resource/api/files/" + app + "/missing").statusCode());
  }
}
