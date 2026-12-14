package com.example.resource.api;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ResourceWebController {

  @GetMapping({"/data-resource", "/data-resource/"})
  public String index() {
    return "forward:/data-resource/index.html";
  }
}
