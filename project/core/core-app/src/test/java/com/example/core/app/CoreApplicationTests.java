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

import com.example.common.path.DataPaths;
import com.example.resource.api.ResourceController;
import com.example.resource.api.storage.Storage;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationContext;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
        "resource.store.dir=target/test-resources",
        "package-host.data-dir=target/test-package-host",
        "api-index.data-dir=target/test-api-index"
    })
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
    assertTrue(response.body().contains("<div id=\"root\"></div>"));
    assertBundleAssetsLoad(response.body());

    HttpResponse<String> platform = get("/platform/");
    assertEquals(200, platform.statusCode());
    assertTrue(platform.body().contains("<div id=\"root\"></div>"));
    assertBundleAssetsLoad(platform.body());

    HttpResponse<String> platformIndex = get("/platform/index.html");
    assertEquals(200, platformIndex.statusCode());
    String cacheControl = platformIndex.headers().firstValue("Cache-Control").orElse("");
    assertTrue(cacheControl.contains("no-cache"), "platform index must revalidate: " + cacheControl);

    HttpResponse<String> resource = get("/data-resource/");
    assertEquals(200, resource.statusCode());
    assertTrue(resource.body().contains("<div id=\"root\"></div>"));
    assertBundleAssetsLoad(resource.body());

    HttpResponse<String> apiIndex = get("/api-index/");
    assertEquals(200, apiIndex.statusCode());
    assertTrue(apiIndex.body().contains("<div id=\"root\"></div>"));
    assertBundleAssetsLoad(apiIndex.body());
  }

  @Test
  void hostsResourceApi() throws Exception {
    assertNotNull(context.getBean(ResourceController.class));
    assertNotNull(context.getBean(Storage.class));

    HttpResponse<String> apps = get("/data-resource/api");
    assertEquals(200, apps.statusCode());
    assertNotNull(apps.body());

    HttpResponse<String> packages = get("/api/packages");
    assertEquals(200, packages.statusCode());
    assertTrue(packages.body().startsWith("["));

    HttpResponse<String> apiIndex = get("/api-index/api");
    assertEquals(200, apiIndex.statusCode());
    assertTrue(apiIndex.body().contains("\"_links\""));
    assertTrue(apiIndex.body().contains("\"api-index\""));
  }

  private void assertBundleAssetsLoad(String html) throws Exception {
    java.util.regex.Matcher matcher = java.util.regex.Pattern
        .compile("(?:src|href)=\"(/[^\"]+\\.(?:js|css))\"")
        .matcher(html);
    int count = 0;
    while (matcher.find()) {
      count++;
      HttpResponse<String> asset = get(matcher.group(1));
      assertEquals(200, asset.statusCode(), "Asset failed to load: " + matcher.group(1));
    }
    assertTrue(count > 0, "No bundled JS/CSS assets referenced in page");
  }

  @Test
  void resolvesRepositoryDataDefaultsFromModuleWorkingDir() {
    Path repoRoot = Path.of("../../../").toAbsolutePath().normalize();
    assertEquals(
        repoRoot.resolve("data/resources"),
        DataPaths.resolve("./data/resources", "./data/resources"));
    assertEquals(
        repoRoot.resolve("data/package-host"),
        DataPaths.resolve("data/package-host", "data/package-host"));
    assertEquals(
        Path.of("target/custom-data").toAbsolutePath().normalize(),
        DataPaths.resolve("target/custom-data", "./data/resources"));
  }

  private HttpResponse<String> get(String path) throws Exception {
    HttpRequest request = HttpRequest.newBuilder()
        .uri(URI.create("http://localhost:" + port + path))
        .GET()
        .build();
    return HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
  }
}
