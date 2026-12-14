package com.example.platform.support;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;

import io.restassured.http.ContentType;
import io.restassured.response.Response;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import tools.jackson.databind.ObjectMapper;

/** Shared E2E base for package-host API contract tests. */
@ActiveProfiles("test")
@ExtendWith(TestReportExtension.class)
@SpringBootTest(
    classes = PlatformApiTestConfig.class,
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
public abstract class PlatformApiTestBase {

  protected static final Path DATA_DIR = createTempDataDir();

  @LocalServerPort
  protected int port;

  @Autowired
  protected ObjectMapper mapper;

  private static Path createTempDataDir() {
    try {
      Path dir = Files.createTempDirectory("package-host-test-");
      Runtime.getRuntime().addShutdownHook(new Thread(() -> {
        try {
          deleteRecursively(dir);
        } catch (IOException ignored) {
          // best-effort cleanup
        }
      }));
      return dir;
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to create test data directory", exception);
    }
  }

  @DynamicPropertySource
  static void packageHostProperties(DynamicPropertyRegistry registry) {
    registry.add("package-host.data-dir", () -> DATA_DIR.toString());
    registry.add("resource.store.dir", () -> DATA_DIR.resolve("resources").toString());
  }

  protected Response get(String path) {
    return given().port(port).get(path);
  }

  protected Response get(String path, Map<String, ?> queryParams) {
    return given().port(port).queryParams(queryParams).get(path);
  }

  protected Response post(String path) {
    return given().port(port).post(path);
  }

  protected Response postJson(String path, Object body) {
    return given()
        .port(port)
        .contentType(ContentType.JSON)
        .body(body)
        .post(path);
  }

  protected Response putJson(String path, Object body) {
    return given()
        .port(port)
        .contentType(ContentType.JSON)
        .body(body)
        .put(path);
  }

  protected Response delete(String path) {
    return given().port(port).delete(path);
  }

  protected Response submitZip(String fileName, byte[] bytes) {
    return given()
        .port(port)
        .multiPart("file", fileName, bytes, "application/zip")
        .post("/api/packages");
  }

  protected Response submitStatic(String id, String version, String html) throws IOException {
    return submitZip(id + ".zip", staticZip(id, version, html));
  }

  protected Response submitGroovy(String id, String version, String script) throws IOException {
    return submitZip(id + ".zip", groovyZip(id, version, script));
  }

  protected void loadVersion(String id, String version) {
    Response loaded = post("/api/packages/" + id + "/versions/" + version + "/load");
    assertEquals(200, loaded.statusCode(), "load failed: " + loaded.asString());
  }

  protected static String newId(String prefix) {
    return prefix + "-" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
  }

  protected static byte[] staticZip(String id, String version, String html) throws IOException {
    Map<String, String> files = new LinkedHashMap<>();
    files.put("index.html", html);
    files.put("asset.txt", "asset-" + version);
    return zip(id, "Static " + id, version, "static", "index.html", files);
  }

  protected static byte[] groovyZip(String id, String version, String script) throws IOException {
    Map<String, String> files = new LinkedHashMap<>();
    files.put("main.groovy", script);
    return zip(id, "Groovy " + id, version, "groovy", "main.groovy", files);
  }

  protected static byte[] zip(
      String id,
      String name,
      String version,
      String type,
      String entry,
      Map<String, String> files) throws IOException {
    Map<String, String> all = new LinkedHashMap<>();
    all.put("manifest.json", manifestJson(id, name, version, type, entry));
    all.putAll(files);
    Map<String, byte[]> bytes = new LinkedHashMap<>();
    all.forEach((path, content) -> bytes.put(path, content.getBytes(StandardCharsets.UTF_8)));
    return rawZip(bytes);
  }

  protected static byte[] rawZip(Map<String, byte[]> entries) throws IOException {
    ByteArrayOutputStream output = new ByteArrayOutputStream();
    try (ZipOutputStream zip = new ZipOutputStream(output)) {
      for (Map.Entry<String, byte[]> entry : entries.entrySet()) {
        zip.putNextEntry(new ZipEntry(entry.getKey()));
        zip.write(entry.getValue());
        zip.closeEntry();
      }
    }
    return output.toByteArray();
  }

  protected static byte[] utf8(String value) {
    return value.getBytes(StandardCharsets.UTF_8);
  }

  protected static String manifestJson(
      String id, String name, String version, String type, String entry) {
    return "{\"id\":\"" + id + "\",\"name\":\"" + name + "\",\"version\":\"" + version
        + "\",\"type\":\"" + type + "\",\"entry\":\"" + entry + "\"}";
  }

  @SuppressWarnings("unchecked")
  protected Map<String, Object> jsonMap(Response response) {
    return mapper.readValue(response.asString(), Map.class);
  }

  @SuppressWarnings("unchecked")
  protected List<Map<String, Object>> jsonList(Response response) {
    return mapper.readValue(response.asString(), List.class);
  }

  protected String jsonString(Response response, String field) {
    Object value = jsonMap(response).get(field);
    return value == null ? null : String.valueOf(value);
  }

  protected static Path writeTempZip(String fileName, byte[] bytes) throws IOException {
    Path file = Files.createTempFile("package-host-", "-" + fileName);
    Files.write(file, bytes);
    file.toFile().deleteOnExit();
    return file;
  }

  private static void deleteRecursively(Path path) throws IOException {
    if (!Files.exists(path)) return;
    try (var stream = Files.walk(path)) {
      stream.sorted((a, b) -> b.compareTo(a)).forEach(item -> {
        try {
          Files.deleteIfExists(item);
        } catch (IOException ignored) {
          // best effort
        }
      });
    }
  }
}
