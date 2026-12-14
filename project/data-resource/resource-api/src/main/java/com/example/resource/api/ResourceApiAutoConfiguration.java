package com.example.resource.api;

import com.example.common.path.DataPaths;
import com.example.resource.api.storage.NitriteStorage;
import com.example.resource.api.storage.Storage;
import java.io.IOException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;

@AutoConfiguration
@Import({ResourceController.class, ResourceWebController.class})
public class ResourceApiAutoConfiguration {

  @Bean
  public Storage storage(
      @Value("${resource.store.dir:./data/resources}") String directory) throws IOException {
    return new NitriteStorage(DataPaths.resolve(directory, "./data/resources"));
  }
}
