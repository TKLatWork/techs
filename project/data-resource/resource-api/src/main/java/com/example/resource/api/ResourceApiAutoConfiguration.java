package com.example.resource.api;

import tools.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;

@AutoConfiguration
@Import({ResourceController.class, ResourceWebController.class})
public class ResourceApiAutoConfiguration {

  @Bean
  public ResourceStore resourceStore(
      ObjectMapper objectMapper,
      @Value("${resource.store.dir:./data/resources}") String directory) throws IOException {
    return new ResourceStore(objectMapper, Path.of(directory));
  }
}
