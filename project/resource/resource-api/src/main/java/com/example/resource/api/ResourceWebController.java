package com.example.resource.api;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ResourceWebController {

  @GetMapping({"/resource", "/resource/"})
  public String index() {
    return "forward:/resource/index.html";
  }
}
