package com.example.platform.support;

import org.springframework.context.annotation.ImportSelector;
import org.springframework.core.type.AnnotationMetadata;
import org.springframework.util.ClassUtils;

/** Imports CoreApplication when hosted in core-app, otherwise the standalone test app. */
public class PlatformApiTestConfigSelector implements ImportSelector {

  @Override
  public String[] selectImports(AnnotationMetadata importingClassMetadata) {
    if (ClassUtils.isPresent("com.example.core.app.CoreApplication", null)) {
      return new String[] {"com.example.core.app.CoreApplication"};
    }
    return new String[] {"com.example.platform.support.PlatformApiTestApplication"};
  }
}
