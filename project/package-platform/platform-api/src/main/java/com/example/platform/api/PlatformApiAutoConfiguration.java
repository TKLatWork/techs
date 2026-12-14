package com.example.platform.api;

import com.example.common.path.DataPaths;
import com.example.platform.contract.PackageHostApi;
import com.example.platform.contract.RequestLogApi;
import com.example.platform.contract.WorkspaceApi;
import com.example.platform.host.GroovyPackageRunner;
import com.example.platform.host.PackageHostService;
import com.example.platform.provider.PackageArchiveValidator;
import com.example.platform.provider.ResourcePackageProvider;
import com.example.platform.runtime.PackageLifecycleService;
import com.example.platform.runtime.PackageRegistry;
import com.example.platform.runtime.ResourceRequestLogStore;
import com.example.platform.runtime.ResourceWorkspaceService;
import com.example.resource.api.storage.Storage;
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
  public ResourcePackageProvider packageProvider(
      Storage storage,
      PackageArchiveValidator validator,
      ObjectMapper objectMapper) {
    return new ResourcePackageProvider(storage, validator, objectMapper);
  }

  @Bean
  public PackageRegistry packageRegistry(Storage storage) {
    return new PackageRegistry(storage);
  }

  @Bean
  public PackageLifecycleService packageLifecycleService(
      ResourcePackageProvider provider, PackageRegistry registry) {
    return new PackageLifecycleService(provider, provider, registry);
  }

  @Bean
  public RequestLogApi requestLogApi(Storage storage) {
    return new ResourceRequestLogStore(storage);
  }

  @Bean
  public WorkspaceApi workspaceApi(Storage storage) {
    return new ResourceWorkspaceService(storage);
  }

  @Bean
  public GroovyPackageRunner groovyPackageRunner(ObjectMapper objectMapper) {
    return new GroovyPackageRunner(objectMapper);
  }

  @Bean
  public PackageHostApi packageHostApi(
      ResourcePackageProvider provider,
      PackageLifecycleService lifecycle,
      GroovyPackageRunner groovyRunner,
      RequestLogApi requestLogs) {
    return new PackageHostService(provider, lifecycle, groovyRunner, requestLogs);
  }
}
