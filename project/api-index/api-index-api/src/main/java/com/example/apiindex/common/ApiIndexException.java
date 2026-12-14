package com.example.apiindex.common;

public class ApiIndexException extends RuntimeException {
  private final int status;

  public ApiIndexException(int status, String message) {
    super(message);
    this.status = status;
  }

  public int status() {
    return status;
  }
}
