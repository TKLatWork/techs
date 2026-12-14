/*
 * Contract: Resource Web
 * File: ResourceWebContractTest (contract tests)
 * Spec: doc/spec-changes/data-resource/assets/modules-data.js#resource-web
 * Version: 0.3.0
 * Change requires user approval.
 */
package com.example.resource.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.support.ResourceWebContractTestBase;
import com.microsoft.playwright.Locator;
import com.microsoft.playwright.options.AriaRole;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Resource Web contract redo")
class ResourceWebContractTest extends ResourceWebContractTestBase {

  @Test
  @DisplayName("UC-9 Load apps and documents")
  void uc9LoadAppsAndDocuments() {
    String app = newApp();
    storage.create(app, new ResourceDocument("seed-1", Map.of("title", "seeded")));

    queryApp(app);

    assertTrue(status().contains("1 document(s) in " + app));
    assertTrue(docsText().contains("seeded"));
    assertEquals(1, page.locator("#app-options option[value='" + app + "']").count());
  }

  @Test
  @DisplayName("UC-10 Query/filter/sort documents")
  void uc10QueryFilterSort() {
    String app = newApp();
    storage.create(app, new ResourceDocument("doc-1", Map.of("type", "note", "title", "alpha", "tag", "even")));
    storage.create(app, new ResourceDocument("doc-2", Map.of("type", "task", "title", "beta", "tag", "odd")));
    storage.create(app, new ResourceDocument("doc-3", Map.of("type", "note", "title", "gamma", "tag", "even")));
    queryApp(app);

    page.getByLabel("Type filter").fill("note");
    page.getByLabel("Filter field 1").fill("tag");
    page.getByLabel("Filter value 1").fill("even");
    page.getByLabel("Sort field").fill("title");
    page.getByLabel("Sort direction").selectOption("desc");
    clickButton("Query");
    waitForStatus("2 document(s) in " + app);

    String text = docsText();
    assertTrue(text.contains("gamma"));
    assertTrue(text.contains("alpha"));
    assertFalse(text.contains("beta"));
    assertTrue(text.indexOf("gamma") < text.indexOf("alpha"));
  }

  @Test
  @DisplayName("UC-11 Page documents")
  void uc11PageDocuments() {
    String app = newApp();
    for (int index = 0; index < 5; index++) {
      storage.create(app, new ResourceDocument("p-" + index, Map.of("title", "t" + index)));
    }
    queryApp(app);
    page.getByLabel("Page size").selectOption("2");
    clickButton("Query");
    page.locator(".pager").filter(new Locator.FilterOptions().setHasText("Page 1 / 3")).waitFor();
    waitForStatus("5 document(s) in " + app);

    assertEquals(2, page.locator(".docs li button").count());
    clickButton("Next");
    page.locator(".pager").filter(new Locator.FilterOptions().setHasText("Page 2 / 3")).waitFor();
    assertEquals(2, page.locator(".docs li button").count());
  }

  @Test
  @DisplayName("UC-12 Field options suggestions")
  void uc12FieldOptions() {
    String app = newApp();
    storage.create(app, new ResourceDocument("o-1", Map.of("title", "one", "tag", "even")));
    storage.create(app, new ResourceDocument("o-2", Map.of("title", "two", "tag", "odd")));
    storage.create(app, new ResourceDocument("o-3", Map.of("title", "three", "tag", "even")));
    queryApp(app);

    page.getByLabel("Options field").fill("tag");
    clickButton("Load options");
    page.locator(".options-row").filter(new Locator.FilterOptions().setHasText("even")).waitFor();
    String options = page.locator(".options-row").innerText();
    assertTrue(options.contains("even"));
    assertTrue(options.contains("odd"));
  }

  @Test
  @DisplayName("UC-13 Create document with validation, format, dirty state")
  void uc13CreateDocument() {
    String app = newApp();
    queryApp(app);

    fillEditor("{bad");
    clickButton("Create");
    page.getByRole(AriaRole.ALERT).waitFor();
    assertTrue(page.getByRole(AriaRole.ALERT).textContent().contains("Invalid JSON"));

    fillEditor("{\"title\":\"one\"}");
    page.getByText("Unsaved changes").waitFor();
    clickButton("Format");
    assertTrue(page.locator("textarea").inputValue().contains("\n"));
    clickButton("Create");
    waitForStatus("created");
    assertTrue(docsText().contains("one"));
  }

  @Test
  @DisplayName("UC-14 Edit and save document")
  void uc14EditAndSaveDocument() {
    String app = newApp();
    storage.create(app, new ResourceDocument("edit-1", Map.of("title", "before")));
    queryApp(app);

    page.locator(".docs button").first().click();
    fillEditor("{\"title\":\"after\"}");
    page.getByText("Unsaved changes").waitFor();
    clickButton("Save");
    waitForStatus("saved");
    assertTrue(docsText().contains("after"));
  }

  @Test
  @DisplayName("UC-15 Delete document with confirmation")
  void uc15DeleteDocument() {
    String app = newApp();
    storage.create(app, new ResourceDocument("del-1", Map.of("title", "delete-me")));
    queryApp(app);
    page.locator(".docs button").first().click();

    page.onceDialog(dialog -> dialog.dismiss());
    clickButton("Delete");
    page.locator(".docs").filter(new Locator.FilterOptions().setHasText("delete-me")).waitFor();
    assertTrue(docsText().contains("delete-me"));

    page.onceDialog(dialog -> dialog.accept());
    clickButton("Delete");
    waitForStatus("deleted");
    assertTrue(docsText().contains("No documents."));
  }

  @Test
  @DisplayName("UC-16 Error and selection states")
  void uc16Errors() {
    String app = newApp();
    queryApp(app);

    clickButton("Save");
    page.getByRole(AriaRole.ALERT)
        .filter(new Locator.FilterOptions().setHasText("select a document first")).waitFor();
    assertTrue(page.getByRole(AriaRole.ALERT).textContent().contains("select a document first"));

    fillEditor("{bad json");
    clickButton("Create");
    page.getByRole(AriaRole.ALERT)
        .filter(new Locator.FilterOptions().setHasText("Invalid JSON")).waitFor();
    assertTrue(page.getByRole(AriaRole.ALERT).textContent().contains("Invalid JSON"));
  }
}
