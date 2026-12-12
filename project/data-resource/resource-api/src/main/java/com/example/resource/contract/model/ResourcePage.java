/*
 * Contract: API
 * File: ResourcePage
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.7.3
 * Change requires user approval.
 */
package com.example.resource.contract.model;

import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** One page of resource documents. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ResourcePage {

  private List<ResourceDocument> items;
  private int page;
  private int size;
  private long total;

  public int getTotalPages() {
    return size <= 0 ? 0 : (int) Math.ceil((double) total / size);
  }
}
