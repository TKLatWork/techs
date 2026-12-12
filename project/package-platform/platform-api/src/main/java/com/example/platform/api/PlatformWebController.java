package com.example.platform.api;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class PlatformWebController {

  @GetMapping({"/platform", "/platform/"})
  public String index() {
    return "forward:/platform/index.html";
  }
}
