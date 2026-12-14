package com.example.resource.support;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

/** Test configuration that selects the standalone app or the hosting CoreApplication. */
@Configuration
@Import(ResourceApiTestConfigSelector.class)
public class ResourceApiTestConfig {
}
