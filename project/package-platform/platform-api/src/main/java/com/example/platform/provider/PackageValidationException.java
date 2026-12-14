package com.example.platform.provider;

/** Raised when a submitted package archive or manifest is invalid. */
public class PackageValidationException extends RuntimeException {

  public PackageValidationException(String message) {
    super(message);
  }

  public PackageValidationException(String message, Throwable cause) {
    super(message, cause);
  }
}
