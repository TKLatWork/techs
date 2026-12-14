package com.example.apiindex.contract;

import java.util.List;
import java.util.Optional;
import com.example.apiindex.contract.model.ApiItem;

public interface ApiItemStore {
  List<ApiItem> list();
  Optional<ApiItem> find(String id);
  ApiItem insert(ApiItem item);
  ApiItem save(ApiItem item);
  boolean delete(String id);
  Optional<String> readOpenApi(String id);
  void writeOpenApi(String id, String json);
  boolean hasOpenApi(String id);
}
