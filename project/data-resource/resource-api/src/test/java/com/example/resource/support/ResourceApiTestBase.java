package com.example.resource.support;

import static io.restassured.RestAssured.given;

import com.example.resource.api.storage.Storage;
import tools.jackson.databind.ObjectMapper;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;

/** Shared E2E base for API contract tests: server, storage, and HTTP helpers. */
@SpringBootTest(
    classes = ResourceApiTestConfig.class,
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "resource.store.dir=target/test-resources-contract")
public abstract class ResourceApiTestBase {

  @LocalServerPort
  protected int port;

  @Autowired
  protected ObjectMapper mapper;

  @Autowired
  protected Storage storage;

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
