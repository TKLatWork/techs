package com.example.apiindex.contract;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.apiindex.support.ApiIndexTestApplication;
import com.sun.net.httpserver.HttpServer;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(
    classes = ApiIndexTestApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@DisplayName("API Index contract")
class ApiIndexContractTest {

  private static final String DATA_DIR = "target/test-api-index-" + UUID.randomUUID();

  @LocalServerPort int port;

  @Autowired ObjectMapper mapper;

  @DynamicPropertySource
  static void dataDir(DynamicPropertyRegistry registry) {
    try {
      Files.createDirectories(java.nio.file.Path.of(DATA_DIR));
    } catch (IOException ignored) {
    }
    registry.add("api-index.data-dir", () -> DATA_DIR);
    registry.add("resource.store.dir", () -> DATA_DIR + "/resources");
  }

  private Response get(String path) {
    return given().port(port).get(path);
  }

  private Response postJson(String path, Object body) {
    return given().port(port).contentType(ContentType.JSON)
        .body(mapper.writeValueAsString(body)).post(path);
  }

  @SuppressWarnings("unchecked")
  private Map<String, Object> map(Response response) {
    return mapper.readValue(response.asString(), Map.class);
  }

  @Test
  @DisplayName("UC-1 Walk all APIs from the single entry URL")
  void singleEntryWalk() {
    Response root = get("/api-index/api");
    assertEquals(200, root.statusCode());
    assertTrue(root.contentType().contains("hal+json"));
    Map<String, Object> body = map(root);
    Map<String, Object> links = (Map<String, Object>) body.get("_links");
    assertEquals("/api-index/api", ((Map<String, Object>) links.get("self")).get("href"));
    assertEquals("/api-index/api/items", ((Map<String, Object>) links.get("items")).get("href"));
    assertEquals("/api-index/api/openapi", ((Map<String, Object>) links.get("openapi")).get("href"));
    assertNotNull(links.get("ui"));

    String rootText = root.asString();
    assertTrue(rootText.contains("\"api-index\""));
    assertTrue(rootText.contains("\"data-resource\""));
    assertTrue(rootText.contains("\"package-host\""));

    Response self = get("/api-index/api/items/api-index");
    assertEquals(200, self.statusCode());
    Map<String, Object> selfLinks = (Map<String, Object>) map(self).get("_links");
    assertEquals("/api-index/api/items/api-index",
        ((Map<String, Object>) selfLinks.get("self")).get("href"));
    assertEquals("/api-index/api", ((Map<String, Object>) selfLinks.get("base")).get("href"));
    assertEquals("/api-index/api/openapi",
        ((Map<String, Object>) selfLinks.get("openapi")).get("href"));

    Response indexSpec = get("/api-index/api/openapi");
    assertEquals(200, indexSpec.statusCode());
    assertTrue(indexSpec.asString().contains("/api-index/api/items/from-openapi"));
    assertTrue(indexSpec.asString().contains("/api-index/api/items/from-openapi-url"));
    assertTrue(indexSpec.asString().contains("/api-index/api/items/{id}/openapi"));
    Response packageHostSpec = get("/api-index/api/items/package-host/openapi");
    assertEquals(200, packageHostSpec.statusCode());
    String packageHostText = packageHostSpec.asString();
    assertTrue(packageHostText.contains("\"responses\""));
    assertTrue(packageHostText.contains("/p/{packageId}/{path}"));
    assertTrue(packageHostText.contains("/p/{packageId}@{version}/{path}"));
    assertTrue(packageHostText.contains("/api/packages/{id}/switch"));
    assertTrue(packageHostText.contains("/api/packages/{id}/versions/{version}/entry"));
    assertTrue(packageHostText.contains("/api/packages/{id}/logs/{requestId}"));
    assertTrue(packageHostText.contains("/api/packages/{id}/workspace/file"));
    assertTrue(packageHostText.contains("\"name\":\"status\""));
    assertTrue(packageHostText.contains("\"name\":\"method\""));
    assertTrue(packageHostText.contains("\"name\":\"size\""));
    Map<String, Object> packageHostItem = map(get("/api-index/api/items/package-host"));
    Map<String, Object> packageHostSnapshot =
        (Map<String, Object>) packageHostItem.get("openApi");
    assertEquals("/", packageHostSnapshot.get("serverUrl"));
    assertEquals(17, ((Number) packageHostSnapshot.get("pathCount")).intValue());
    assertEquals(17, ((Map<String, Object>) map(packageHostSpec).get("paths")).size());

    Response dataResourceSpec = get("/api-index/api/items/data-resource/openapi");
    assertEquals(200, dataResourceSpec.statusCode());
    assertTrue(dataResourceSpec.asString().contains("\"responses\""));
    Map<String, Object> dataResourceItem = map(get("/api-index/api/items/data-resource"));
    Map<String, Object> dataResourceSnapshot =
        (Map<String, Object>) dataResourceItem.get("openApi");
    assertEquals("/", dataResourceSnapshot.get("serverUrl"));
    assertEquals(7, ((Number) dataResourceSnapshot.get("pathCount")).intValue());
    assertEquals(7, ((Map<String, Object>) map(dataResourceSpec).get("paths")).size());

    Response itemsApp = get("/data-resource/api/api-index-items");
    assertEquals(200, itemsApp.statusCode());
    List<Map<String, Object>> itemDocs = itemsApp.jsonPath().getList("$");
    assertTrue(itemDocs.stream().anyMatch(doc -> "api-index".equals(doc.get("id"))
        && "api-item".equals(doc.get("type"))));

    Response fileApp = get("/data-resource/api/api-index-openapi");
    assertEquals(200, fileApp.statusCode());
    List<Map<String, Object>> fileDocs = fileApp.jsonPath().getList("$");
    assertTrue(fileDocs.stream().anyMatch(doc -> "file".equals(doc.get("type"))
        && String.valueOf(doc.get("path")).contains("package-host")));
  }

  @Test
  @DisplayName("UC-2/3/6/7/8 Manage API items")
  void manageItems() {
    String id = "orders-api-" + UUID.randomUUID().toString().substring(0, 6);
    Map<String, Object> draft = new LinkedHashMap<>();
    draft.put("id", id);
    draft.put("title", "Orders API");
    draft.put("description", "Order management");
    draft.put("baseUrl", "/orders/api");
    draft.put("tags", java.util.List.of("orders"));
    Response created = postJson("/api-index/api/items", draft);
    assertEquals(201, created.statusCode());
    assertEquals(id, map(created).get("id"));

    assertEquals(409, postJson("/api-index/api/items", draft).statusCode());
    Response item = get("/api-index/api/items/" + id);
    assertEquals(200, item.statusCode());
    assertTrue(item.asString().contains("/orders/api"));

    draft.put("title", "Orders API Updated");
    draft.put("enabled", false);
    Response updated = given().port(port).contentType(ContentType.JSON)
        .body(mapper.writeValueAsString(draft))
        .put("/api-index/api/items/" + id);
    assertEquals(200, updated.statusCode());
    assertEquals("Orders API Updated", map(updated).get("title"));
    assertEquals(Boolean.FALSE, map(updated).get("enabled"));

    assertEquals(204, given().port(port).delete("/api-index/api/items/" + id).statusCode());
    assertEquals(404, get("/api-index/api/items/" + id).statusCode());
    assertEquals(409, given().port(port).delete("/api-index/api/items/api-index").statusCode());
  }

  @Test
  @DisplayName("UC-4/5/9 Import OpenAPI file and URL and view snapshot")
  void importOpenApi() throws Exception {
    String spec = "{\"openapi\":\"3.0.3\",\"info\":{\"title\":\"Inventory Service\",\"version\":\"2.0.0\","
        + "\"description\":\"Stock checks\"},\"servers\":[{\"url\":\"/inventory\"}],"
        + "\"paths\":{\"/stock\":{\"get\":{\"summary\":\"Stock\"}},\"/reserve\":{\"post\":{\"summary\":\"Reserve\"}}}}";
    Response imported = given().port(port)
        .multiPart("file", "inventory.json", spec.getBytes(StandardCharsets.UTF_8), "application/json")
        .post("/api-index/api/items/from-openapi");
    assertEquals(201, imported.statusCode());
    Map<String, Object> item = map(imported);
    assertEquals("inventory-service", item.get("id"));
    assertEquals("2.0.0", item.get("version"));
    assertEquals("/inventory", item.get("baseUrl"));

    Response snapshot = get("/api-index/api/items/inventory-service/openapi");
    assertEquals(200, snapshot.statusCode());
    assertTrue(snapshot.asString().contains("/reserve"));

    Response invalid = given().port(port)
        .multiPart("file", "bad.json", "{\"openapi\":\"3.0.3\"}".getBytes(StandardCharsets.UTF_8), "application/json")
        .post("/api-index/api/items/from-openapi");
    assertEquals(400, invalid.statusCode());

    HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    server.createContext("/openapi.json", exchange -> {
      byte[] bytes = spec.replace("Inventory Service", "Remote Inventory API").getBytes(StandardCharsets.UTF_8);
      exchange.getResponseHeaders().add("Content-Type", "application/json");
      exchange.sendResponseHeaders(200, bytes.length);
      exchange.getResponseBody().write(bytes);
      exchange.close();
    });
    server.start();
    try {
      String url = "http://127.0.0.1:" + server.getAddress().getPort() + "/openapi.json";
      Response fromUrl = postJson("/api-index/api/items/from-openapi-url",
          Map.of("url", url, "id", "remote-inventory"));
      assertEquals(201, fromUrl.statusCode());
      assertEquals("remote-inventory", map(fromUrl).get("id"));
      assertEquals("OPENAPI_URL", map(fromUrl).get("source"));
      assertEquals(400, postJson("/api-index/api/items/from-openapi-url",
          Map.of("url", "ftp://invalid")).statusCode());
    } finally {
      server.stop(0);
    }
  }
}
