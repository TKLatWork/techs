package com.example.platform.api;

import com.example.platform.provider.PackageConflictException;
import com.example.platform.provider.PackageNotFoundException;
import com.example.platform.provider.PackageValidationException;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Maps package-host exceptions to HTTP error responses. */
@RestControllerAdvice
public class ApiExceptionHandler {

  @ExceptionHandler(PackageValidationException.class)
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public Map<String, Object> validation(PackageValidationException exception) {
    return error(exception);
  }

  @ExceptionHandler(PackageNotFoundException.class)
  @ResponseStatus(HttpStatus.NOT_FOUND)
  public Map<String, Object> notFound(PackageNotFoundException exception) {
    return error(exception);
  }

  @ExceptionHandler(PackageConflictException.class)
  @ResponseStatus(HttpStatus.CONFLICT)
  public Map<String, Object> conflict(PackageConflictException exception) {
    return error(exception);
  }

  @ExceptionHandler(IllegalArgumentException.class)
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  public Map<String, Object> badRequest(IllegalArgumentException exception) {
    return error(exception);
  }

  private static Map<String, Object> error(Exception exception) {
    String message = exception.getMessage() == null
        ? exception.getClass().getSimpleName()
        : exception.getMessage();
    return Map.of("error", message);
  }
}
