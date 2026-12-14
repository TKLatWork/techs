package com.example.apiindex.openapi;

import com.example.apiindex.contract.model.ApiItemDraft;
import com.example.apiindex.contract.model.OpenApiUrlRequest;

public interface OpenApiImporter {
  com.example.apiindex.contract.model.ApiItem importFile(
      org.springframework.web.multipart.MultipartFile file, ApiItemDraft overrides);
  com.example.apiindex.contract.model.ApiItem importUrl(OpenApiUrlRequest request);
}
