package com.example.platform.api;

import com.example.platform.contract.WorkspaceApi;
import com.example.platform.contract.model.WorkspaceEntry;
import java.io.IOException;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Package workspace browsing and preview endpoints. */
@RestController
@RequestMapping("/api/packages/{id}/workspace")
public class WorkspaceController {

  private final WorkspaceApi workspace;

  public WorkspaceController(WorkspaceApi workspace) {
    this.workspace = workspace;
  }

  @GetMapping
  public List<WorkspaceEntry> list(
      @PathVariable String id,
      @RequestParam(required = false) String version,
      @RequestParam(required = false, defaultValue = "") String path) throws IOException {
    return workspace.list(id, version, path);
  }

  @GetMapping("/file")
  public ResponseEntity<byte[]> file(
      @PathVariable String id,
      @RequestParam(required = false) String version,
      @RequestParam String path) throws IOException {
    byte[] content = workspace.readFile(id, version, path);
    return ResponseEntity.ok()
        .contentType(MediaType.APPLICATION_OCTET_STREAM)
        .body(content);
  }
}
