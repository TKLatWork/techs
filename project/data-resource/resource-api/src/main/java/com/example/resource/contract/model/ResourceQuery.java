/*
 * Contract: API
 * File: ResourceQuery
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.7.3
 * Change requires user approval.
 */
package com.example.resource.contract.model;

import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Typed query for find operations: meta/value filters plus sort orders.
 *
 * <p>Meta fields ({@code id}, {@code app}, {@code type}, {@code createdAt}, {@code updatedAt})
 * are typed; additional value filters live in {@link #fields}. All filters are combined with AND,
 * and sort orders apply in list order.
 */
@Getter
@Setter
@NoArgsConstructor
public class ResourceQuery {

  private String id;
  private String app;
  private String type;
  private String createdAt;
  private String updatedAt;
  private List<FieldFilter> fields = new ArrayList<>();
  private List<SortOrder> sort = new ArrayList<>();

  public void setFields(List<FieldFilter> fields) {
    this.fields = fields == null ? new ArrayList<>() : fields;
  }

  public void setSort(List<SortOrder> sort) {
    this.sort = sort == null ? new ArrayList<>() : sort;
  }
}
