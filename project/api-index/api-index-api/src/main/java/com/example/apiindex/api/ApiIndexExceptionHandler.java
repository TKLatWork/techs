package com.example.apiindex.api;

import com.example.apiindex.common.ApiIndexException;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiIndexExceptionHandler {

  @ExceptionHandler(ApiIndexException.class)
  public ResponseEntity<Map<String, Object>> handle(ApiIndexException exception) {
    return ResponseEntity.status(exception.status())
        .body(Map.of("error", exception.getMessage() == null ? "error" : exception.getMessage()));
  }

  @ExceptionHandler(IllegalArgumentException.class)
  public ResponseEntity<Map<String, Object>> badRequest(IllegalArgumentException exception) {
    return ResponseEntity.badRequest()
        .body(Map.of("error", exception.getMessage() == null ? "bad request" : exception.getMessage()));
  }
}
