package com.example.platform.support;

import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

/** Test configuration that selects the standalone app or hosting CoreApplication. */
@Configuration
@Import(PlatformApiTestConfigSelector.class)
public class PlatformApiTestConfig {
}
