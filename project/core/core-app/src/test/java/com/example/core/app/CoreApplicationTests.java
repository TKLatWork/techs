/*
 * Contract: App hosting
 * File: CoreApplicationTests (contract tests)
 * Spec: doc/spec-changes/sdd/assets/spec.data.js (core-app hosts app-web and resource-api)
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.core.app;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.resource.api.ResourceController;
import com.example.resource.api.storage.Storage;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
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

  @LocalServerPort
  private int port;

  @Test
  void hostsAppWeb() throws Exception {
    HttpResponse<String> response = get("/");
    assertEquals(200, response.statusCode());
    assertTrue(response.body().contains("Core Web"));
  }

  @Test
  void hostsResourceApi() {
    assertNotNull(context.getBean(ResourceController.class));
    assertNotNull(context.getBean(Storage.class));
  }

  private HttpResponse<String> get(String path) throws Exception {
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create("http://localhost:" + port + path))
        .GET()
        .build();
    return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
  }
}
