(function () {
  "use strict";

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function clear(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function button(text, className, onClick) {
    var node = el("button", className || "btn btn-sm btn-outline-secondary", text);
    node.type = "button";
    if (onClick) node.addEventListener("click", onClick);
    return node;
  }

  function field(labelText, control) {
    var wrap = el("label", "demo-field");
    wrap.appendChild(el("span", "", labelText));
    wrap.appendChild(control);
    return wrap;
  }

  function textInput(id, placeholder, value) {
    var input = document.createElement("input");
    input.id = id;
    input.type = "text";
    input.placeholder = placeholder || "";
    if (value !== undefined && value !== null) input.value = String(value);
    return input;
  }

  function selectInput(id, values, value) {
    var select = document.createElement("select");
    select.id = id;
    values.forEach(function (item) {
      var option = document.createElement("option");
      if (typeof item === "string") {
        option.value = item;
        option.textContent = item;
      } else {
        option.value = item.value;
        option.textContent = item.label;
      }
      select.appendChild(option);
    });
    if (value !== undefined && value !== null) select.value = String(value);
    return select;
  }

  function seedItems() {
    return [
      {
        id: "api-index",
        title: "API Index",
        description: "HATEOAS entry point for all APIs, including itself.",
        baseUrl: "/api-index/api",
        docsUrl: "/api-index/",
        uiUrl: "/api-index/",
        tags: ["core", "index"],
        version: "0.2.0",
        source: "built-in",
        enabled: true,
        order: 0,
        openapi: true,
        pathCount: 4
      },
      {
        id: "data-resource",
        title: "Data Resource API",
        description: "Resource storage and query API.",
        baseUrl: "/data-resource/api",
        docsUrl: "/data-resource/",
        uiUrl: "/data-resource/",
        tags: ["data", "resources"],
        version: "0.8.0",
        source: "built-in",
        enabled: true,
        order: 1,
        openapi: false,
        pathCount: 0
      },
      {
        id: "package-host",
        title: "Package Host API",
        description: "Static and Groovy package hosting and lifecycle API.",
        baseUrl: "/api/packages",
        docsUrl: "/api-index/api/items/package-host/openapi",
        uiUrl: "/platform/",
        tags: ["packages", "hosting"],
        version: "0.9.0",
        source: "openapi-url",
        enabled: true,
        order: 2,
        openapi: true,
        pathCount: 7
      }
    ];
  }

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "api-item";
  }

  function uniqueId(items, base) {
    var candidate = base;
    var index = 2;
    while (items.some(function (item) { return item.id === candidate; })) {
      candidate = base + "-" + index;
      index += 1;
    }
    return candidate;
  }

  function samplePaths(item) {
    if (item.id === "api-index") {
      return ["GET /api-index/api", "GET /api-index/api/items", "GET /api-index/api/items/{id}", "GET /api-index/api/openapi"];
    }
    if (item.id === "package-host") {
      return [
        "GET /api/packages",
        "POST /api/packages",
        "GET /api/packages/{id}",
        "POST /api/packages/{id}/versions/{version}/load",
        "POST /api/packages/{id}/switch",
        "GET /api/packages/{id}/logs",
        "GET /api/packages/{id}/workspace"
      ];
    }
    return ["Imported OpenAPI paths: " + (item.pathCount || 1) + " operations"];
  }

  function buildDemoSpec(item) {
    if (item && item.spec) return item.spec;
    var title = item.title || item.id;
    var version = item.version || "1.0.0";
    var base = item.baseUrl || "/api";
    var description = item.description || ("OpenAPI view for " + title);
    if (item.id === "api-index") {
      return {
        openapi: "3.0.3",
        info: { title: title, version: version, description: description },
        servers: [{ url: "/api-index" }],
        paths: {
          "/api": { get: { summary: "Single-URL HATEOAS entry point", responses: { "200": { description: "HAL root" } } } },
          "/api/items": {
            get: { summary: "List API items", responses: { "200": { description: "HAL collection" } } },
            post: { summary: "Create manual API item", responses: { "201": { description: "Created" } } }
          },
          "/api/items/{id}": {
            get: { summary: "Get API item", responses: { "200": { description: "HAL item" } } },
            delete: { summary: "Delete API item", responses: { "204": { description: "Deleted" } } }
          },
          "/api/openapi": { get: { summary: "OpenAPI for API Index", responses: { "200": { description: "OpenAPI JSON" } } } }
        }
      };
    }
    if (item.id === "package-host") {
      return {
        openapi: "3.0.3",
        info: { title: title, version: version, description: description },
        servers: [{ url: "/api" }],
        paths: {
          "/packages": {
            get: { summary: "List packages", responses: { "200": { description: "Packages" } } },
            post: { summary: "Submit package ZIP", responses: { "201": { description: "Stored version" } } }
          },
          "/packages/{id}": {
            get: { summary: "Get package detail", responses: { "200": { description: "Package detail" } } },
            delete: { summary: "Delete unloaded package", responses: { "204": { description: "Deleted" } } }
          },
          "/packages/{id}/versions/{version}/load": {
            post: { summary: "Load package version", responses: { "200": { description: "Loaded" } } }
          },
          "/packages/{id}/logs": { get: { summary: "List request logs", responses: { "200": { description: "Logs" } } } },
          "/packages/{id}/workspace": { get: { summary: "Browse workspace", responses: { "200": { description: "Entries" } } } }
        }
      };
    }
    if (item.id === "data-resource") {
      return {
        openapi: "3.0.3",
        info: { title: title, version: version, description: description },
        servers: [{ url: "/data-resource/api" }],
        paths: {
          "/": { get: { summary: "List resources", responses: { "200": { description: "Resources" } } } },
          "/apps": {
            get: { summary: "List resource apps", responses: { "200": { description: "Apps" } } },
            post: { summary: "Create resource app", responses: { "201": { description: "Created" } } }
          }
        }
      };
    }
    var basePath = base.indexOf("http") === 0 ? "/" : base;
    return {
      openapi: "3.0.3",
      info: { title: title, version: version, description: description },
      servers: [{ url: item.source === "openapi-url" ? base : (base.indexOf("http") === 0 ? base : window.location.origin) }],
      paths: {
        "/": { get: { summary: title + " root", responses: { "200": { description: "OK" } } } },
        "/health": { get: { summary: "Health check (demo)", responses: { "200": { description: "OK" } } } }
      }
    };
  }

  function mountSwagger(host, item) {
    var spec = buildDemoSpec(item);
    if (window.SwaggerUIBundle) {
      window.SwaggerUIBundle({
        spec: spec,
        domNode: host,
        deepLinking: false,
        docExpansion: "list",
        defaultModelsExpandDepth: 1,
        layout: "BaseLayout"
      });
    } else {
      host.appendChild(el("pre", "demo-output", JSON.stringify(spec, null, 2)));
    }
  }

  function parseYamlLoose(text) {
    function grab(pattern) {
      var match = text.match(pattern);
      return match ? match[1].trim().replace(/^['"]|['"]$/g, "") : "";
    }
    var title = grab(/^\s*title:\s*(.+)$/m);
    if (!title) throw new Error("Could not find info.title in OpenAPI document");
    var version = grab(/^\s*version:\s*(.+)$/m) || "1.0.0";
    var description = grab(/^\s*description:\s*(.+)$/m);
    var urlMatch = text.match(/servers:\s*[\s\S]*?-\s*url:\s*(.+)/m);
    var serverUrl = urlMatch ? urlMatch[1].trim().replace(/^['"]|['"]$/g, "") : "";
    var pathMatches = text.match(/^\s{2}\/[^:\n]+:/gm) || [];
    return {
      title: title,
      version: version,
      description: description,
      serverUrl: serverUrl,
      tags: [],
      pathCount: pathMatches.length || 1
    };
  }

  function parseOpenApiText(text) {
    var trimmed = String(text || "").trim();
    if (!trimmed) throw new Error("OpenAPI content is empty");
    try {
      var spec = JSON.parse(trimmed);
      var info = spec.info || {};
      if (!info.title) throw new Error("OpenAPI info.title is required");
      var servers = Array.isArray(spec.servers) && spec.servers.length ? spec.servers[0].url : "";
      return {
        title: String(info.title),
        version: String(info.version || "1.0.0"),
        description: String(info.description || ""),
        serverUrl: String(servers || ""),
        tags: Array.isArray(info.tags) ? info.tags.map(function (t) { return t.name || String(t); }) : [],
        pathCount: spec.paths ? Object.keys(spec.paths).length : 0
      };
    } catch (jsonError) {
      if (trimmed.startsWith("{")) throw jsonError;
      return parseYamlLoose(trimmed);
    }
  }

  function mountContracts(root) {
    var models = [
      { name: "HateoasLink", kind: "link", fields: [["href", "string", "Target URL"], ["templated", "boolean", "URI template flag"], ["title", "string", "Human label"]] },
      { name: "ApiItem", kind: "resource", fields: [["id", "string", "Stable slug"], ["title", "string", "Display title"], ["baseUrl", "string", "API base URL"], ["tags", "string[]", "Discovery tags"], ["source", "enum", "built-in | manual | openapi-file | openapi-url"], ["links", "HateoasLink map", "self, base, openapi, docs, ui"]] },
      { name: "OpenApiSnapshot", kind: "spec", fields: [["title", "string", "OpenAPI info.title"], ["version", "string", "OpenAPI info.version"], ["serverUrl", "string", "First server URL"], ["paths", "integer", "Operation count"], ["fetchedAt", "string", "Capture timestamp"]] }
    ];
    var selected = "ApiItem";

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div", "demo-toolbar");
      var title = el("div");
      title.appendChild(el("div", "fw-semibold", "Contract reference demo"));
      title.appendChild(el("div", "demo-muted", "Click models and filter the contract catalog."));
      head.appendChild(title);
      var filter = textInput("contract-demo-filter", "Filter models...", "");
      filter.style.maxWidth = "180px";
      filter.className = "form-control form-control-sm";
      head.appendChild(filter);
      shell.appendChild(head);

      var grid = el("div", "demo-grid two");
      var list = el("div", "demo-grid");
      var detail = el("div", "demo-section");
      grid.appendChild(list);
      grid.appendChild(detail);
      shell.appendChild(grid);
      root.appendChild(shell);

      function renderDetail() {
        clear(detail);
        var model = models.filter(function (item) { return item.name === selected; })[0] || models[0];
        detail.appendChild(el("div", "demo-section-title", model.name + " · " + model.kind));
        var table = el("table", "demo-table");
        var headRow = el("tr");
        ["Field", "Type", "Meaning"].forEach(function (text) { headRow.appendChild(el("th", "", text)); });
        table.appendChild(headRow);
        model.fields.forEach(function (row) {
          var tr = el("tr");
          row.forEach(function (cell) { tr.appendChild(el("td", "", cell)); });
          table.appendChild(tr);
        });
        detail.appendChild(table);
      }

      var cards = [];
      models.forEach(function (model) {
        var card = button("", "demo-card", function () {
          selected = model.name;
          cards.forEach(function (c) { c.classList.toggle("active", c.dataset.model === selected); });
          renderDetail();
        });
        card.dataset.model = model.name;
        card.appendChild(el("strong", "", model.name));
        card.appendChild(el("span", "demo-muted", model.fields.length + " fields · " + model.kind));
        if (model.name === selected) card.classList.add("active");
        cards.push(card);
        list.appendChild(card);
      });
      filter.addEventListener("input", function () {
        var needle = filter.value.trim().toLowerCase();
        cards.forEach(function (card) {
          card.hidden = needle !== "" && card.textContent.toLowerCase().indexOf(needle) < 0;
        });
      });
      renderDetail();
    }

    render();
  }

  function mountStore(root) {
    var items = seedItems();
    var selectedId = "api-index";
    var query = "";
    var flash = "";

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div", "demo-toolbar");
      var title = el("div");
      title.appendChild(el("div", "fw-semibold", "Storage explorer demo"));
      title.appendChild(el("div", "demo-muted", "data/api-index/index.json · data/api-index/openapi/*.json"));
      head.appendChild(title);
      var search = textInput("store-demo-search", "Search items...", query);
      search.className = "form-control form-control-sm";
      search.style.maxWidth = "180px";
      head.appendChild(search);
      shell.appendChild(head);
      if (flash) shell.appendChild(el("p", "demo-message success", flash));

      var grid = el("div", "demo-grid two");
      var left = el("div", "demo-section");
      left.appendChild(el("div", "demo-section-title", "Stored items"));
      var table = el("table", "demo-table");
      var headRow = el("tr");
      ["Item", "Source", "Enabled", "Snapshot", ""].forEach(function (text) { headRow.appendChild(el("th", "", text)); });
      table.appendChild(headRow);
      var tbody = el("tbody");
      table.appendChild(tbody);
      left.appendChild(table);
      var right = el("div", "demo-section");
      grid.appendChild(left);
      grid.appendChild(right);
      shell.appendChild(grid);
      root.appendChild(shell);

      function renderDetail() {
        clear(right);
        var item = items.filter(function (candidate) { return candidate.id === selectedId; })[0];
        if (!item) {
          right.appendChild(el("p", "demo-muted", "Select an item."));
          return;
        }
        right.appendChild(el("div", "demo-section-title", item.id));
        right.appendChild(el("div", "fw-semibold mb-1", item.title));
        right.appendChild(el("p", "demo-muted", item.description || "No description"));
        var fields = [
          ["baseUrl", item.baseUrl],
          ["docsUrl", item.docsUrl || "-"],
          ["uiUrl", item.uiUrl || "-"],
          ["source", item.source],
          ["enabled", item.enabled ? "true" : "false"],
          ["order", String(item.order)],
          ["snapshot", item.openapi ? "data/api-index/openapi/" + item.id + ".json" : "none"]
        ];
        var table = el("table", "demo-table");
        fields.forEach(function (row) {
          var tr = el("tr");
          tr.appendChild(el("td", "", row[0]));
          tr.appendChild(el("td", "", row[1]));
          table.appendChild(tr);
        });
        right.appendChild(table);
      }

      function drawRows() {
        clear(tbody);
        var needle = query.trim().toLowerCase();
        items.filter(function (item) {
          return !needle || (item.id + " " + item.title).toLowerCase().indexOf(needle) >= 0;
        }).forEach(function (item) {
          var tr = el("tr");
          tr.style.cursor = "pointer";
          if (item.id === selectedId) tr.style.background = "#eff6ff";
          var idCell = el("td");
          idCell.appendChild(el("strong", "", item.id));
          var titleDiv = el("div", "demo-muted", item.title);
          idCell.appendChild(titleDiv);
          tr.appendChild(idCell);
          tr.appendChild(el("td", "", item.source));
          var enabledCell = el("td");
          var badge = el("span", "demo-badge " + (item.enabled ? "ok" : "off"), item.enabled ? "enabled" : "disabled");
          enabledCell.appendChild(badge);
          tr.appendChild(enabledCell);
          tr.appendChild(el("td", "", item.openapi ? "stored" : "none"));
          var actionCell = el("td");
          actionCell.appendChild(button(item.enabled ? "Disable" : "Enable", "btn btn-sm btn-outline-secondary", function (event) {
            event.stopPropagation();
            item.enabled = !item.enabled;
            flash = "Updated " + item.id + " enabled=" + item.enabled;
            render();
          }));
          tr.appendChild(actionCell);
          tr.addEventListener("click", function () {
            selectedId = item.id;
            render();
          });
          tbody.appendChild(tr);
        });
      }

      search.addEventListener("input", function () {
        query = search.value;
        drawRows();
        search.focus();
      });
      drawRows();
      renderDetail();
    }

    render();
  }

  function mountImporter(root) {
    var items = seedItems();
    var parsed = null;
    var sourceLabel = "";
    var message = "";
    var messageType = "success";

    function extractFromSpec(spec) {
      var info = spec.info || {};
      if (!info.title) throw new Error("OpenAPI info.title is required");
      var servers = Array.isArray(spec.servers) && spec.servers.length ? spec.servers[0].url : "";
      return {
        title: String(info.title),
        version: String(info.version || "1.0.0"),
        description: String(info.description || ""),
        serverUrl: String(servers || ""),
        tags: Array.isArray(info.tags) ? info.tags.map(function (tag) { return tag.name || String(tag); }) : [],
        pathCount: spec.paths ? Object.keys(spec.paths).length : 0
      };
    }

    function parseLooseYaml(text) {
      var title = text.match(/^\s*title:\s*(.+)$/m);
      if (!title) throw new Error("Missing info.title");
      return {
        title: title[1].trim().replace(/^['"]|['"]$/g, ""),
        version: (text.match(/^\s*version:\s*(.+)$/m) || ["", "1.0.0"])[1].trim(),
        description: (text.match(/^\s*description:\s*(.+)$/m) || ["", ""])[1].trim(),
        serverUrl: (text.match(/url:\s*(.+)$/m) || ["", ""])[1].trim().replace(/^['"]|['"]$/g, ""),
        tags: [],
        pathCount: (text.match(/^\s{2}\/[^:\n]+:/gm) || []).length || 1
      };
    }

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div");
      head.appendChild(el("div", "fw-semibold", "OpenAPI importer demo"));
      head.appendChild(el("div", "demo-muted", "Parse an OpenAPI file or simulate URL import, then confirm the new item."));
      shell.appendChild(head);

      var row = el("div", "demo-grid two");
      var fileBox = el("div", "demo-section");
      fileBox.appendChild(el("div", "demo-section-title", "From OpenAPI file"));
      var fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.id = "importer-demo-file";
      fileInput.accept = ".json,.yaml,.yml";
      fileInput.className = "form-control form-control-sm mb-2";
      fileBox.appendChild(fileInput);
      fileBox.appendChild(button("Parse OpenAPI file", "btn btn-sm btn-primary", function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) {
          message = "Choose an OpenAPI file first.";
          messageType = "error";
          render();
          return;
        }
        file.text().then(function (text) {
          try {
            var meta;
            try {
              meta = extractFromSpec(JSON.parse(text));
            } catch (jsonError) {
              if (String(text).trim().startsWith("{")) throw jsonError;
              meta = parseLooseYaml(text);
            }
            parsed = meta;
            sourceLabel = "file:" + file.name;
            message = "Parsed " + meta.title + " with " + meta.pathCount + " path(s).";
            messageType = "success";
          } catch (error) {
            parsed = null;
            message = "OpenAPI parse failed: " + error.message;
            messageType = "error";
          }
          render();
        });
      }));
      row.appendChild(fileBox);

      var urlBox = el("div", "demo-section");
      urlBox.appendChild(el("div", "demo-section-title", "From OpenAPI URL"));
      var urlInput = textInput("importer-demo-url", "https://example.com/openapi.json", "");
      urlInput.className = "form-control form-control-sm mb-2";
      urlBox.appendChild(urlInput);
      urlBox.appendChild(button("Simulate URL import", "btn btn-sm btn-primary", function () {
        try {
          var raw = urlInput.value.trim();
          if (!raw) throw new Error("Enter an OpenAPI URL");
          var url = new URL(raw, window.location.origin);
          var baseName = url.pathname.split("/").filter(Boolean).pop() || url.hostname;
          var title = baseName.replace(/\.(json|ya?ml)$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
          parsed = {
            title: title || "Imported API",
            version: "1.0.0",
            description: "Simulated import from " + url.href,
            serverUrl: url.origin,
            tags: ["imported"],
            pathCount: 3
          };
          sourceLabel = "url:" + url.href;
          message = "Fetched demo metadata for " + parsed.title + " (no backend).";
          messageType = "success";
        } catch (error) {
          parsed = null;
          message = "URL import failed: " + error.message;
          messageType = "error";
        }
        render();
      }));
      row.appendChild(urlBox);
      shell.appendChild(row);

      if (message) shell.appendChild(el("p", "demo-message " + (messageType === "error" ? "error" : "success"), message));

      if (parsed) {
        var preview = el("div", "demo-section");
        preview.appendChild(el("div", "demo-section-title", "Extracted metadata · " + sourceLabel));
        var table = el("table", "demo-table");
        [["title", parsed.title], ["version", parsed.version], ["serverUrl", parsed.serverUrl || "-"], ["pathCount", String(parsed.pathCount)], ["description", parsed.description || "-"]].forEach(function (rowData) {
          var tr = el("tr");
          tr.appendChild(el("td", "", rowData[0]));
          tr.appendChild(el("td", "", rowData[1]));
          table.appendChild(tr);
        });
        preview.appendChild(table);
        var actions = el("div", "demo-actions mt-2");
        actions.appendChild(button("Confirm import", "btn btn-sm btn-primary", function () {
          var baseId = slugify(parsed.title);
          var id = uniqueId(items, baseId);
          items.push({
            id: id,
            title: parsed.title,
            description: parsed.description,
            baseUrl: parsed.serverUrl || "/" + id,
            docsUrl: "",
            uiUrl: "",
            tags: parsed.tags,
            version: parsed.version,
            source: sourceLabel.indexOf("url:") === 0 ? "openapi-url" : "openapi-file",
            enabled: true,
            order: items.length,
            openapi: true,
            pathCount: parsed.pathCount
          });
          message = "Imported " + id + " from OpenAPI.";
          messageType = "success";
          parsed = null;
          render();
        }));
        actions.appendChild(button("Discard preview", "btn btn-sm btn-outline-secondary", function () {
          parsed = null;
          message = "Preview discarded.";
          messageType = "success";
          render();
        }));
        preview.appendChild(actions);
        shell.appendChild(preview);
      }

      var list = el("div", "demo-section");
      list.appendChild(el("div", "demo-section-title", "Index items (" + items.length + ")"));
      var itemList = el("div", "d-grid gap-2");
      items.forEach(function (item) {
        var card = el("div", "border rounded p-2 d-flex justify-content-between align-items-center");
        var info = el("div");
        info.appendChild(el("strong", "", item.id));
        info.appendChild(el("div", "demo-muted", item.title + " · " + item.source + " · " + item.baseUrl));
        card.appendChild(info);
        card.appendChild(el("span", "demo-badge " + (item.openapi ? "ok" : ""), item.openapi ? "openapi" : "manual"));
        itemList.appendChild(card);
      });
      list.appendChild(itemList);
      shell.appendChild(list);
      root.appendChild(shell);
    }

    render();
  }

  function mountHateoas(root) {
    var items = seedItems();
    var view = "root";
    var selectedId = "api-index";
    var output = "";

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div");
      head.appendChild(el("div", "fw-semibold", "HATEOAS entry explorer demo"));
      head.appendChild(el("div", "demo-muted", "Start at the single URL and walk _links without guessing paths."));
      shell.appendChild(head);

      var route = view === "root" ? "/api-index/api"
        : view === "items" ? "/api-index/api/items"
          : view === "openapi" ? "/api-index/api/openapi"
            : "/api-index/api/items/" + selectedId;
      var urlBar = el("div", "demo-url-bar");
      urlBar.appendChild(el("span", "demo-badge", "GET"));
      urlBar.appendChild(el("span", "", route));
      shell.appendChild(urlBar);

      var nav = el("div", "demo-actions");
      [["root", "self / root"], ["items", "items"], ["openapi", "openapi"], ["ui", "ui"]].forEach(function (entry) {
        nav.appendChild(button(entry[1], "demo-link-chip", function () {
          if (entry[0] === "ui") {
            view = "root";
            output = "Simulated UI link: /api-index/ (viewer/editor)";
          } else {
            view = entry[0];
            output = "";
          }
          render();
        }));
      });
      shell.appendChild(nav);

      var content = el("div", "demo-section");
      if (view === "root") {
        content.appendChild(el("div", "demo-section-title", "Root _links"));
        var chips = el("div", "demo-actions mb-3");
        [["self", "/api-index/api", "root"], ["items", "/api-index/api/items", "items"], ["openapi", "/api-index/api/openapi", "openapi"], ["ui", "/api-index/", "ui"]].forEach(function (link) {
          chips.appendChild(button(link[0] + " → " + link[1], "demo-link-chip", function () {
            if (link[2] === "ui") {
              output = "Simulated UI link: /api-index/";
            } else {
              view = link[2];
            }
            render();
          }));
        });
        content.appendChild(chips);
        content.appendChild(el("div", "demo-section-title", "Embedded items"));
        var grid = el("div", "row g-2");
        items.filter(function (item) { return item.enabled; }).forEach(function (item) {
          var col = el("div", "col-md-4");
          var card = button("", "demo-card", function () {
            selectedId = item.id;
            view = "item";
            output = "";
            render();
          });
          card.appendChild(el("strong", "", item.title));
          card.appendChild(el("span", "demo-muted", item.id + " · base " + item.baseUrl));
          col.appendChild(card);
          grid.appendChild(col);
        });
        content.appendChild(grid);
      } else if (view === "items") {
        content.appendChild(el("div", "demo-section-title", "GET /api-index/api/items"));
        var table = el("table", "demo-table");
        var headRow = el("tr");
        ["id", "baseUrl", "source", ""].forEach(function (text) { headRow.appendChild(el("th", "", text)); });
        table.appendChild(headRow);
        items.forEach(function (item) {
          var tr = el("tr");
          tr.appendChild(el("td", "", item.id));
          tr.appendChild(el("td", "", item.baseUrl));
          tr.appendChild(el("td", "", item.source));
          var td = el("td");
          td.appendChild(button("GET item", "btn btn-sm btn-outline-primary", function () {
            selectedId = item.id;
            view = "item";
            render();
          }));
          tr.appendChild(td);
          table.appendChild(tr);
        });
        content.appendChild(table);
      } else if (view === "item") {
        var item = items.filter(function (candidate) { return candidate.id === selectedId; })[0] || items[0];
        content.appendChild(el("div", "demo-section-title", "GET /api-index/api/items/" + item.id));
        var header = el("div", "d-flex justify-content-between align-items-start mb-2");
        var info = el("div");
        info.appendChild(el("strong", "", item.title));
        info.appendChild(el("div", "demo-muted", item.description || ""));
        header.appendChild(info);
        header.appendChild(button("Back to root", "btn btn-sm btn-outline-secondary", function () { view = "root"; output = ""; render(); }));
        content.appendChild(header);
        var links = [
          ["self", "/api-index/api/items/" + item.id],
          ["base", item.baseUrl],
          ["openapi", "/api-index/api/items/" + item.id + "/openapi"],
          ["docs", item.docsUrl || "-"],
          ["ui", item.uiUrl || "-"]
        ];
        var linkWrap = el("div", "demo-actions");
        links.forEach(function (link) {
          linkWrap.appendChild(button(link[0] + " → " + link[1], "demo-link-chip", function () {
            if (link[0] === "self") {
              output = "GET " + link[1] + " → HAL item " + item.id;
            } else if (link[0] === "openapi") {
              output = item.openapi
                ? "GET " + link[1] + "\n" + samplePaths(item).join("\n")
                : "No stored OpenAPI snapshot for " + item.id;
            } else {
              output = "Follow " + link[0] + " → " + link[1];
            }
            render();
          }));
        });
        content.appendChild(linkWrap);
      } else if (view === "openapi") {
        content.appendChild(el("div", "demo-section-title", "GET /api-index/api/openapi"));
        content.appendChild(el("pre", "demo-output", JSON.stringify({
          openapi: "3.0.3",
          info: { title: "API Index HATEOAS API", version: "0.2.0" },
          paths: {
            "/api-index/api": { get: { summary: "Single-URL HATEOAS entry point" } },
            "/api-index/api/items": { get: { summary: "List API items" }, post: { summary: "Create manual item" } },
            "/api-index/api/items/{id}": { get: { summary: "Get item" }, put: { summary: "Update item" }, delete: { summary: "Delete item" } },
            "/api-index/api/openapi": { get: { summary: "This document" } }
          }
        }, null, 2)));
      }
      if (output) content.appendChild(el("pre", "demo-output mt-2", output));
      shell.appendChild(content);
      root.appendChild(shell);
    }

    render();
  }

  function mountWeb(root) {
    var items = seedItems();
    var mode = "viewer";
    var selectedId = "api-index";
    var editingId = null;
    var message = "";
    var messageType = "success";

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var header = el("div", "demo-toolbar");
      var title = el("div");
      title.appendChild(el("div", "fw-semibold", "API Index · working demo (no backend)"));
      title.appendChild(el("div", "demo-muted", "Single entry URL: GET /api-index/api · application/hal+json"));
      header.appendChild(title);
      var modes = el("div", "demo-tabs");
      modes.appendChild(button("Viewer", mode === "viewer" ? "active" : "", function () { mode = "viewer"; render(); }));
      modes.appendChild(button("Editor", mode === "editor" ? "active" : "", function () { mode = "editor"; render(); }));
      header.appendChild(modes);
      shell.appendChild(header);

      if (message) shell.appendChild(el("p", "demo-message " + (messageType === "error" ? "error" : "success"), message));

      if (mode === "viewer") renderViewer(shell);
      else renderEditor(shell);
      root.appendChild(shell);
    }

    function renderViewer(shell) {
      var urlBar = el("div", "demo-url-bar");
      urlBar.appendChild(el("span", "demo-badge", "GET"));
      urlBar.appendChild(el("span", "flex-grow-1", "/api-index/api"));
      urlBar.appendChild(el("span", "demo-badge", "application/hal+json"));
      shell.appendChild(urlBar);

      var linksBar = el("div", "demo-actions");
      [["self", "/api-index/api"], ["items", "/api-index/api/items"], ["openapi", "/api-index/api/openapi"], ["ui", "/api-index/"]].forEach(function (link) {
        linksBar.appendChild(button(link[0] + " → " + link[1], "demo-link-chip", function () {
          message = "Following " + link[0] + " → " + link[1];
          messageType = "success";
          render();
        }));
      });
      shell.appendChild(linksBar);

      var grid = el("div", "demo-grid viewer");
      var left = el("div", "demo-grid");
      var right = el("div", "demo-section");
      grid.appendChild(left);
      grid.appendChild(right);
      shell.appendChild(grid);

      items.forEach(function (item) {
        var card = button("", "demo-card" + (item.id === selectedId ? " active" : ""), function () {
          selectedId = item.id;
          message = "";
          render();
        });
        var top = el("div", "d-flex justify-content-between align-items-center gap-2");
        top.appendChild(el("strong", "", item.title));
        top.appendChild(el("span", "demo-badge " + (item.enabled ? "ok" : "off"), item.enabled ? "enabled" : "disabled"));
        card.appendChild(top);
        card.appendChild(el("span", "demo-muted", item.id + " · " + item.baseUrl));
        left.appendChild(card);
      });

      var item = items.filter(function (candidate) { return candidate.id === selectedId; })[0] || items[0];
      var detailHeader = el("div", "d-flex justify-content-between align-items-start gap-2 mb-2");
      var detailInfo = el("div");
      detailInfo.appendChild(el("div", "demo-section-title mb-1", "OpenAPI view · " + item.id));
      detailInfo.appendChild(el("div", "fw-semibold", item.title));
      detailInfo.appendChild(el("div", "demo-muted", item.description || "No description"));
      detailHeader.appendChild(detailInfo);
      var linkChips = el("div", "demo-actions");
      linkChips.appendChild(button("self", "demo-link-chip", function () {
        message = "self → /api-index/api/items/" + item.id;
        messageType = "success";
        render();
      }));
      linkChips.appendChild(button("base", "demo-link-chip", function () {
        message = "base → " + item.baseUrl;
        messageType = "success";
        render();
      }));
      linkChips.appendChild(button("openapi", "demo-link-chip", function () {
        message = "openapi → /api-index/api/items/" + item.id + "/openapi";
        messageType = "success";
        render();
      }));
      detailHeader.appendChild(linkChips);
      right.appendChild(detailHeader);

      var swaggerHost = el("div", "demo-swagger");
      right.appendChild(swaggerHost);
      window.setTimeout(function () {
        if (swaggerHost.isConnected) mountSwagger(swaggerHost, item);
      }, 0);
    }

    function readField(id) {
      var node = root.querySelector("#" + id);
      return node ? node.value.trim() : "";
    }

    function addOrSaveItem() {
      var idValue = readField("web-demo-id");
      var titleValue = readField("web-demo-title");
      var baseUrlValue = readField("web-demo-base");
      if (!idValue || !titleValue || !baseUrlValue) {
        message = "id, title, and baseUrl are required.";
        messageType = "error";
        render();
        return;
      }
      var existing = items.filter(function (item) { return item.id === editingId; })[0];
      if (!existing && items.some(function (item) { return item.id === idValue; })) {
        message = "Duplicate item id: " + idValue;
        messageType = "error";
        render();
        return;
      }
      if (items.some(function (item) { return item.id === idValue && item.id !== editingId; })) {
        message = "Duplicate item id: " + idValue;
        messageType = "error";
        render();
        return;
      }
      var payload = {
        id: idValue,
        title: titleValue,
        baseUrl: baseUrlValue,
        docsUrl: readField("web-demo-docs"),
        uiUrl: readField("web-demo-ui"),
        description: readField("web-demo-desc"),
        tags: readField("web-demo-tags").split(",").map(function (tag) { return tag.trim(); }).filter(Boolean),
        order: Number(readField("web-demo-order") || items.length),
        enabled: root.querySelector("#web-demo-enabled").value === "true"
      };
      if (existing) {
        if (existing.id === "api-index" && idValue !== "api-index") {
          message = "The built-in self item must keep id api-index.";
          messageType = "error";
          render();
          return;
        }
        Object.assign(existing, payload, { id: editingId });
        message = "Updated " + existing.id;
      } else {
        items.push(Object.assign({
          source: "manual",
          version: "1.0.0",
          openapi: false,
          pathCount: 0
        }, payload));
        message = "Added " + payload.id;
      }
      messageType = "success";
      editingId = null;
      render();
    }

    function importFromFile() {
      var input = root.querySelector("#web-demo-file");
      var file = input && input.files && input.files[0];
      if (!file) {
        message = "Choose an OpenAPI JSON/YAML file first.";
        messageType = "error";
        render();
        return;
      }
      file.text().then(function (text) {
        try {
          var meta = parseOpenApiText(text);
          var id = uniqueId(items, slugify(meta.title));
          var specObject = null;
          try {
            var parsedJson = JSON.parse(text);
            if (parsedJson && typeof parsedJson === "object") specObject = parsedJson;
          } catch (ignored) {
            specObject = null;
          }
          items.push({
            id: id,
            title: meta.title,
            description: meta.description,
            baseUrl: meta.serverUrl || "/" + id,
            docsUrl: "/api-index/api/items/" + id + "/openapi",
            uiUrl: "",
            tags: meta.tags,
            version: meta.version,
            source: "openapi-file",
            enabled: true,
            order: items.length,
            openapi: true,
            pathCount: meta.pathCount,
            spec: specObject
          });
          message = "Imported " + id + " from " + file.name + " (" + meta.pathCount + " paths).";
          messageType = "success";
        } catch (error) {
          message = "OpenAPI import failed: " + error.message;
          messageType = "error";
        }
        render();
      });
    }

    function importFromUrl() {
      var raw = readField("web-demo-url");
      try {
        if (!raw) throw new Error("Enter an OpenAPI URL");
        var url = new URL(raw, window.location.origin);
        var fileName = url.pathname.split("/").filter(Boolean).pop() || url.hostname;
        var title = fileName.replace(/\.(json|ya?ml)$/i, "").replace(/[-_]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
        var id = uniqueId(items, slugify(title));
        items.push({
          id: id,
          title: title || "Imported API",
          description: "Simulated OpenAPI URL import from " + url.href,
          baseUrl: url.origin,
          docsUrl: "/api-index/api/items/" + id + "/openapi",
          uiUrl: "",
          tags: ["imported"],
          version: "1.0.0",
          source: "openapi-url",
          enabled: true,
          order: items.length,
          openapi: true,
          pathCount: 3,
          spec: {
            openapi: "3.0.3",
            info: { title: title || "Imported API", version: "1.0.0", description: "Simulated OpenAPI URL import from " + url.href },
            servers: [{ url: url.origin }],
            paths: {
              "/status": { get: { summary: "Status (demo)", responses: { "200": { description: "OK" } } } },
              "/items": {
                get: { summary: "List items (demo)", responses: { "200": { description: "OK" } } },
                post: { summary: "Create item (demo)", responses: { "201": { description: "Created" } } }
              }
            }
          }
        });
        message = "Imported " + id + " from URL (simulated, no backend).";
        messageType = "success";
      } catch (error) {
        message = "URL import failed: " + error.message;
        messageType = "error";
      }
      render();
    }

    function renderEditor(shell) {
      var editing = items.filter(function (item) { return item.id === editingId; })[0] || null;
      var formSection = el("div", "demo-section");
      formSection.appendChild(el("div", "demo-section-title", editing ? "Edit API item · " + editing.id : "Add manual API item"));
      var grid = el("div", "demo-grid form-grid");
      grid.appendChild(field("Item id", textInput("web-demo-id", "my-api", editing ? editing.id : "")));
      grid.appendChild(field("Title", textInput("web-demo-title", "My API", editing ? editing.title : "")));
      grid.appendChild(field("Base URL", textInput("web-demo-base", "/my-api", editing ? editing.baseUrl : "")));
      grid.appendChild(field("Docs URL", textInput("web-demo-docs", "/my-api/docs", editing ? editing.docsUrl : "")));
      grid.appendChild(field("UI URL", textInput("web-demo-ui", "/my-api/", editing ? editing.uiUrl : "")));
      grid.appendChild(field("Tags (comma separated)", textInput("web-demo-tags", "orders, core", editing ? (editing.tags || []).join(", ") : "")));
      grid.appendChild(field("Description", textInput("web-demo-desc", "What this API does", editing ? editing.description : "")));
      grid.appendChild(field("Order", textInput("web-demo-order", "3", editing ? editing.order : items.length)));
      grid.appendChild(field("Enabled", selectInput("web-demo-enabled", [{ value: "true", label: "enabled" }, { value: "false", label: "disabled" }], editing ? String(editing.enabled) : "true")));
      formSection.appendChild(grid);
      var actions = el("div", "demo-actions mt-2");
      actions.appendChild(button(editing ? "Save changes" : "Add item", "btn btn-sm btn-primary", addOrSaveItem));
      if (editing) {
        actions.appendChild(button("Cancel edit", "btn btn-sm btn-outline-secondary", function () {
          editingId = null;
          message = "";
          render();
        }));
      }
      formSection.appendChild(actions);
      shell.appendChild(formSection);

      var importSection = el("div", "demo-section");
      importSection.appendChild(el("div", "demo-section-title", "Import from OpenAPI"));
      var importGrid = el("div", "demo-grid two");
      var fileBox = el("div", "demo-grid");
      var fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.id = "web-demo-file";
      fileInput.accept = ".json,.yaml,.yml";
      fileInput.className = "form-control form-control-sm";
      fileBox.appendChild(field("OpenAPI file (JSON/YAML)", fileInput));
      fileBox.appendChild(button("Import file", "btn btn-sm btn-primary", importFromFile));
      importGrid.appendChild(fileBox);
      var urlBox = el("div", "demo-grid");
      urlBox.appendChild(field("OpenAPI URL", textInput("web-demo-url", "https://example.com/openapi.json", "")));
      urlBox.appendChild(button("Import URL (simulated)", "btn btn-sm btn-primary", importFromUrl));
      importGrid.appendChild(urlBox);
      importSection.appendChild(importGrid);
      shell.appendChild(importSection);

      var tableSection = el("div", "demo-section");
      tableSection.appendChild(el("div", "demo-section-title", "Manage API items"));
      var table = el("table", "demo-table");
      var headRow = el("tr");
      ["id", "title", "baseUrl", "source", "enabled", "actions"].forEach(function (text) { headRow.appendChild(el("th", "", text)); });
      table.appendChild(headRow);
      items.forEach(function (item) {
        var tr = el("tr");
        tr.appendChild(el("td", "", item.id));
        tr.appendChild(el("td", "", item.title));
        tr.appendChild(el("td", "", item.baseUrl));
        tr.appendChild(el("td", "", item.source));
        var enabledCell = el("td");
        enabledCell.appendChild(el("span", "demo-badge " + (item.enabled ? "ok" : "off"), item.enabled ? "enabled" : "disabled"));
        tr.appendChild(enabledCell);
        var actionCell = el("td");
        var actionsWrap = el("div", "demo-actions");
        actionsWrap.appendChild(button("Edit", "btn btn-sm btn-outline-primary", function () {
          editingId = item.id;
          message = "";
          render();
        }));
        actionsWrap.appendChild(button(item.enabled ? "Disable" : "Enable", "btn btn-sm btn-outline-secondary", function () {
          item.enabled = !item.enabled;
          message = "Updated " + item.id + " enabled=" + item.enabled;
          messageType = "success";
          render();
        }));
        var deleteButton = button("Delete", "btn btn-sm btn-outline-danger", function () {
          if (item.id === "api-index") {
            message = "Built-in self item api-index cannot be deleted.";
            messageType = "error";
            render();
            return;
          }
          items = items.filter(function (candidate) { return candidate.id !== item.id; });
          if (selectedId === item.id) selectedId = items.length ? items[0].id : "";
          if (editingId === item.id) editingId = null;
          message = "Deleted " + item.id;
          messageType = "success";
          render();
        });
        if (item.id === "api-index") deleteButton.disabled = true;
        actionsWrap.appendChild(deleteButton);
        actionCell.appendChild(actionsWrap);
        tr.appendChild(actionCell);
        table.appendChild(tr);
      });
      tableSection.appendChild(table);
      shell.appendChild(tableSection);
    }

    render();
  }

  function mountCore(root) {
    var active = "api-index";
    var tabs = [
      { id: "home", label: "Home", url: "/" },
      { id: "platform", label: "Package Platform", url: "/platform/index.html" },
      { id: "data-resource", label: "Data Resource", url: "/data-resource/index.html" },
      { id: "api-index", label: "API Index", url: "/api-index/index.html" }
    ];

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var header = el("div", "demo-toolbar");
      var title = el("div");
      title.appendChild(el("div", "fw-semibold", "Core Web tab shell demo"));
      title.appendChild(el("div", "demo-muted", "Click tabs to switch hosted modules in the shell."));
      header.appendChild(title);
      shell.appendChild(header);

      var tabsBar = el("div", "demo-tabs");
      tabs.forEach(function (tab) {
        tabsBar.appendChild(button(tab.label, tab.id === active ? "active" : "", function () {
          active = tab.id;
          render();
        }));
      });
      shell.appendChild(tabsBar);

      var frame = el("div", "demo-frame");
      var tab = tabs.filter(function (item) { return item.id === active; })[0] || tabs[0];
      if (active === "api-index") {
        var inner = el("div", "demo-grid");
        var urlBar = el("div", "demo-url-bar");
        urlBar.appendChild(el("span", "demo-badge", "GET"));
        urlBar.appendChild(el("span", "", "/api-index/api"));
        inner.appendChild(urlBar);
        var cards = el("div", "demo-actions");
        ["API Index", "Data Resource API", "Package Host API"].forEach(function (name) {
          cards.appendChild(el("span", "demo-link-chip", name));
        });
        inner.appendChild(cards);
        frame.appendChild(inner);
        frame.style.placeItems = "stretch";
      } else {
        frame.appendChild(el("div", "", tab.label + " · " + tab.url));
      }
      shell.appendChild(frame);
      root.appendChild(shell);
    }

    render();
  }

  window.API_INDEX_DRAFT_UI = {
    "api-index-contracts": mountContracts,
    "api-index-store": mountStore,
    "api-index-openapi": mountImporter,
    "api-index-hateoas-api": mountHateoas,
    "api-index-web": mountWeb,
    "api-index-core-integration": mountCore
  };
})();
