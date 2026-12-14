package com.example.platform.support;

import java.lang.reflect.Method;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.junit.jupiter.api.extension.AfterTestExecutionCallback;
import org.junit.jupiter.api.extension.BeforeTestExecutionCallback;
import org.junit.jupiter.api.extension.ExtensionContext;
import org.junit.jupiter.api.extension.TestWatcher;

/** JUnit extension that records contract test results into the HTML test report. */
public class TestReportExtension
    implements BeforeTestExecutionCallback, AfterTestExecutionCallback, TestWatcher {

  private static final Map<String, Long> START_TIMES = new ConcurrentHashMap<>();
  private static final Map<String, Long> DURATIONS = new ConcurrentHashMap<>();

  @Override
  public void beforeTestExecution(ExtensionContext context) {
    START_TIMES.put(context.getUniqueId(), System.nanoTime());
  }

  @Override
  public void afterTestExecution(ExtensionContext context) {
    Long start = START_TIMES.remove(context.getUniqueId());
    if (start != null) {
      DURATIONS.put(key(context), (System.nanoTime() - start) / 1_000_000);
    }
  }

  @Override
  public void testSuccessful(ExtensionContext context) {
    record(context, "PASSED", null);
  }

  @Override
  public void testFailed(ExtensionContext context, Throwable cause) {
    record(context, "FAILED", cause == null ? null : cause.getMessage());
  }

  @Override
  public void testAborted(ExtensionContext context, Throwable cause) {
    record(context, "ABORTED", cause == null ? null : cause.getMessage());
  }

  @Override
  public void testDisabled(ExtensionContext context, Optional<String> reason) {
    record(context, "SKIPPED", reason.orElse(null));
  }

  private static void record(ExtensionContext context, String status, String message) {
    Class<?> testClass = context.getTestClass().orElse(null);
    String className = testClass == null ? "" : testClass.getName();
    String method = context.getTestMethod().map(Method::getName).orElse(context.getDisplayName());
    String key = TestReportWriter.testKey(className, method);
    long duration = DURATIONS.getOrDefault(key, 0L);
    TestReportWriter.recordResult(
        key, context.getDisplayName(), className, method, status, message, duration);
  }

  private static String key(ExtensionContext context) {
    Class<?> testClass = context.getTestClass().orElse(null);
    String className = testClass == null ? "" : testClass.getName();
    String method = context.getTestMethod().map(Method::getName).orElse(context.getDisplayName());
    return TestReportWriter.testKey(className, method);
  }
}
