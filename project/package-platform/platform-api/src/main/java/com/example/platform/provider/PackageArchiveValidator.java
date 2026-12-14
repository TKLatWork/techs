package com.example.platform.provider;

import com.example.platform.contract.model.PackageManifest;
import com.example.platform.contract.model.PackageType;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import tools.jackson.databind.ObjectMapper;

/** Validates package ZIP archives and manifests. */
public class PackageArchiveValidator {

  private static final long MAX_TOTAL_BYTES = 50L * 1024 * 1024;
  private static final int MAX_ENTRIES = 5000;
  private static final Pattern ID_PATTERN = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._-]*");
  private static final Pattern VERSION_PATTERN = Pattern.compile("[A-Za-z0-9][A-Za-z0-9._+-]*");

  private final ObjectMapper objectMapper;

  public PackageArchiveValidator(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  public PackageManifest validate(Path zipFile) {
    try (ZipFile zip = new ZipFile(zipFile.toFile())) {
      Map<String, byte[]> manifestBytes = new LinkedHashMap<>();
      long total = 0;
      int count = 0;
      Enumeration<? extends ZipEntry> entries = zip.entries();
      while (entries.hasMoreElements()) {
        ZipEntry entry = entries.nextElement();
        String name = entry.getName();
        validateEntryName(name);
        if (entry.isDirectory()) continue;
        count++;
        if (count > MAX_ENTRIES) {
          throw new PackageValidationException("archive contains too many entries");
        }
        long remaining = MAX_TOTAL_BYTES - total;
        byte[] content = readBounded(zip.getInputStream(entry), remaining);
        total += content.length;
        if ("manifest.json".equals(name)) manifestBytes.put(name, content);
      }
      if (!manifestBytes.containsKey("manifest.json")) {
        throw new PackageValidationException("manifest.json is required at ZIP root");
      }
      PackageManifest manifest = parseManifest(manifestBytes.get("manifest.json"));
      if (!entryExists(zip, manifest.entry())) {
        throw new PackageValidationException("entry not found in archive: " + manifest.entry());
      }
      return manifest;
    } catch (PackageValidationException exception) {
      throw exception;
    } catch (Exception exception) {
      throw new PackageValidationException("invalid package archive: " + exception.getMessage(), exception);
    }
  }

  public PackageManifest readManifest(Path manifestFile) {
    try {
      return parseManifest(Files.readAllBytes(manifestFile));
    } catch (PackageValidationException exception) {
      throw exception;
    } catch (Exception exception) {
      throw new PackageValidationException("invalid package manifest: " + exception.getMessage(), exception);
    }
  }

  private PackageManifest parseManifest(byte[] bytes) {
    try {
      Map<?, ?> raw = objectMapper.readValue(bytes, Map.class);
      String id = requireString(raw, "id");
      String name = requireString(raw, "name");
      String version = requireString(raw, "version");
      String type = requireString(raw, "type");
      String entry = requireString(raw, "entry");
      if (!ID_PATTERN.matcher(id).matches()) {
        throw new PackageValidationException("invalid package id");
      }
      if (!VERSION_PATTERN.matcher(version).matches()) {
        throw new PackageValidationException("invalid package version");
      }
      validateEntryName(entry);
      PackageType packageType;
      if ("static".equalsIgnoreCase(type)) {
        packageType = PackageType.STATIC;
      } else if ("groovy".equalsIgnoreCase(type)) {
        packageType = PackageType.GROOVY;
      } else {
        throw new PackageValidationException("unsupported package type: " + type);
      }
      return new PackageManifest(id, name, version, packageType, entry);
    } catch (PackageValidationException exception) {
      throw exception;
    } catch (Exception exception) {
      throw new PackageValidationException("invalid manifest: " + exception.getMessage(), exception);
    }
  }

  private static String requireString(Map<?, ?> raw, String key) {
    Object value = raw.get(key);
    if (value == null || String.valueOf(value).isBlank()) {
      throw new PackageValidationException("manifest field required: " + key);
    }
    return String.valueOf(value);
  }

  private static void validateEntryName(String name) {
    if (name == null || name.isBlank()) {
      throw new PackageValidationException("empty archive entry name");
    }
    if (name.startsWith("/") || name.startsWith("\\") || name.matches("^[A-Za-z]:.*")) {
      throw new PackageValidationException("absolute path not allowed: " + name);
    }
    if (name.indexOf('\\') >= 0) {
      throw new PackageValidationException("backslash path not allowed: " + name);
    }
    for (String part : name.split("/")) {
      if ("..".equals(part)) {
        throw new PackageValidationException("path traversal not allowed: " + name);
      }
    }
  }

  private static boolean entryExists(ZipFile zip, String entryName) {
    List<String> names = new ArrayList<>();
    Enumeration<? extends ZipEntry> entries = zip.entries();
    while (entries.hasMoreElements()) {
      ZipEntry entry = entries.nextElement();
      if (!entry.isDirectory()) names.add(entry.getName());
    }
    return names.contains(entryName);
  }

  private static byte[] readBounded(InputStream input, long limit) throws IOException {
    try (input) {
      ByteArrayOutputStream output = new ByteArrayOutputStream();
      byte[] buffer = new byte[8192];
      long count = 0;
      int read;
      while ((read = input.read(buffer)) >= 0) {
        count += read;
        if (count > limit) {
          throw new PackageValidationException("archive exceeds maximum size");
        }
        output.write(buffer, 0, read);
      }
      return output.toByteArray();
    }
  }
}
