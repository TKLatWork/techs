package com.example.platform.host;

import com.example.platform.contract.PackageHostApi;
import com.example.platform.contract.RequestLogApi;
import com.example.platform.contract.model.HostRequest;
import com.example.platform.contract.model.HostResponse;
import com.example.platform.contract.model.PackageManifest;
import com.example.platform.contract.model.PackageType;
import com.example.platform.contract.model.PackageVersion;
import com.example.platform.contract.model.RequestContext;
import com.example.platform.contract.model.RequestLogEntry;
import com.example.platform.provider.FolderPackageProvider;
import com.example.platform.provider.PackageConflictException;
import com.example.platform.provider.PackageNotFoundException;
import com.example.platform.provider.PackageValidationException;
import com.example.platform.runtime.PackageLifecycleService;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Default package host resolving /p routes and serving static or Groovy packages. */
public class PackageHostService implements PackageHostApi {

  private final FolderPackageProvider provider;
  private final PackageLifecycleService lifecycle;
  private final GroovyPackageRunner groovyRunner;
  private final RequestLogApi requestLogs;

  public PackageHostService(
      FolderPackageProvider provider,
      PackageLifecycleService lifecycle,
      GroovyPackageRunner groovyRunner,
      RequestLogApi requestLogs) {
    this.provider = provider;
    this.lifecycle = lifecycle;
    this.groovyRunner = groovyRunner;
    this.requestLogs = requestLogs;
  }

  @Override
  public HostResponse handle(HostRequest request) throws IOException {
    Target target = parse(request.rawPath());
    String requestedVersion = target.version();
    String version;
    PackageVersion packageVersion;
    if (requestedVersion != null) {
      version = requestedVersion;
      packageVersion = provider.find(target.packageId(), version)
          .orElseThrow(() -> new PackageNotFoundException(
              "package version not found: " + target.packageId() + "@" + version));
    } else {
      version = lifecycle.activeVersion(target.packageId());
      if (version == null) {
        if (provider.versions(target.packageId()).isEmpty()) {
          throw new PackageNotFoundException("package not found: " + target.packageId());
        }
        throw new PackageConflictException("package is unloaded: " + target.packageId());
      }
      packageVersion = provider.find(target.packageId(), version)
          .orElseThrow(() -> new PackageNotFoundException(
              "package version not found: " + target.packageId() + "@" + version));
    }

    if (packageVersion.type() == PackageType.STATIC) {
      return serveStatic(target.packageId(), version, target.path());
    }
    return executeGroovy(request, target.packageId(), version, target.path());
  }

  private HostResponse serveStatic(String packageId, String version, String relativePath)
      throws IOException {
    PackageManifest manifest = provider.manifest(packageId, version);
    Path contentRoot = provider.contentRoot(packageId, version);
    String cleaned = relativePath == null ? "/" : relativePath;
    while (cleaned.startsWith("/")) cleaned = cleaned.substring(1);
    for (String part : cleaned.split("/")) {
      if ("..".equals(part)) {
        throw new PackageValidationException("invalid package path: " + relativePath);
      }
    }
    Path target = cleaned.isEmpty()
        ? contentRoot.resolve(manifest.entry())
        : contentRoot.resolve(cleaned).normalize();
    if (!target.startsWith(contentRoot)) {
      throw new PackageValidationException("invalid package path: " + relativePath);
    }
    if (Files.isDirectory(target)) {
      target = target.resolve(manifest.entry());
    }
    if (!Files.isRegularFile(target)) {
      throw new PackageNotFoundException("package file not found: " + relativePath);
    }
    byte[] bytes = Files.readAllBytes(target);
    String contentType = Files.probeContentType(target);
    if (contentType == null) {
      String name = target.getFileName().toString();
      if (name.endsWith(".html")) contentType = "text/html; charset=UTF-8";
      else if (name.endsWith(".css")) contentType = "text/css; charset=UTF-8";
      else if (name.endsWith(".js")) contentType = "application/javascript; charset=UTF-8";
      else if (name.endsWith(".json")) contentType = "application/json; charset=UTF-8";
      else if (name.endsWith(".txt")) contentType = "text/plain; charset=UTF-8";
      else contentType = "application/octet-stream";
    }
    Map<String, List<String>> headers = new LinkedHashMap<>();
    headers.put("Content-Type", List.of(contentType));
    return new HostResponse(200, headers, bytes);
  }

  private HostResponse executeGroovy(
      HostRequest request, String packageId, String version, String relativePath)
      throws IOException {
    PackageManifest manifest = provider.manifest(packageId, version);
    Path contentRoot = provider.contentRoot(packageId, version);
    Path scriptFile = contentRoot.resolve(manifest.entry()).normalize();
    if (!scriptFile.startsWith(contentRoot) || !Files.isRegularFile(scriptFile)) {
      throw new PackageNotFoundException("Groovy entry script not found: " + manifest.entry());
    }

    String requestId = UUID.randomUUID().toString();
    Path workspaceDir = provider.workspaceRoot(packageId, version);
    RequestContext context = new RequestContext(
        requestId,
        packageId,
        version,
        request.method(),
        relativePath,
        request.query() == null ? Map.of() : request.query(),
        request.headers() == null ? Map.of() : request.headers(),
        request.body() == null ? "" : request.body(),
        workspaceDir);

    List<String> logLines = new ArrayList<>();
    long started = System.nanoTime();
    int status = 500;
    String error = null;
    HostResponse response;
    try {
      response = groovyRunner.execute(packageId, version, scriptFile, context, logLines);
      status = response.status();
    } catch (Throwable throwable) {
      error = throwable.getMessage() == null
          ? throwable.getClass().getSimpleName()
          : throwable.getMessage();
      response = new HostResponse(
          500,
          Map.of("Content-Type", List.of("text/plain; charset=UTF-8")),
          error.getBytes(StandardCharsets.UTF_8));
    }
    long durationMs = Math.max(0, (System.nanoTime() - started) / 1_000_000);
    try {
      requestLogs.record(new RequestLogEntry(
          requestId,
          packageId,
          version,
          request.method(),
          relativePath,
          status,
          durationMs,
          Instant.now().toString(),
          error,
          List.copyOf(logLines)));
    } catch (IOException ignored) {
      // Request logs are best-effort and must not fail the package response.
    }
    return response;
  }

  private static Target parse(String rawPath) {
    String raw = rawPath == null ? "" : rawPath;
    try {
      raw = java.net.URLDecoder.decode(raw.replace("+", "%2B"), StandardCharsets.UTF_8);
    } catch (IllegalArgumentException ignored) {
      // keep raw path when it cannot be decoded
    }
    int marker = raw.indexOf("/p/");
    String rest;
    if (marker >= 0) {
      rest = raw.substring(marker + 3);
    } else if (raw.startsWith("/p")) {
      rest = raw.substring(2);
    } else {
      rest = raw;
    }
    while (rest.startsWith("/")) rest = rest.substring(1);
    if (rest.isEmpty()) throw new PackageNotFoundException("package not found");
    int slash = rest.indexOf('/');
    String head = slash >= 0 ? rest.substring(0, slash) : rest;
    String path = slash >= 0 ? rest.substring(slash) : "/";
    if (path.isEmpty()) path = "/";
    String packageId = head;
    String version = null;
    int at = head.indexOf('@');
    if (at >= 0) {
      packageId = head.substring(0, at);
      version = head.substring(at + 1);
    }
    if (packageId.isBlank()) throw new PackageNotFoundException("package not found");
    return new Target(packageId, version, path);
  }

  private record Target(String packageId, String version, String path) {}
}
