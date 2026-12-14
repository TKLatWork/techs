package com.example.platform.host;

import com.example.platform.contract.model.HostResponse;
import com.example.platform.contract.model.RequestContext;
import groovy.lang.Binding;
import groovy.lang.GroovyClassLoader;
import groovy.lang.Script;
import java.io.IOException;
import java.lang.reflect.Proxy;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import tools.jackson.databind.ObjectMapper;

/** Compiles and executes Groovy package scripts using the handle(request, workspace, log) ABI. */
public class GroovyPackageRunner {

  private final ObjectMapper objectMapper;
  private final Map<String, Class<?>> scriptClasses = new ConcurrentHashMap<>();
  private final GroovyClassLoader classLoader =
      new GroovyClassLoader(GroovyPackageRunner.class.getClassLoader());

  public GroovyPackageRunner(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  public void invalidate(String packageId, String version) {
    scriptClasses.remove(packageId + "@" + version);
  }

  public HostResponse execute(
      String packageId,
      String version,
      Path scriptFile,
      RequestContext context,
      List<String> logLines) throws Exception {
    Class<?> scriptClass = scriptClasses.computeIfAbsent(
        packageId + "@" + version,
        key -> compile(packageId, version, scriptFile));
    Script script = (Script) scriptClass.getDeclaredConstructor().newInstance();
    script.setBinding(new Binding());
    Logger logger = capturingLogger(logLines);
    Map<String, Object> requestMap = new LinkedHashMap<>();
    requestMap.put("requestId", context.requestId());
    requestMap.put("packageId", context.packageId());
    requestMap.put("version", context.version());
    requestMap.put("method", context.method());
    requestMap.put("path", context.path());
    requestMap.put("query", context.query());
    requestMap.put("headers", context.headers());
    requestMap.put("body", context.body());
    Object result = script.invokeMethod(
        "handle", new Object[] {requestMap, context.workspaceDir().toFile(), logger});
    return toResponse(result);
  }

  private Class<?> compile(String packageId, String version, Path scriptFile) {
    try {
      String source = Files.readString(scriptFile, StandardCharsets.UTF_8);
      return classLoader.parseClass(source, packageId + "-" + version + ".groovy");
    } catch (IOException exception) {
      throw new IllegalStateException("Unable to read Groovy script: " + scriptFile, exception);
    }
  }

  private HostResponse toResponse(Object result) throws IOException {
    if (result instanceof HostResponse hostResponse) return hostResponse;
    if (result instanceof byte[] bytes) {
      return new HostResponse(200, Map.of("Content-Type", List.of("application/octet-stream")), bytes);
    }
    if (result instanceof String text) {
      return new HostResponse(
          200,
          Map.of("Content-Type", List.of("text/plain")),
          text.getBytes(StandardCharsets.UTF_8));
    }
    if (!(result instanceof Map<?, ?> map)) {
      if (result == null) return new HostResponse(200, Map.of(), new byte[0]);
      return new HostResponse(
          200,
          Map.of("Content-Type", List.of("application/json")),
          objectMapper.writeValueAsBytes(result));
    }

    int status = 200;
    Object statusValue = map.get("status");
    if (statusValue instanceof Number number) status = number.intValue();
    else if (statusValue != null) status = Integer.parseInt(String.valueOf(statusValue));

    Map<String, List<String>> headers = new LinkedHashMap<>();
    Object headerValue = map.get("headers");
    if (headerValue instanceof Map<?, ?> headerMap) {
      headerMap.forEach((key, value) -> {
        List<String> values = new ArrayList<>();
        if (value instanceof Iterable<?> iterable) {
          iterable.forEach(item -> values.add(String.valueOf(item)));
        } else if (value != null) {
          values.add(String.valueOf(value));
        }
        headers.put(String.valueOf(key), values);
      });
    }

    Object bodyObject = map.get("body");
    byte[] body;
    boolean serializedJson = false;
    if (bodyObject == null) {
      body = new byte[0];
    } else if (bodyObject instanceof byte[] bytes) {
      body = bytes;
    } else if (bodyObject instanceof String text) {
      body = text.getBytes(StandardCharsets.UTF_8);
    } else {
      body = objectMapper.writeValueAsBytes(bodyObject);
      serializedJson = true;
    }
    if (serializedJson && headers.keySet().stream().noneMatch("content-type"::equalsIgnoreCase)) {
      headers.put("Content-Type", List.of("application/json"));
    }
    return new HostResponse(status, headers, body);
  }

  private static Logger capturingLogger(List<String> logLines) {
    return (Logger) Proxy.newProxyInstance(
        Logger.class.getClassLoader(),
        new Class<?>[] {Logger.class},
        (proxy, method, args) -> {
          String name = method.getName();
          if ("getName".equals(name)) return "package-host";
          if ("toString".equals(name)) return "PackageRequestLogger";
          if ("hashCode".equals(name)) return System.identityHashCode(proxy);
          if ("equals".equals(name)) return proxy == (args != null && args.length > 0 ? args[0] : null);
          if (name.startsWith("is") && name.endsWith("Enabled")) return true;
          boolean logCall = "trace".equals(name) || "debug".equals(name)
              || "info".equals(name) || "warn".equals(name) || "error".equals(name);
          if (logCall && args != null && args.length > 0 && args[0] instanceof String message) {
            logLines.add(name.toUpperCase() + " " + format(message, args));
          }
          return null;
        });
  }

  private static String format(String message, Object[] args) {
    String result = message;
    for (int index = 1; index < args.length; index += 1) {
      int placeholder = result.indexOf("{}");
      if (placeholder < 0) break;
      result = result.substring(0, placeholder) + String.valueOf(args[index])
          + result.substring(placeholder + 2);
    }
    if (args.length > 1 && args[args.length - 1] instanceof Throwable throwable) {
      result += " " + throwable;
    }
    return result;
  }
}
