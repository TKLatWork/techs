package com.example.platform.api;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class PackageControllerTest {

  @Test
  void listsPackages() {
    assertEquals(3, new PackageController().list().size());
  }
}
