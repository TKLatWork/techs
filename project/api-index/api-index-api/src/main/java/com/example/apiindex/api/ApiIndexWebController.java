package com.example.apiindex.api;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class ApiIndexWebController {
  @GetMapping({"/api-index", "/api-index/"})
  public String index() {
    return "forward:/api-index/index.html";
  }
}
