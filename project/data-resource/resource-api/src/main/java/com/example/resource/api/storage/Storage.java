package com.example.resource.api.storage;

import com.example.resource.contract.model.ResourceDocument;
import com.example.resource.contract.model.ResourceOptions;
import com.example.resource.contract.model.ResourcePage;
import com.example.resource.contract.model.ResourceQuery;
import java.util.List;
import java.util.Optional;

/** Storage port for app-scoped resource documents. */
public interface Storage extends AutoCloseable {

  List<String> apps();

  List<ResourceDocument> findAll(String app, ResourceQuery query);

  ResourcePage findPage(String app, ResourceQuery query, int page, int size);

  ResourceOptions options(String app, String field, ResourceQuery query);

  Optional<ResourceDocument> findById(String app, String id);

  ResourceDocument create(String app, ResourceDocument document);

  Optional<ResourceDocument> update(String app, String id, ResourceDocument document);

  ResourceDocument uploadFile(
      String app,
      String id,
      String path,
      String ownerId,
      String packageId,
      String version,
      String filename,
      String mimeType,
      byte[] content);

  Optional<ResourceDocument> replaceFile(
      String app, String id, String filename, String mimeType, byte[] content);

  Optional<byte[]> readFileContent(String app, String id);

  boolean delete(String app, String id);

  void clear();

  @Override
  void close();
}
