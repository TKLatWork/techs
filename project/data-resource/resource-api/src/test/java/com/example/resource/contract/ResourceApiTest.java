/*
 * Contract: API
 * File: ResourceApiTest (contract tests)
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.8.0
 * Change requires user approval.
 */
package com.example.resource.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.common.resource.ResourceAppNamespaces;
import com.example.resource.support.ResourceApiTestBase;
import io.restassured.response.Response;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Resource API contract")
class ResourceApiTest extends ResourceApiTestBase {

  private static final String TEST_APP =
      ResourceAppNamespaces.testApp(ResourceAppNamespaces.DATA_RESOURCE, "api");
  private static final String ID_PREFIX =
      UUID.randomUUID().toString().replace("-", "").substring(0, 8);

  @BeforeEach
  void resetAndSeed() throws Exception {
    storage.clear();
    for (int index = 0; index < 5; index++) {
      Response created = post("/data-resource/api/" + TEST_APP, Map.of(
          "id", id(index),
          "type", index % 2 == 0 ? "note" : "task",
          "title", "t" + index,
          "tag", index % 2 == 0 ? "even" : "odd"));
      assertEquals(201, created.statusCode());
    }
  }

  @Test
  @DisplayName("UC-1 List apps")
  void uc1ListApps() throws Exception {
    Response response = get("/data-resource/api");
    assertEquals(200, response.statusCode());
    assertEquals(List.of(TEST_APP), mapper.readValue(response.asString(), List.class));
  }

  @Test
  @DisplayName("UC-2 List documents")
  void uc2ListDocuments() throws Exception {
    Response all = get("/data-resource/api/" + TEST_APP);
    assertEquals(200, all.statusCode());
    assertEquals(5, mapper.readValue(all.asString(), List.class).size());

    Response filtered = get("/data-resource/api/" + TEST_APP, Map.of("type", "note"));
    assertEquals(200, filtered.statusCode());
    assertEquals(3, mapper.readValue(filtered.asString(), List.class).size());

    Response sorted = get("/data-resource/api/" + TEST_APP, Map.of(
        "sort[0].field", "title",
        "sort[0].direction", "desc"));
    assertEquals(200, sorted.statusCode());
    List<?> sortedDocuments = mapper.readValue(sorted.asString(), List.class);
    assertEquals("t4", ((Map<?, ?>) sortedDocuments.get(0)).get("title"));
  }

  @Test
  @DisplayName("UC-3 Page documents")
  void uc3PageDocuments() throws Exception {
    Response firstPage = get("/data-resource/api/" + TEST_APP + "/page", Map.of(
        "type", "note",
        "page", "0",
        "size", "2"));
    assertEquals(200, firstPage.statusCode());
    Map<?, ?> firstBody = mapper.readValue(firstPage.asString(), Map.class);
    assertEquals(3, ((Number) firstBody.get("total")).intValue());
    assertEquals(2, ((List<?>) firstBody.get("items")).size());

    Response lastPage = get("/data-resource/api/" + TEST_APP + "/page", Map.of(
        "type", "note",
        "page", "1",
        "size", "2"));
    assertEquals(200, lastPage.statusCode());
    Map<?, ?> lastBody = mapper.readValue(lastPage.asString(), Map.class);
    assertEquals(1, ((List<?>) lastBody.get("items")).size());
  }

  @Test
  @DisplayName("UC-4 Field options")
  void uc4FieldOptions() throws Exception {
    Response response = get("/data-resource/api/" + TEST_APP + "/options", Map.of(
        "field", "tag",
        "type", "note"));
    assertEquals(200, response.statusCode());
    Map<?, ?> body = mapper.readValue(response.asString(), Map.class);
    assertEquals(List.of("even"), body.get("values"));
  }

  @Test
  @DisplayName("UC-5 Create document")
  void uc5CreateDocument() throws Exception {
    Response created = post("/data-resource/api/" + TEST_APP, Map.of(
        "id", id(99), "type", "note", "title", "created"));
    assertEquals(201, created.statusCode());
    Map<?, ?> document = mapper.readValue(created.asString(), Map.class);
    assertEquals(id(99), document.get("id"));
    assertEquals(TEST_APP, document.get("app"));
    assertNotNull(Instant.parse(String.valueOf(document.get("createdAt"))));
    assertNotNull(Instant.parse(String.valueOf(document.get("updatedAt"))));

    Response generated = post("/data-resource/api/" + TEST_APP, Map.of("title", "generated"));
    assertEquals(201, generated.statusCode());
    Map<?, ?> generatedDocument = mapper.readValue(generated.asString(), Map.class);
    String generatedId = String.valueOf(generatedDocument.get("id"));
    assertFalse(generatedId.isBlank());
    assertEquals(generatedId, UUID.fromString(generatedId).toString());
  }

  @Test
  @DisplayName("UC-6 Get document")
  void uc6GetDocument() throws Exception {
    Response fetched = get("/data-resource/api/" + TEST_APP + "/" + id(0));
    assertEquals(200, fetched.statusCode());
    assertTrue(fetched.asString().contains("t0"));

    assertEquals(404, get("/data-resource/api/" + TEST_APP + "/" + id(999)).statusCode());
  }

  @Test
  @DisplayName("UC-7 Update document")
  void uc7UpdateDocument() throws Exception {
    Map<?, ?> before = mapper.readValue(
        get("/data-resource/api/" + TEST_APP + "/" + id(0)).asString(), Map.class);
    Response updated = put(
        "/data-resource/api/" + TEST_APP + "/" + id(0), Map.of("title", "updated"));
    assertEquals(200, updated.statusCode());
    Map<?, ?> after = mapper.readValue(updated.asString(), Map.class);
    assertEquals("updated", after.get("title"));
    assertEquals(before.get("createdAt"), after.get("createdAt"));
    assertTrue(get("/data-resource/api/" + TEST_APP + "/" + id(0)).asString().contains("updated"));
  }

  @Test
  @DisplayName("UC-8 Delete document")
  void uc8DeleteDocument() throws Exception {
    assertEquals(204, delete("/data-resource/api/" + TEST_APP + "/" + id(0)).statusCode());
    assertEquals(404, get("/data-resource/api/" + TEST_APP + "/" + id(0)).statusCode());
    assertEquals(404, delete("/data-resource/api/" + TEST_APP + "/" + id(0)).statusCode());
  }

  private static String id(int index) {
    return ID_PREFIX + "-" + index;
  }
}
