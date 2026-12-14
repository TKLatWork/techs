/*
 * Contract: API
 * File: ResourceOptions
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.8.0
 * Change requires user approval.
 */
package com.example.resource.contract.model;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Distinct values for one field, used to build option lists. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ResourceOptions {

  private String field;
  private List<Object> values;
}
