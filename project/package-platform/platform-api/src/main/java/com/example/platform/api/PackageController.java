package com.example.platform.api;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/packages")
public class PackageController {

  @GetMapping
  public List<PackageInfo> list() {
    return List.of(
        new PackageInfo("core-web", "Core React web app"),
        new PackageInfo("platform-web", "Package platform React web app"),
        new PackageInfo("platform-api", "Hosted package platform API"));
  }

  public record PackageInfo(String name, String description) {
  }
}
