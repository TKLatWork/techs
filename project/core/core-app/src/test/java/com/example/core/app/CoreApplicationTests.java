package com.example.core.app;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.api.PackageController;
import tools.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "resource.store.dir=target/test-resources")
class CoreApplicationTests {

  @Autowired
  private ApplicationContext context;

  @Autowired
  private ObjectMapper mapper;

  @LocalServerPort
  private int port;

  @Test
  void contextLoads() {
  }

  @Test
  void hostsPlatformApiController() {
    assertNotNull(context.getBean(PackageController.class));
  }

  @Test
  void servesPlatformApiEndpoint() throws Exception {
    HttpResponse<String> response = get("/api/packages");
    assertEquals(200, response.statusCode());
    assertTrue(response.body().contains("core-web"));
  }

  @Test
  void servesCoreWebFromDependency() throws Exception {
    HttpResponse<String> response = get("/");
    assertEquals(200, response.statusCode());
    assertTrue(response.body().contains("Core Web"));
  }

  @Test
  void servesPlatformWebFromDependency() throws Exception {
    HttpResponse<String> response = get("/platform/index.html");
    assertEquals(200, response.statusCode());
    assertTrue(response.body().contains("Package Platform Web"));
  }

  @Test
  void servesResourceWebFromDependency() throws Exception {
    HttpResponse<String> response = get("/resource/index.html");
    assertEquals(200, response.statusCode());
    assertTrue(response.body().contains("Resource Editor"));
  }

  @Test
  void resourceCrudApi() throws Exception {
    String collection = "todos-" + UUID.randomUUID().toString().replace("-", "");
    HttpResponse<String> created = send("POST", "/api/resources/" + collection,
        mapper.writeValueAsString(Map.of("title", "write tests")));
    assertEquals(201, created.statusCode());
    Map<?, ?> document = mapper.readValue(created.body(), Map.class);
    String id = String.valueOf(document.get("id"));
    assertFalse(id.isBlank());

    HttpResponse<String> list = get("/api/resources/" + collection);
    assertEquals(200, list.statusCode());
    List<?> documents = mapper.readValue(list.body(), List.class);
    assertEquals(1, documents.size());

    HttpResponse<String> fetched = get("/api/resources/" + collection + "/" + id);
    assertEquals(200, fetched.statusCode());
    assertTrue(fetched.body().contains("write tests"));

    HttpResponse<String> updated = send("PUT", "/api/resources/" + collection + "/" + id,
        mapper.writeValueAsString(Map.of("title", "write more tests")));
    assertEquals(200, updated.statusCode());
    assertTrue(updated.body().contains("write more tests"));

    HttpResponse<String> deleted = send("DELETE", "/api/resources/" + collection + "/" + id, null);
    assertEquals(204, deleted.statusCode());
    assertEquals(404, get("/api/resources/" + collection + "/" + id).statusCode());
  }

  private HttpResponse<String> get(String path) throws Exception {
    return send("GET", path, null);
  }

  private HttpResponse<String> send(String method, String path, String body) throws Exception {
    HttpRequest.Builder builder = HttpRequest.newBuilder()
        .uri(URI.create("http://localhost:" + port + path));
    if (body != null) {
      builder.header("Content-Type", "application/json");
      builder.method(method, HttpRequest.BodyPublishers.ofString(body));
    } else {
      builder.method(method, HttpRequest.BodyPublishers.noBody());
    }
    return HttpClient.newHttpClient().send(builder.build(), HttpResponse.BodyHandlers.ofString());
  }
}
