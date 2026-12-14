package com.example.apiindex.web;

import static org.junit.jupiter.api.Assertions.assertTrue;

import com.example.apiindex.support.ApiIndexTestApplication;
import com.microsoft.playwright.Browser;
import com.microsoft.playwright.BrowserType;
import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.Playwright;
import com.microsoft.playwright.options.AriaRole;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

@ActiveProfiles("test")
@SpringBootTest(
    classes = ApiIndexTestApplication.class,
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
        "api-index.data-dir=target/test-api-index-web",
        "resource.store.dir=target/test-api-index-web-resources"
    })
@DisplayName("API Index Web contract")
class ApiIndexWebContractTest {

  private static Playwright playwright;
  private static Browser browser;

  @LocalServerPort int port;

  @Value("${chrome.bin:}")
  private String chromeBin;

  Browser browserInstance;
  Page page;

  @BeforeEach
  void openViewer() {
    Assumptions.assumeTrue(chromeBin != null && !chromeBin.isBlank(), "chrome.bin is required");
    Path executable = Path.of(chromeBin.trim());
    Assumptions.assumeTrue(Files.isRegularFile(executable), "chrome.bin does not exist: " + executable);
    if (browser == null) {
      playwright = Playwright.create();
      browser = playwright.chromium().launch(
          new BrowserType.LaunchOptions().setHeadless(true).setExecutablePath(executable));
    }
    page = browser.newPage();
    page.setDefaultTimeout(8000);
    page.navigate("http://localhost:" + port + "/api-index/");
  }

  @AfterEach
  void closePage() {
    if (page != null) page.close();
  }

  @AfterAll
  static void closeBrowser() {
    if (browser != null) browser.close();
    if (playwright != null) playwright.close();
    browser = null;
    playwright = null;
  }

  @Test
  @DisplayName("Swagger UI Execute calls the API Index root and shows response")
  void swaggerExecuteRoot() throws IOException {
    page.locator("h1").filter(new Locator.FilterOptions().setHasText("API Index")).waitFor();
    page.locator(".swagger-panel .swagger-ui .opblock").first().waitFor();

    Locator operation = page.locator(".swagger-panel .swagger-ui .opblock")
        .filter(new Locator.FilterOptions().setHasText("Single-URL HATEOAS entry point"));
    operation.locator(".opblock-summary").click();
    operation.getByRole(AriaRole.BUTTON, new Locator.GetByRoleOptions().setName("Try it out")).click();
    operation.locator("button.execute").click();

    Locator responseStatus = page.locator(".swagger-panel .swagger-ui .responses-table .response-col_status")
        .filter(new Locator.FilterOptions().setHasText("200")).last();
    responseStatus.waitFor();
    Locator responseBody = page.locator(".swagger-panel .swagger-ui .responses-table .microlight")
        .filter(new Locator.FilterOptions().setHasText("_links"));
    responseBody.first().waitFor();

    Path reportDir = Path.of("target", "test-report", "screenshots");
    Files.createDirectories(reportDir);
    page.screenshot(new Page.ScreenshotOptions()
        .setPath(reportDir.resolve("api-index-swagger-execute.png"))
        .setFullPage(true));
    assertTrue(responseStatus.count() > 0);
  }
}
