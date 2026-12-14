/*
 * Contract: API
 * File: ResourceFileApi
 * Spec: doc/spec-changes/data-resource/assets/modules-data.js#resource-rest-api
 * Version: 0.9.0
 * Change requires user approval.
 */
package com.example.resource.contract;

import com.example.resource.contract.model.ResourceDocument;
import java.io.IOException;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

/** Contract for raw file upload/download APIs backed by the resource store. */
public interface ResourceFileApi {

  ResourceDocument uploadFile(
      String app,
      String id,
      String path,
      String ownerId,
      String packageId,
      String version,
      String filename,
      String mimeType,
      MultipartFile file) throws IOException;

  ResourceDocument replaceFile(
      String app, String id, String filename, String mimeType, MultipartFile file)
      throws IOException;

  ResponseEntity<byte[]> downloadFile(String app, String id) throws IOException;

  ResponseEntity<Void> headFile(String app, String id) throws IOException;
}
