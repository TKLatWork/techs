package com.example.apiindex.api;

import com.example.apiindex.openapi.DefaultOpenApiImporter;
import com.example.apiindex.openapi.OpenApiImporter;
import com.example.apiindex.service.ApiIndexService;
import com.example.apiindex.store.ResourceApiItemStore;
import com.example.resource.api.storage.Storage;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import tools.jackson.databind.ObjectMapper;

@AutoConfiguration
@Import({
    ApiIndexController.class,
    ApiIndexWebController.class,
    ApiIndexExceptionHandler.class
})
public class ApiIndexAutoConfiguration {

  @Bean
  public ResourceApiItemStore apiItemStore(Storage storage, ObjectMapper objectMapper) {
    return new ResourceApiItemStore(storage, objectMapper);
  }

  @Bean
  public OpenApiImporter openApiImporter(
      ResourceApiItemStore store, ObjectMapper objectMapper) {
    return new DefaultOpenApiImporter(store, objectMapper);
  }

  @Bean
  public ApiIndexService apiIndexService(
      ResourceApiItemStore store, OpenApiImporter importer, ObjectMapper objectMapper) {
    return new ApiIndexService(store, importer, objectMapper);
  }
}
