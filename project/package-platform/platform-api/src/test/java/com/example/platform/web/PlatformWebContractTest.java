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
    captureScreenshot("uc21-package-uploaded");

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
    captureScreenshot("uc22-version-loaded");
    assertEquals("1.0.0", jsonMap(get("/api/packages/" + id)).get("activeVersion"));

    Locator v2Row = page.getByRole(AriaRole.ROW).filter(new Locator.FilterOptions().setHasText("2.0.0"));
    v2Row.getByRole(AriaRole.BUTTON, new Locator.GetByRoleOptions().setName("Switch")).click();
    v2Row.getByText("Active").waitFor();
    captureScreenshot("uc22-version-switched");
    assertEquals("2.0.0", jsonMap(get("/api/packages/" + id)).get("activeVersion"));

    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Unload").setExact(true)).click();
    page.getByText("not loaded").waitFor();
    captureScreenshot("uc22-unloaded");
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
    captureScreenshot("uc23-logs");

    page.getByRole(AriaRole.TAB, new Page.GetByRoleOptions().setName("Workspace")).click();
    page.getByText("data/current.json").waitFor();
    page.getByText("data/current.json").click();
    page.getByText("\"/ui-check\"").waitFor();
    captureScreenshot("uc23-workspace-preview");
  }

  @Test
  @DisplayName("UC-24 Query, view, and delete existing packages from UI")
  void uc24QueryViewAndDeletePackagesFromUi() throws Exception {
    String first = newId("ui-query-a");
    String second = newId("ui-query-b");
    assertEquals(201, submitStatic(first, "1.0.0", "<h1>a</h1>").statusCode());
    assertEquals(201, submitStatic(second, "1.0.0", "<h1>b</h1>").statusCode());
    openPackagesPage();

    page.getByText(first).waitFor();
    page.getByText(second).waitFor();
    page.getByLabel("Search packages").fill(first);
    page.getByText(first).waitFor();
    assertEquals(0, page.getByText(second).count());
    captureScreenshot("uc24-query-filtered");

    page.getByLabel("Search packages").fill("");
    page.getByText(first).click();
    Locator row = page.getByRole(AriaRole.ROW).filter(new Locator.FilterOptions().setHasText("1.0.0"));
    row.getByRole(AriaRole.BUTTON, new Locator.GetByRoleOptions().setName("Delete")).click();
    page.getByText("Deleted").waitFor();
    captureScreenshot("uc24-package-deleted");

    assertEquals(404, get("/api/packages/" + first).statusCode());
  }

  @Test
  @DisplayName("UC-25 Edit and save entry files from UI")
  void uc25EditAndSaveEntryFilesFromUi() throws Exception {
    String staticId = newId("ui-edit-static");
    String groovyId = newId("ui-edit-groovy");
    assertEquals(201, submitStatic(staticId, "1.0.0", "<h1>old ui</h1>").statusCode());
    assertEquals(201, submitGroovy(groovyId, "1.0.0", TestGroovyScripts.HANDLE_SCRIPT).statusCode());
    loadVersion(staticId, "1.0.0");
    loadVersion(groovyId, "1.0.0");
    openPackagesPage();

    page.getByText(staticId).click();
    page.getByRole(AriaRole.TAB, new Page.GetByRoleOptions().setName("Source")).click();
    page.getByLabel("Source editor").waitFor();
    page.getByLabel("Source editor").fill("<h1>new ui</h1>");
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Save / Submit")).click();
    page.getByText("Saved").waitFor();
    assertTrue(get("/p/" + staticId + "/").asString().contains("new ui"));
    captureScreenshot("uc25-static-entry-saved");

    page.getByText(groovyId).click();
    page.getByRole(AriaRole.TAB, new Page.GetByRoleOptions().setName("Source")).click();
    page.getByLabel("Source editor").fill("import org.slf4j.Logger\nMap handle(Map request, File workspace, Logger log) { if (");
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Save / Submit")).click();
    page.getByRole(AriaRole.ALERT).waitFor();
    assertTrue(page.getByRole(AriaRole.ALERT).textContent().toLowerCase().contains("groovy"));

    String updatedScript = TestGroovyScripts.HANDLE_SCRIPT.replace(
        "method: request.method,",
        "method: request.method,\n            edited: true,");
    page.getByLabel("Source editor").fill(updatedScript);
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Save / Submit")).click();
    page.getByText("Saved").waitFor();
    assertTrue(get("/p/" + groovyId + "/edited").asString().contains("edited"));
    captureScreenshot("uc25-groovy-entry-saved");
  }

  @Test
  @DisplayName("UC-26 Create a new package from the editor when none exists")
  void uc26CreatePackageFromEditorUi() throws Exception {
    openPackagesPage();
    String id = newId("ui-create");
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("New package")).click();
    page.getByLabel("Package ID").fill(id);
    page.getByLabel("Package name").fill("Created In UI");
    page.getByLabel("Version").fill("1.0.0");
    page.getByLabel("Type").selectOption("static");
    page.getByLabel("New package source").fill("<h1>created in ui</h1>");
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Create package")).click();
    page.getByText("Created").waitFor();
    captureScreenshot("uc26-package-created");

    Response detail = get("/api/packages/" + id);
    assertEquals(200, detail.statusCode());
    assertTrue(detail.asString().contains("1.0.0"));
    Response entry = get("/api/packages/" + id + "/versions/1.0.0/entry");
    assertEquals(200, entry.statusCode());
    assertEquals("<h1>created in ui</h1>", jsonMap(entry).get("content"));
  }

  @Test
  @DisplayName("UC-27 Open package action for web packages")
  void uc27OpenPackageForWebPackage() throws Exception {
    String loadedId = newId("ui-open");
    String unloadedId = newId("ui-open-off");
    assertEquals(201, submitStatic(loadedId, "1.0.0", "<h1>open me</h1>").statusCode());
    assertEquals(201, submitStatic(unloadedId, "1.0.0", "<h1>not loaded</h1>").statusCode());
    loadVersion(loadedId, "1.0.0");
    openPackagesPage();

    page.getByText(loadedId).click();
    Locator openLink = page.getByRole(
        AriaRole.LINK, new Page.GetByRoleOptions().setName("Open package"));
    openLink.waitFor();
    assertEquals("/p/" + loadedId + "/", openLink.getAttribute("href"));
    assertEquals("_blank", openLink.getAttribute("target"));
    captureScreenshot("uc27-open-package");

    page.getByText(unloadedId).click();
    Locator disabledOpen = page.getByRole(
        AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Open package"));
    disabledOpen.waitFor();
    assertTrue(disabledOpen.isDisabled());
  }

  @Test
  @DisplayName("UC-28 Send REST requests to backend packages")
  void uc28RestRequestorForBackendPackage() throws Exception {
    String id = newId("ui-rest");
    assertEquals(201, submitGroovy(id, "1.0.0", TestGroovyScripts.HANDLE_SCRIPT).statusCode());
    loadVersion(id, "1.0.0");
    openPackagesPage();

    page.getByText(id).click();
    assertEquals(0, page.getByRole(
        AriaRole.LINK, new Page.GetByRoleOptions().setName("Open package")).count());
    page.getByRole(AriaRole.TAB, new Page.GetByRoleOptions().setName("REST Requestor")).click();

    page.getByLabel("Method").selectOption("GET");
    page.getByLabel("Path").fill("/probe");
    page.getByLabel("Query params").fill("x=1");
    page.getByLabel("Request headers").fill("X-Test: yes");
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Send")).click();
    page.getByText("GET /probe").waitFor();
    String getBody = page.getByLabel("Response body").textContent();
    assertTrue(getBody.contains("/probe"), getBody);
    assertTrue(getBody.contains("x") && getBody.contains("1"), getBody);
    captureScreenshot("uc28-rest-get");

    page.getByLabel("Method").selectOption("POST");
    page.getByLabel("Path").fill("/orders");
    page.getByLabel("Query params").fill("");
    page.getByLabel("Request headers").fill("Content-Type: application/json");
    page.getByLabel("Request body").fill("{\"n\":1}");
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName("Send")).click();
    page.getByText("POST /orders").waitFor();
    String postBody = page.getByLabel("Response body").textContent();
    assertTrue(postBody.contains("/orders"), postBody);
    assertTrue(postBody.contains("n"), postBody);
    captureScreenshot("uc28-rest-post");

    java.util.List<java.util.Map<String, Object>> logs = jsonList(
        get("/api/packages/" + id + "/logs", Map.of("version", "1.0.0")));
    assertTrue(logs.stream().anyMatch(entry -> "/probe".equals(entry.get("path"))));
    assertTrue(logs.stream().anyMatch(entry -> "/orders".equals(entry.get("path"))));
  }
}
