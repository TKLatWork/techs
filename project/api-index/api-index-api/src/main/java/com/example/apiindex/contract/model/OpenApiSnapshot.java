package com.example.apiindex.contract.model;

public record OpenApiSnapshot(
    String title,
    String version,
    String description,
    String serverUrl,
    int pathCount,
    String fetchedAt) {}
