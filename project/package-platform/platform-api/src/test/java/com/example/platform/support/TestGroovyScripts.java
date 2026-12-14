package com.example.platform.support;

/** Minimal Groovy package scripts used by package-host contract tests. */
public final class TestGroovyScripts {

  private TestGroovyScripts() {}

  public static final String HANDLE_SCRIPT = """
      import org.slf4j.Logger

      Map handle(Map request, File workspace, Logger log) {
        log.info("marker-log-line " + request.method + " " + request.path)
        def file = new File(workspace, "data/current.json")
        file.parentFile.mkdirs()
        file.text = '{"path":"' + request.path + '"}'
        return [
          status: 200,
          headers: ["Content-Type": "application/json"],
          body: [
            method: request.method,
            path: request.path,
            query: request.query,
            body: request.body
          ]
        ]
      }
      """;

  public static final String FAILING_SCRIPT = """
      import org.slf4j.Logger

      Map handle(Map request, File workspace, Logger log) {
        throw new IllegalStateException("boom")
      }
      """;
}
