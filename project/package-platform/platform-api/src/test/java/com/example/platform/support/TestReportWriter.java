package com.example.platform.support;

import com.microsoft.playwright.Page;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Collects contract test results and screenshots into an HTML report under target/test-report. */
public final class TestReportWriter {

  private static final Path REPORT_DIR = Path.of("target", "test-report");
  private static final Path SCREENSHOT_DIR = REPORT_DIR.resolve("screenshots");
  private static final Map<String, TestResult> RESULTS = new ConcurrentHashMap<>();
  private static final Map<String, List<String>> SCREENSHOTS = new ConcurrentHashMap<>();

  static {
    Runtime.getRuntime().addShutdownHook(new Thread(TestReportWriter::writeReport));
  }

  private TestReportWriter() {}

  public static String testKey(Class<?> testClass, String method) {
    String className = testClass == null ? "" : testClass.getName();
    return testKey(className, method);
  }

  public static String testKey(String className, String method) {
    return className + "#" + method;
  }

  public static String testKeyFromInfo(org.junit.jupiter.api.TestInfo info) {
    String className = info.getTestClass().map(Class::getName).orElse("");
    String method = info.getTestMethod().map(java.lang.reflect.Method::getName)
        .orElse(info.getDisplayName());
    return testKey(className, method);
  }

  public static synchronized void recordScreenshot(String key, Page page, String label) {
    if (page == null || key == null || key.isBlank()) return;
    try {
      Files.createDirectories(SCREENSHOT_DIR);
      String safeKey = key.replaceAll("[^a-zA-Z0-9._-]", "_");
      String safeLabel = label == null ? "shot" : label.replaceAll("[^a-zA-Z0-9._-]", "_");
      String fileName = safeKey + "-" + safeLabel + ".png";
      Path target = SCREENSHOT_DIR.resolve(fileName);
      page.screenshot(new Page.ScreenshotOptions().setPath(target).setFullPage(true));
      SCREENSHOTS.computeIfAbsent(key, ignored -> new ArrayList<>())
          .add("screenshots/" + fileName);
    } catch (Exception ignored) {
      // Screenshot capture must not fail a test.
    }
  }

  public static void recordResult(
      String key,
      String displayName,
      String className,
      String methodName,
      String status,
      String message,
      long durationMs) {
    RESULTS.put(key, new TestResult(
        key, displayName, className, methodName, status, message, durationMs));
  }

  private static void writeReport() {
    try {
      Files.createDirectories(REPORT_DIR);
      List<TestResult> results = new ArrayList<>(RESULTS.values());
      results.sort(Comparator.comparing((TestResult item) -> item.className)
          .thenComparing(item -> item.methodName));

      long passed = results.stream().filter(item -> "PASSED".equals(item.status)).count();
      long failed = results.stream()
          .filter(item -> "FAILED".equals(item.status) || "ABORTED".equals(item.status)).count();
      long skipped = results.stream().filter(item -> "SKIPPED".equals(item.status)).count();

      StringBuilder html = new StringBuilder();
      html.append("<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\">")
          .append("<title>Package Host Test Report</title>")
          .append("<style>")
          .append("body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;margin:24px;background:#f8fafc;color:#0f172a;}")
          .append("h1{margin:0 0 6px} .meta{color:#64748b;font-size:13px;margin-bottom:18px}")
          .append(".summary{display:flex;gap:12px;margin-bottom:20px;flex-wrap:wrap}")
          .append(".stat{padding:10px 16px;border-radius:8px;border:1px solid #e2e8f0;background:#fff;font-size:13px}")
          .append(".stat strong{font-size:18px;display:block}")
          .append(".pass{color:#15803d}.fail{color:#b91c1c}.skip{color:#92400e}")
          .append("table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;margin-bottom:24px}")
          .append("th,td{padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:left;vertical-align:top;font-size:13px}")
          .append("th{background:#f1f5f9;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#475569}")
          .append(".badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600}")
          .append(".badge.PASSED{background:#dcfce7;color:#166534}")
          .append(".badge.FAILED,.badge.ABORTED{background:#fee2e2;color:#991b1b}")
          .append(".badge.SKIPPED{background:#fef3c7;color:#92400e}")
          .append(".screens{margin-top:12px;display:grid;gap:12px}")
          .append(".screen{border:1px solid #e2e8f0;border-radius:8px;padding:8px;background:#f8fafc}")
          .append(".screen img{max-width:100%;height:auto;border:1px solid #cbd5e1;border-radius:6px;display:block}")
          .append(".screen a{font-size:11px;color:#475569;word-break:break-all}")
          .append("</style></head><body>");
      html.append("<h1>Package Host Contract Test Report</h1>");
      html.append("<div class=\"meta\">Generated by JUnit/Surefire test extensions</div>");
      html.append("<div class=\"summary\">");
      html.append("<div class=\"stat\"><strong>").append(results.size()).append("</strong>Tests</div>");
      html.append("<div class=\"stat pass\"><strong>").append(passed).append("</strong>Passed</div>");
      html.append("<div class=\"stat fail\"><strong>").append(failed).append("</strong>Failed</div>");
      html.append("<div class=\"stat skip\"><strong>").append(skipped).append("</strong>Skipped</div>");
      html.append("</div>");

      Map<String, List<TestResult>> byClass = new LinkedHashMap<>();
      for (TestResult result : results) {
        byClass.computeIfAbsent(result.className, ignored -> new ArrayList<>()).add(result);
      }
      for (Map.Entry<String, List<TestResult>> entry : byClass.entrySet()) {
        html.append("<h2>").append(escape(entry.getKey())).append("</h2>");
        html.append("<table><thead><tr><th>Test</th><th>Status</th><th>Time</th><th>Screenshots</th></tr></thead><tbody>");
        for (TestResult result : entry.getValue()) {
          List<String> shots = SCREENSHOTS.getOrDefault(result.key, List.of());
          html.append("<tr><td><strong>").append(escape(result.displayName)).append("</strong>")
              .append("<div style=\"color:#64748b;font-size:11px\">")
              .append(escape(result.methodName)).append("</div>");
          if (result.message != null && !result.message.isBlank()) {
            html.append("<div style=\"color:#b91c1c;font-size:12px;margin-top:4px\">")
                .append(escape(result.message)).append("</div>");
          }
          html.append("</td><td><span class=\"badge ").append(escape(result.status)).append("\">")
              .append(escape(result.status)).append("</span></td><td>")
              .append(result.durationMs).append(" ms</td><td>");
          if (shots.isEmpty()) {
            html.append("<span style=\"color:#94a3b8;font-size:12px\">—</span>");
          } else {
            html.append("<div class=\"screens\">");
            for (String shot : shots) {
              html.append("<div class=\"screen\"><a href=\"").append(escape(shot)).append("\">")
                  .append(escape(shot)).append("</a><img src=\"").append(escape(shot))
                  .append("\" alt=\"").append(escape(result.displayName)).append("\"></div>");
            }
            html.append("</div>");
          }
          html.append("</td></tr>");
        }
        html.append("</tbody></table>");
      }
      html.append("</body></html>");
      Files.writeString(REPORT_DIR.resolve("index.html"), html.toString(), StandardCharsets.UTF_8);
    } catch (IOException ignored) {
      // Report generation is best-effort.
    }
  }

  private static String escape(String value) {
    if (value == null) return "";
    return value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        .replace("\"", "&quot;");
  }

  private record TestResult(
      String key,
      String displayName,
      String className,
      String methodName,
      String status,
      String message,
      long durationMs) {}
}
