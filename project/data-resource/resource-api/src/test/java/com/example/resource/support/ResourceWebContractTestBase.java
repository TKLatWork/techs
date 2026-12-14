package com.example.resource.support;

import com.example.common.resource.ResourceAppNamespaces;
import com.example.resource.api.storage.Storage;
import com.microsoft.playwright.options.AriaRole;
import com.microsoft.playwright.Browser;
import com.microsoft.playwright.BrowserContext;
import com.microsoft.playwright.BrowserType;
import com.microsoft.playwright.Locator;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.Playwright;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

/**
 * Shared Playwright base for resource-web contract tests.
 *
 * <p>Uses the Chrome executable configured by {@code chrome.bin} in the test Spring config. Tests
 * are skipped with a clear message when it is not configured or missing.
 */
@ActiveProfiles("test")
@SpringBootTest(
    classes = ResourceApiTestConfig.class,
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "resource.store.dir=target/test-resources-web")
public abstract class ResourceWebContractTestBase {

  private static Playwright playwright;
  private static Browser browser;

  @LocalServerPort
  protected int port;

  @Autowired
  protected Storage storage;

  @Value("${chrome.bin:}")
  private String chromeBin;

  protected BrowserContext context;
  protected Page page;

  @AfterAll
  static void closeBrowser() {
    if (browser != null) {
      browser.close();
    }
    if (playwright != null) {
      playwright.close();
    }
  }

  @BeforeEach
  void openEditor() {
    launchBrowserIfNeeded();
    storage.clear();
    context = browser.newContext();
    page = context.newPage();
    page.navigate(baseUrl() + "/data-resource/");
    page.getByRole(AriaRole.HEADING, new Page.GetByRoleOptions().setName("Resource Editor"))
        .waitFor();
    page.getByLabel("App").waitFor();
    waitForStatus("Enter an app to query");
  }

  private void launchBrowserIfNeeded() {
    if (browser != null) {
      return;
    }
    Assumptions.assumeTrue(chromeBin != null && !chromeBin.isBlank(),
        "chrome.bin is required for resource-web contract tests; set it in application-test.properties "
            + "or -Dchrome.bin=<chrome path>.");
    Path executable = Path.of(chromeBin.trim());
    Assumptions.assumeTrue(Files.isRegularFile(executable),
        "chrome.bin does not exist: " + executable);
    playwright = Playwright.create();
    browser = playwright.chromium().launch(
        new BrowserType.LaunchOptions().setHeadless(true).setExecutablePath(executable));
  }

  @AfterEach
  void closePage() {
    if (context != null) {
      context.close();
    }
  }

  protected String baseUrl() {
    return "http://localhost:" + port;
  }

  protected static String newApp() {
    return ResourceAppNamespaces.testApp(
        ResourceAppNamespaces.DATA_RESOURCE,
        "web-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8));
  }

  protected void queryApp(String app) {
    page.getByLabel("App").fill(app);
    clickButton("Query");
    waitForStatus("document(s) in " + app);
  }

  protected void fillEditor(String json) {
    page.locator("textarea").fill(json);
  }

  protected void clickButton(String name) {
    page.getByRole(AriaRole.BUTTON, new Page.GetByRoleOptions().setName(name).setExact(true)).click();
  }

  protected void waitForStatus(String text) {
    page.locator(".status").filter(new Locator.FilterOptions().setHasText(text)).waitFor();
  }

  protected String status() {
    return page.locator(".status").innerText();
  }

  protected String docsText() {
    return page.locator(".docs").innerText();
  }
}
