package com.example.apiindex.contract.model;

import java.util.List;
import java.util.Map;

public record ApiItem(
    String id,
    String title,
    String description,
    String baseUrl,
    String docsUrl,
    String uiUrl,
    List<String> tags,
    String version,
    ApiItemSource source,
    boolean enabled,
    int order,
    OpenApiSnapshot openApi,
    Map<String, HateoasLink> links) {

  public ApiItem withLinks(Map<String, HateoasLink> newLinks) {
    return new ApiItem(id, title, description, baseUrl, docsUrl, uiUrl, tags, version,
        source, enabled, order, openApi, newLinks);
  }

  public ApiItem withoutLinks() {
    return withLinks(null);
  }
}
