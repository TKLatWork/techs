/*
 * Contract: Package Contracts
 * File: RequestLogApi
 * Spec: doc/spec-changes/package-host/assets/modules-data.js#package-contracts
 * Version: 0.1.0
 * Change requires user approval.
 */
package com.example.platform.contract;

import com.example.platform.contract.model.RequestLogEntry;
import com.example.platform.contract.model.RequestLogFilter;
import java.io.IOException;
import java.util.List;
import java.util.Optional;

/** Query and recording contract for backend package request logs. */
public interface RequestLogApi {

  void record(RequestLogEntry entry) throws IOException;

  List<RequestLogEntry> list(String packageId, RequestLogFilter filter) throws IOException;

  Optional<RequestLogEntry> find(String packageId, String requestId) throws IOException;
}
