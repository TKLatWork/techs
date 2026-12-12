package com.example.core.app;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class CoreWebController {

  @GetMapping("/")
  public String index() {
    return "forward:/index.html";
  }
}
