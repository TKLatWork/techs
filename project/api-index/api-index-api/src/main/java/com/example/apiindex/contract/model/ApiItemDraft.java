package com.example.apiindex.contract.model;

import java.util.List;

public record ApiItemDraft(
    String id,
    String title,
    String description,
    String baseUrl,
    String docsUrl,
    String uiUrl,
    List<String> tags,
    String version,
    Boolean enabled,
    Integer order) {}
