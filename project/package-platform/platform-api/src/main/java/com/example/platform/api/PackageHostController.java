package com.example.platform.api;

import com.example.platform.contract.PackageHostApi;
import com.example.platform.contract.model.HostRequest;
import com.example.platform.contract.model.HostResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** HTTP entry point for packages hosted under /p. */
@RestController
@RequestMapping("/p")
public class PackageHostController {

  private final PackageHostApi host;

  public PackageHostController(PackageHostApi host) {
    this.host = host;
  }

  @RequestMapping("/**")
  public ResponseEntity<byte[]> handle(HttpServletRequest request) throws IOException {
    Map<String, String> query = new LinkedHashMap<>();
    request.getParameterMap().forEach((key, values) -> {
      query.put(key, values != null && values.length > 0 ? values[0] : "");
    });

    Map<String, List<String>> headers = new LinkedHashMap<>();
    Enumeration<String> headerNames = request.getHeaderNames();
    if (headerNames != null) {
      while (headerNames.hasMoreElements()) {
        String name = headerNames.nextElement();
        List<String> values = new ArrayList<>();
        Enumeration<String> headerValues = request.getHeaders(name);
        while (headerValues.hasMoreElements()) values.add(headerValues.nextElement());
        headers.put(name, values);
      }
    }

    byte[] bodyBytes = request.getInputStream().readAllBytes();
    String body = bodyBytes.length == 0 ? "" : new String(bodyBytes, StandardCharsets.UTF_8);
    HostRequest hostRequest = new HostRequest(
        request.getMethod(), request.getRequestURI(), query, headers, body);
    HostResponse response = host.handle(hostRequest);

    HttpHeaders outputHeaders = new HttpHeaders();
    if (response.headers() != null) {
      response.headers().forEach((name, values) -> {
        if (name != null && values != null) outputHeaders.put(name, new ArrayList<>(values));
      });
    }
    byte[] responseBody = response.body() == null ? new byte[0] : response.body();
    return ResponseEntity.status(response.status())
        .headers(outputHeaders)
        .body(responseBody);
  }
}
