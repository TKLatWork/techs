package com.example.platform.api;

import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.context.annotation.Import;

@AutoConfiguration
@Import({PackageController.class, PlatformWebController.class})
public class PlatformApiAutoConfiguration {
}
