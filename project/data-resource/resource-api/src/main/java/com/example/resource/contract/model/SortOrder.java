/*
 * Contract: API
 * File: SortOrder
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.7.3
 * Change requires user approval.
 */
package com.example.resource.contract.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One sort order on a meta or document value field. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SortOrder {

  private String field;
  private String direction = "asc";

  public boolean isDescending() {
    return "desc".equalsIgnoreCase(direction);
  }
}
