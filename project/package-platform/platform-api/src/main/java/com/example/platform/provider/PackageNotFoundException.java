package com.example.platform.provider;

/** Raised when a package or version cannot be found. */
public class PackageNotFoundException extends RuntimeException {

  public PackageNotFoundException(String message) {
    super(message);
  }
}
