package com.example.platform.support;

import com.microsoft.playwright.Browser;
import com.microsoft.playwright.BrowserContext;
import com.microsoft.playwright.BrowserType;
import com.microsoft.playwright.Page;
import com.microsoft.playwright.Playwright;
import com.microsoft.playwright.options.AriaRole;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Value;

/** Shared Playwright base for platform-web contract tests. */
public abstract class PlatformWebContractTestBase extends PlatformApiTestBase {

  private static Playwright playwright;
  private static Browser browser;

  protected BrowserContext context;
  protected Page page;
  private String currentTestKey;

  @Value("${chrome.bin:}")
  private String chromeBin;

  @AfterAll
  static void closeBrowser() {
    if (browser != null) browser.close();
    if (playwright != null) playwright.close();
    browser = null;
    playwright = null;
  }

  @BeforeEach
  void openPlatform(org.junit.jupiter.api.TestInfo testInfo) {
    currentTestKey = TestReportWriter.testKeyFromInfo(testInfo);
    launchBrowserIfNeeded();
    context = browser.newContext();
    page = context.newPage();
    page.setDefaultTimeout(5000);
    page.navigate(baseUrl() + "/platform/");
  }

  @AfterEach
  void closePage() {
    try {
      if (page != null && !page.isClosed()) {
        TestReportWriter.recordScreenshot(currentTestKey, page, "final");
      }
    } finally {
      if (context != null) context.close();
    }
  }

  protected void captureScreenshot(String label) {
    TestReportWriter.recordScreenshot(currentTestKey, page, label);
  }

  protected String baseUrl() {
    return "http://localhost:" + port;
  }

  private void launchBrowserIfNeeded() {
    if (browser != null) return;
    Assumptions.assumeTrue(chromeBin != null && !chromeBin.isBlank(),
        "chrome.bin is required for platform-web contract tests; set it in application-test.properties "
            + "or -Dchrome.bin=<chrome path>.");
    Path executable = Path.of(chromeBin.trim());
    Assumptions.assumeTrue(Files.isRegularFile(executable),
        "chrome.bin does not exist: " + executable);
    playwright = Playwright.create();
    browser = playwright.chromium().launch(
        new BrowserType.LaunchOptions().setHeadless(true).setExecutablePath(executable));
  }

  protected void openPackagesPage() {
    page.getByRole(AriaRole.HEADING, new Page.GetByRoleOptions().setName("Packages")).waitFor();
  }
}
