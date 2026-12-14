/*
 * Contract: API
 * File: ResourceDocument
 * Spec: doc/spec-changes/sdd/assets/spec.data.js#api
 * Version: 0.8.0
 * Change requires user approval.
 */
package com.example.resource.contract.model;

import com.fasterxml.jackson.annotation.JsonAnyGetter;
import com.fasterxml.jackson.annotation.JsonAnySetter;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A resource document: defined meta fields ({@code id}, {@code app}, {@code type},
 * {@code createdAt}, {@code updatedAt}) plus arbitrary JSON fields.
 *
 * <p>The arbitrary fields are serialized flat with the meta fields, so the stored JSON stays the
 * document's own shape rather than a nested map or a string.
 */
@Getter
@Setter
@NoArgsConstructor
public class ResourceDocument {

  private String id;
  private String app;
  private String type;
  private String createdAt;
  private String updatedAt;

  @Getter(AccessLevel.NONE)
  @Setter(AccessLevel.NONE)
  private final Map<String, Object> values = new LinkedHashMap<>();

  public ResourceDocument(String id, Map<String, Object> values) {
    this.id = id;
    if (values != null) {
      this.values.putAll(values);
    }
  }

  @JsonAnyGetter
  public Map<String, Object> values() {
    return values;
  }

  @JsonAnySetter
  public void setValue(String key, Object value) {
    values.put(key, value);
  }
}
