package com.example.platform.api;

import com.example.common.path.DataPaths;
import com.example.platform.contract.PackageHostApi;
import com.example.platform.contract.RequestLogApi;
import com.example.platform.contract.WorkspaceApi;
import com.example.platform.host.GroovyPackageRunner;
import com.example.platform.host.PackageHostService;
import com.example.platform.provider.FolderPackageProvider;
import com.example.platform.provider.PackageArchiveValidator;
import com.example.platform.runtime.FileRequestLogStore;
import com.example.platform.runtime.PackageLifecycleService;
import com.example.platform.runtime.PackageRegistry;
import com.example.platform.runtime.WorkspaceService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import tools.jackson.databind.ObjectMapper;

@AutoConfiguration
@Import({
    PackageAdminController.class,
    RequestLogController.class,
    WorkspaceController.class,
    PackageHostController.class,
    PlatformWebController.class,
    ApiExceptionHandler.class
})
public class PlatformApiAutoConfiguration {

  @Bean
  public PackageArchiveValidator packageArchiveValidator(ObjectMapper objectMapper) {
    return new PackageArchiveValidator(objectMapper);
  }

  @Bean
  public FolderPackageProvider packageProvider(
      @Value("${package-host.data-dir:data/package-host}") String directory,
      PackageArchiveValidator validator,
      ObjectMapper objectMapper) {
    return new FolderPackageProvider(
        DataPaths.resolve(directory, "data/package-host"), validator, objectMapper);
  }

  @Bean
  public PackageRegistry packageRegistry() {
    return new PackageRegistry();
  }

  @Bean
  public PackageLifecycleService packageLifecycleService(
      FolderPackageProvider provider, PackageRegistry registry) {
    return new PackageLifecycleService(provider, provider, registry);
  }

  @Bean
  public RequestLogApi requestLogApi(
      @Value("${package-host.data-dir:data/package-host}") String directory,
      ObjectMapper objectMapper) {
    return new FileRequestLogStore(
        DataPaths.resolve(directory, "data/package-host"), objectMapper);
  }

  @Bean
  public WorkspaceApi workspaceApi(
      @Value("${package-host.data-dir:data/package-host}") String directory) {
    return new WorkspaceService(DataPaths.resolve(directory, "data/package-host"));
  }

  @Bean
  public GroovyPackageRunner groovyPackageRunner(ObjectMapper objectMapper) {
    return new GroovyPackageRunner(objectMapper);
  }

  @Bean
  public PackageHostApi packageHostApi(
      FolderPackageProvider provider,
      PackageLifecycleService lifecycle,
      GroovyPackageRunner groovyRunner,
      RequestLogApi requestLogs) {
    return new PackageHostService(provider, lifecycle, groovyRunner, requestLogs);
  }
}
