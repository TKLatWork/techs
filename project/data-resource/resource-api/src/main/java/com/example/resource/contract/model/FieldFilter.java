/*
 * Contract: API
 * File: FieldFilter
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.7.3
 * Change requires user approval.
 */
package com.example.resource.contract.model;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One filter on a field inside {@link ResourceDocument#values()}. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FieldFilter {

  private String field;
  private String value;
}
