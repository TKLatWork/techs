/*
 * Contract: Admin UI
 * File: PlatformWebContractTest (contract tests)
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#platform-admin-ui
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.web;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.platform.support.PlatformWebContractTestBase;
import com.example.platform.support.TestGroovyScripts;
import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.options.AriaRole;
import io.restassured.response.Response;
import java.nio.file.Path;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Platform Web contract")
class PlatformWebContractTest extends PlatformWebContractTestBase {

  @Test
  @DisplayName("UC-21 Submit package from UI")
  void uc21SubmitPackageFromUi() throws Exception {
    openPackagesPage();
    String id = newId("ui-submit");
    Path zip = writeTempZip(id + ".zip", staticZip(id, "1.0.0", "<h1>ui</h1>"));

    page.getByLabel("Package ZIP").setInputFiles(zip);
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Upload")).click();
    page.getByText(id).waitFor();

    Response detail = get("/api/packages/" + id);
    assertEquals(200, detail.statusCode());
    assertTrue(detail.asString().contains("1.0.0"));
  }

  @Test
  @DisplayName("UC-22 Load, unload, and switch version from UI")
  void uc22LifecycleFromUi() throws Exception {
    String id = newId("ui-life");
    assertEquals(201, submitStatic(id, "1.0.0", "<h1>one</h1>").statusCode());
    assertEquals(201, submitStatic(id, "2.0.0", "<h1>two</h1>").statusCode());
    openPackagesPage();

    page.getByText(id).click();
    Locator v1Row = page.getByRole(AriaRole.ROW).filter(new Locator.FilterOptions().setHasText("1.0.0"));
    v1Row.getByRole(AriaRole.BUTTON, new Locator.GetByRoleOptions().setName("Load")).click();
    v1Row.getByText("Active").waitFor();
    assertEquals("1.0.0", jsonMap(get("/api/packages/" + id)).get("activeVersion"));

    Locator v2Row = page.getByRole(AriaRole.ROW).filter(new Locator.FilterOptions().setHasText("2.0.0"));
    v2Row.getByRole(AriaRole.BUTTON, new Locator.GetByRoleOptions().setName("Switch")).click();
    v2Row.getByText("Active").waitFor();
    assertEquals("2.0.0", jsonMap(get("/api/packages/" + id)).get("activeVersion"));

    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Unload").setExact(true)).click();
    page.getByText("not loaded").waitFor();
    assertNull(jsonMap(get("/api/packages/" + id)).get("activeVersion"));
  }

  @Test
  @DisplayName("UC-23 Inspect logs and workspace from UI")
  void uc23InspectLogsAndWorkspaceFromUi() throws Exception {
    String id = newId("ui-obs");
    assertEquals(201, submitGroovy(id, "1.0.0", TestGroovyScripts.HANDLE_SCRIPT).statusCode());
    loadVersion(id, "1.0.0");
    assertEquals(200, given().port(port).get("/p/" + id + "/ui-check").statusCode());
    openPackagesPage();

    page.getByText(id).click();
    page.getByRole(AriaRole.TAB, new Page.GetByRoleOptions().setName("Logs")).click();
    page.getByText("/ui-check").waitFor();
    page.getByRole(AriaRole.ROW).filter(new Locator.FilterOptions().setHasText("/ui-check")).click();
    page.getByText("marker-log-line").waitFor();

    page.getByRole(AriaRole.TAB, new Page.GetByRoleOptions().setName("Workspace")).click();
    page.getByText("data/current.json").waitFor();
    page.getByText("data/current.json").click();
    page.getByText("\"/ui-check\"").waitFor();
  }
}
