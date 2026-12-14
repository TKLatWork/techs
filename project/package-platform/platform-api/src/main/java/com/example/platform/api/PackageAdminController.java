package com.example.platform.api;

import com.example.platform.contract.PackageAdminApi;
import com.example.platform.contract.PackageProvider;
import com.example.platform.contract.model.PackageArchive;
import com.example.platform.contract.model.PackageDetail;
import com.example.platform.contract.model.PackageSummary;
import com.example.platform.contract.model.PackageVersion;
import com.example.platform.contract.model.SwitchVersionRequest;
import com.example.platform.provider.PackageValidationException;
import com.example.platform.runtime.PackageLifecycleService;
import java.io.IOException;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** REST implementation of {@link PackageAdminApi}. */
@RestController
@RequestMapping("/api/packages")
public class PackageAdminController implements PackageAdminApi {

  private final PackageLifecycleService lifecycle;
  private final PackageProvider provider;

  public PackageAdminController(PackageLifecycleService lifecycle, PackageProvider provider) {
    this.lifecycle = lifecycle;
    this.provider = provider;
  }

  @Override
  @GetMapping
  public List<PackageSummary> listPackages() throws IOException {
    return lifecycle.listPackages();
  }

  @Override
  @GetMapping("/{packageId}")
  public PackageDetail getPackage(@PathVariable String packageId) throws IOException {
    return lifecycle.detail(packageId);
  }

  @Override
  @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  @ResponseStatus(HttpStatus.CREATED)
  public PackageVersion submitPackage(@RequestParam("file") MultipartFile archive)
      throws IOException {
    if (archive == null || archive.isEmpty()) {
      throw new PackageValidationException("package ZIP file is required");
    }
    return provider.store(new PackageArchive(archive.getOriginalFilename(), archive.getBytes()));
  }

  @Override
  @GetMapping("/{packageId}/versions")
  public List<PackageVersion> listVersions(@PathVariable String packageId) throws IOException {
    if (provider.versions(packageId).isEmpty()) {
      return lifecycle.versions(packageId);
    }
    return lifecycle.versions(packageId);
  }

  @Override
  @PostMapping("/{packageId}/versions/{version}/load")
  public PackageVersion loadVersion(
      @PathVariable String packageId, @PathVariable String version) throws IOException {
    return lifecycle.loadVersion(packageId, version);
  }

  @Override
  @PostMapping("/{packageId}/unload")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void unloadPackage(@PathVariable String packageId) throws IOException {
    lifecycle.unloadPackage(packageId);
  }

  @Override
  @PostMapping("/{packageId}/switch")
  public PackageVersion switchVersion(
      @PathVariable String packageId, @RequestBody SwitchVersionRequest request) throws IOException {
    return lifecycle.switchVersion(packageId, request);
  }

  @Override
  @DeleteMapping("/{packageId}/versions/{version}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void deleteVersion(@PathVariable String packageId, @PathVariable String version)
      throws IOException {
    lifecycle.deleteVersion(packageId, version);
  }
}
