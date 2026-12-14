/*
 * Contract: Resource Web
 * File: ResourceWebContractTest (contract tests)
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#web
 * Version: 0.2.1
 * Change requires user approval.
 */
package com.example.resource.web;

import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.support.ResourceWebContractTestBase;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

@DisplayName("Resource Web contract")
class ResourceWebContractTest extends ResourceWebContractTestBase {

  @Test
  @DisplayName("UC-1 Load documents")
  void uc1LoadDocuments() {
    String app = newApp();
    storage.create(app, new ResourceDocument("seed-1", Map.of("title", "seeded")));

    queryApp(app);

    assertTrue(status().contains("1 document(s) in " + app));
    assertTrue(docsText().contains("seeded"));
  }

  @Test
  @DisplayName("UC-2 Edit a document")
  void uc2EditDocument() {
    String app = newApp();
    queryApp(app);
    assertTrue(status().contains("0 document(s) in " + app));

    fillEditor("{\"title\":\"one\"}");
    clickButton("Create");
    waitForStatus("created");
    assertTrue(docsText().contains("one"));

    fillEditor("{\"title\":\"two\"}");
    clickButton("Save");
    waitForStatus("saved");
    assertTrue(docsText().contains("two"));

    clickButton("Delete");
    waitForStatus("deleted");
    assertTrue(docsText().contains("No documents."));
  }
}
