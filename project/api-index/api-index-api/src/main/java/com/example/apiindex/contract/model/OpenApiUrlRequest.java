package com.example.apiindex.contract.model;

import java.util.List;

public record OpenApiUrlRequest(
    String url,
    String id,
    String title,
    String description,
    String baseUrl,
    List<String> tags) {}
