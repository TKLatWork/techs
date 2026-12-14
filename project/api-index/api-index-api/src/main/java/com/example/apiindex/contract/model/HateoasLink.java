package com.example.apiindex.contract.model;

public record HateoasLink(String href, Boolean templated, String title) {
  public static HateoasLink of(String href) {
    return new HateoasLink(href, null, null);
  }
}
