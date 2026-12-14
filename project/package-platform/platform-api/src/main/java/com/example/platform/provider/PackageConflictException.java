package com.example.platform.provider;

/** Raised when a package or version operation conflicts with existing state. */
public class PackageConflictException extends RuntimeException {

  public PackageConflictException(String message) {
    super(message);
  }
}
