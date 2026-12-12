package com.example.resource.support;

import static io.restassured.RestAssured.given;

import tools.jackson.databind.ObjectMapper;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

/** Shared E2E base for API contract tests: server, data reset, and HTTP helpers. */
@SpringBootTest(
    classes = ResourceApiTestBase.TestApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "resource.store.dir=target/test-resources")
public abstract class ResourceApiTestBase {

  @SpringBootApplication
  public static class TestApplication {
  }

  protected static final String APP = "demo";
  protected static final String FIXED_ID = "00000000-0000-0000-0000-000000000001";
  protected static final Path STORE_DIR = Path.of("target/test-resources");

  @LocalServerPort
  protected int port;

  @Autowired
  protected ObjectMapper mapper;

  @BeforeEach
  protected void cleanStore() throws IOException {
    Files.createDirectories(STORE_DIR);
    try (var files = Files.list(STORE_DIR)) {
      for (Path file : files.toList()) {
        Files.deleteIfExists(file);
      }
    }
  }

  protected static String fixedId(int index) {
    return String.format("00000000-0000-0000-0000-%012d", index + 1);
  }

  protected Response get(String path) {
    return given().port(port).get(path);
  }

  protected Response get(String path, Map<String, String> queryParams) {
    return given().port(port).queryParams(queryParams).get(path);
  }

  protected Response post(String path, Map<String, Object> body) throws Exception {
    return given()
        .port(port)
        .contentType(ContentType.JSON)
        .body(mapper.writeValueAsString(body))
        .post(path);
  }

  protected Response put(String path, Map<String, Object> body) throws Exception {
    return given()
        .port(port)
        .contentType(ContentType.JSON)
        .body(mapper.writeValueAsString(body))
        .put(path);
  }

  protected Response delete(String path) {
    return given().port(port).delete(path);
  }
}
