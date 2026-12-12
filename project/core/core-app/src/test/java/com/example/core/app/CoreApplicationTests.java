package com.example.core.app;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.api.PackageController;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class CoreApplicationTests {

  @Autowired
  private ApplicationContext context;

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

  private HttpResponse<String> get(String path) throws Exception {
    HttpClient client = HttpClient.newHttpClient();
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create("http://localhost:" + port + path))
        .GET()
        .build();
    return client.send(request, HttpResponse.BodyHandlers.ofString());
  }
}
