/*
 * Contract: Package Host Runtime
 * File: PackageHostContractTest (contract tests)
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-host-runtime
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.support.PlatformApiTestBase;
import com.example.platform.support.TestGroovyScripts;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Package Host Runtime contract")
class PackageHostContractTest extends PlatformApiTestBase {

  @Test
  @DisplayName("UC-12 Serve static package")
  void uc12ServeStaticPackage() throws Exception {
    String id = newId("static");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>hello static</h1>").statusCode());
    loadVersion(id, "1.0.0");

    Response index = get("/p/" + id + "/");
    assertEquals(200, index.statusCode());
    assertTrue(index.asString().contains("hello static"));

    Response asset = get("/p/" + id + "/asset.txt");
    assertEquals(200, asset.statusCode());
    assertEquals("asset-1.0.0", asset.asString());

    assertEquals(404, get("/p/" + id + "/missing.txt").statusCode());
  }

  @Test
  @DisplayName("UC-13 Execute Groovy package")
  void uc13ExecuteGroovyPackage() throws Exception {
    String id = newId("groovy");
    assertEquals(201, submitGroovy(id, "1.0.0", TestGroovyScripts.HANDLE_SCRIPT).statusCode());
    loadVersion(id, "1.0.0");

    Response echo = given()
        .port(port)
        .header("X-Test", "yes")
        .queryParam("name", "ada")
        .get("/p/" + id + "/echo");
    assertEquals(200, echo.statusCode());
    Map<String, Object> body = jsonMap(echo);
    assertEquals("GET", body.get("method"));
    assertEquals("/echo", body.get("path"));
    assertTrue(String.valueOf(body.get("query")).contains("ada"));

    Response posted = given()
        .port(port)
        .contentType(ContentType.JSON)
        .body("{\"n\":1}")
        .post("/p/" + id + "/orders");
    assertEquals(200, posted.statusCode());
    assertEquals("/orders", jsonMap(posted).get("path"));
    assertTrue(String.valueOf(jsonMap(posted).get("body")).contains("n"));

    String failingId = newId("failing");
    assertEquals(201, submitGroovy(failingId, "1.0.0", TestGroovyScripts.FAILING_SCRIPT).statusCode());
    loadVersion(failingId, "1.0.0");
    assertEquals(500, get("/p/" + failingId + "/boom").statusCode());
  }

  @Test
  @DisplayName("UC-14 Route active vs pinned version")
  void uc14RouteActiveVsPinnedVersion() throws Exception {
    String id = newId("pinned");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>version-one</h1>").statusCode());
    assertEquals(201, submitStatic(id, "2.0.0", "<h1>version-two</h1>").statusCode());
    loadVersion(id, "2.0.0");

    Response active = get("/p/" + id + "/");
    assertEquals(200, active.statusCode());
    assertTrue(active.asString().contains("version-two"));

    Response pinned = get("/p/" + id + "@1.0.0/");
    assertEquals(200, pinned.statusCode());
    assertTrue(pinned.asString().contains("version-one"));
  }

  @Test
  @DisplayName("UC-15 Handle missing and unloaded package")
  void uc15HandleMissingAndUnloadedPackage() throws Exception {
    assertEquals(404, get("/p/" + newId("missing") + "/").statusCode());

    String id = newId("host");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>temporary</h1>").statusCode());
    loadVersion(id, "1.0.0");
    assertEquals(204, post("/api/packages/" + id + "/unload").statusCode());
    assertEquals(409, get("/p/" + id + "/").statusCode());
  }
}
