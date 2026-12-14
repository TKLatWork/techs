package com.example.platform.api;

import com.example.platform.contract.RequestLogApi;
import com.example.platform.contract.model.RequestLogEntry;
import com.example.platform.contract.model.RequestLogFilter;
import com.example.platform.provider.PackageNotFoundException;
import java.io.IOException;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Backend package request log endpoints. */
@RestController
@RequestMapping("/api/packages/{id}/logs")
public class RequestLogController {

  private final RequestLogApi requestLogs;

  public RequestLogController(RequestLogApi requestLogs) {
    this.requestLogs = requestLogs;
  }

  @GetMapping
  public List<RequestLogEntry> list(
      @PathVariable String id,
      @RequestParam(required = false) String version,
      @RequestParam(required = false) Integer status,
      @RequestParam(required = false) String method,
      @RequestParam(required = false) String path,
      @RequestParam(required = false) Integer page,
      @RequestParam(required = false) Integer size) throws IOException {
    return requestLogs.list(id, new RequestLogFilter(version, status, method, path, page, size));
  }

  @GetMapping("/{requestId}")
  public RequestLogEntry detail(@PathVariable String id, @PathVariable String requestId)
      throws IOException {
    return requestLogs.find(id, requestId)
        .orElseThrow(() -> new PackageNotFoundException("request log not found: " + requestId));
  }
}
