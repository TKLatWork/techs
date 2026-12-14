/*
 * Contract: API
 * File: ResourceApi
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.8.0
 * Change requires user approval.
 */
package com.example.resource.contract;

import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.contract.model.ResourceOptions;
import com.example.resource.contract.model.ResourcePage;
import com.example.resource.contract.model.ResourceQuery;
import java.io.IOException;
import java.util.List;
import org.springframework.http.ResponseEntity;

/**
 * Contract for the generic JSON resource API served under /data-resource/api.
 *
 * <p>Documents are grouped by {@code app}. Find and option operations accept a typed
 * {@link ResourceQuery} covering meta fields, document value filters, and sort orders. The
 * controller implements this interface; implementation types stay in
 * {@code com.example.resource.api}.
 */
public interface ResourceApi {

  List<String> apps() throws IOException;

  List<ResourceDocument> findAll(String app, ResourceQuery query) throws IOException;

  ResourcePage findPage(String app, ResourceQuery query, int page, int size) throws IOException;

  ResourceOptions options(String app, String field, ResourceQuery query) throws IOException;

  ResponseEntity<ResourceDocument> create(String app, ResourceDocument document) throws IOException;

  ResponseEntity<ResourceDocument> findById(String app, String id) throws IOException;

  ResponseEntity<ResourceDocument> update(String app, String id, ResourceDocument document)
      throws IOException;

  ResponseEntity<Void> delete(String app, String id) throws IOException;
}
