/*
 * Contract: API
 * File: ResourceApiTest (contract tests)
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.7.3
 * Change requires user approval.
 */
package com.example.resource.contract;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.resource.support.ResourceApiTestBase;
import io.restassured.response.Response;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ResourceApiTest extends ResourceApiTestBase {

  @Test
  void crudEndToEnd() throws Exception {
    Response created = post("/api/resources/" + APP, Map.of(
        "id", FIXED_ID, "type", "note", "title", "one"));
    assertEquals(201, created.statusCode());
    Map<?, ?> document = mapper.readValue(created.asString(), Map.class);
    assertEquals(FIXED_ID, document.get("id"));
    assertEquals(APP, document.get("app"));
    assertEquals("note", document.get("type"));
    assertNotNull(Instant.parse(String.valueOf(document.get("createdAt"))));
    assertNotNull(Instant.parse(String.valueOf(document.get("updatedAt"))));

    Response apps = get("/api/resources");
    assertEquals(200, apps.statusCode());
    assertEquals(List.of(APP), mapper.readValue(apps.asString(), List.class));

    Response fetched = get("/api/resources/" + APP + "/" + FIXED_ID);
    assertEquals(200, fetched.statusCode());
    assertTrue(fetched.asString().contains("one"));

    Response updated = put(
        "/api/resources/" + APP + "/" + FIXED_ID, Map.of("title", "two"));
    assertEquals(200, updated.statusCode());
    Map<?, ?> updatedDocument = mapper.readValue(updated.asString(), Map.class);
    assertEquals("two", updatedDocument.get("title"));
    assertEquals(document.get("createdAt"), updatedDocument.get("createdAt"));

    assertEquals(204, delete("/api/resources/" + APP + "/" + FIXED_ID).statusCode());
    assertEquals(404, get("/api/resources/" + APP + "/" + FIXED_ID).statusCode());
  }

  @Test
  void assignsUuidWhenMissing() throws Exception {
    Response created = post("/api/resources/" + APP, Map.of("title", "one"));
    assertEquals(201, created.statusCode());
    Map<?, ?> document = mapper.readValue(created.asString(), Map.class);
    String id = String.valueOf(document.get("id"));
    assertFalse(id.isBlank());
    assertEquals(id, UUID.fromString(id).toString());
  }

  @Test
  void queryPagingOptionsEndToEnd() throws Exception {
    for (int index = 0; index < 5; index++) {
      Response created = post("/api/resources/" + APP, Map.of(
          "id", fixedId(index),
          "type", index % 2 == 0 ? "note" : "task",
          "title", "t" + index,
          "tag", index % 2 == 0 ? "even" : "odd"));
      assertEquals(201, created.statusCode());
    }

    Response filtered = get("/api/resources/" + APP + "?type=note");
    assertEquals(200, filtered.statusCode());
    assertEquals(3, mapper.readValue(filtered.asString(), List.class).size());

    Response page = get("/api/resources/" + APP + "/page?type=note&page=0&size=2");
    assertEquals(200, page.statusCode());
    Map<?, ?> pageBody = mapper.readValue(page.asString(), Map.class);
    assertEquals(3, ((Number) pageBody.get("total")).intValue());
    assertEquals(2, ((List<?>) pageBody.get("items")).size());

    Response options = get("/api/resources/" + APP + "/options?field=tag&type=note");
    assertEquals(200, options.statusCode());
    Map<?, ?> optionsBody = mapper.readValue(options.asString(), Map.class);
    assertEquals(List.of("even"), optionsBody.get("values"));

    Response sorted = get("/api/resources/" + APP, Map.of(
        "sort[0].field", "title",
        "sort[0].direction", "desc"));
    assertEquals(200, sorted.statusCode());
    List<?> sortedDocuments = mapper.readValue(sorted.asString(), List.class);
    assertEquals("t4", ((Map<?, ?>) sortedDocuments.get(0)).get("title"));

    Response tagged = get("/api/resources/" + APP, Map.of(
        "fields[0].field", "tag",
        "fields[0].value", "odd"));
    assertEquals(200, tagged.statusCode());
    assertEquals(2, mapper.readValue(tagged.asString(), List.class).size());
  }
}
