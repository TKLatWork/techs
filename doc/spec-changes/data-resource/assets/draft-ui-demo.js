(function () {
  "use strict";

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function button(text, className, onClick) {
    var b = el("button", className || "btn btn-sm btn-outline-secondary", text);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }

  function input(id, placeholder, value) {
    var node = document.createElement("input");
    node.id = id;
    node.className = "form-control form-control-sm";
    node.placeholder = placeholder || "";
    if (value !== undefined && value !== null) node.value = String(value);
    return node;
  }

  function seedDocs() {
    return {
      todos: [
        { id: "todo-1", app: "todos", type: "task", title: "Write docs", tag: "work", done: false, createdAt: "2026-12-14T10:00:00Z", updatedAt: "2026-12-14T10:00:00Z" },
        { id: "todo-2", app: "todos", type: "task", title: "Ship feature", tag: "work", done: true, createdAt: "2026-12-14T11:00:00Z", updatedAt: "2026-12-14T12:00:00Z" },
        { id: "todo-3", app: "todos", type: "note", title: "Coffee list", tag: "home", done: false, createdAt: "2026-12-14T13:00:00Z", updatedAt: "2026-12-14T13:00:00Z" }
      ],
      notes: [
        { id: "note-1", app: "notes", type: "note", title: "Release checklist", tag: "ops", createdAt: "2026-12-14T09:00:00Z", updatedAt: "2026-12-14T09:00:00Z" }
      ]
    };
  }

  function mountContracts(root) {
    var models = [
      { name: "ResourceDocument", fields: [["id", "string", "Document id (generated UUID when absent)"], ["app", "string", "Owning app namespace"], ["type", "string", "Document type"], ["createdAt", "string", "Creation timestamp"], ["updatedAt", "string", "Last update timestamp"], ["*", "any", "Arbitrary flat JSON values"]] },
      { name: "ResourceQuery", fields: [["id/app/type/createdAt/updatedAt", "string", "Meta field filters"], ["fields", "FieldFilter[]", "Value field filters (AND)"], ["sort", "SortOrder[]", "Ordered sort directives"]] },
      { name: "FieldFilter", fields: [["field", "string", "Value field name"], ["value", "string", "Expected value"]] },
      { name: "SortOrder", fields: [["field", "string", "Meta or value field"], ["direction", "asc | desc", "Sort direction (default asc)"]] },
      { name: "ResourcePage", fields: [["items", "ResourceDocument[]", "Page items"], ["page/size", "integer", "Page index and size"], ["total", "long", "Total matches"], ["totalPages", "integer", "Computed page count"]] },
      { name: "ResourceOptions", fields: [["field", "string", "Queried field"], ["values", "Object[]", "Distinct values"]] }
    ];
    var selected = "ResourceDocument";

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div", "demo-toolbar");
      var title = el("div");
      title.appendChild(el("div", "fw-semibold", "Contract reference demo"));
      title.appendChild(el("div", "demo-muted", "Filter and click models to inspect fields."));
      head.appendChild(title);
      var filter = input("resource-contract-filter", "Filter models...", "");
      filter.style.maxWidth = "180px";
      head.appendChild(filter);
      shell.appendChild(head);

      var grid = el("div", "demo-grid two");
      var list = el("div", "demo-grid");
      var detail = el("div", "demo-section");
      grid.appendChild(list);
      grid.appendChild(detail);
      shell.appendChild(grid);
      root.appendChild(shell);

      var cards = [];
      function drawDetail() {
        clear(detail);
        var model = models.filter(function (item) { return item.name === selected; })[0] || models[0];
        detail.appendChild(el("div", "demo-section-title", model.name));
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
      models.forEach(function (model) {
        var card = button("", "demo-card" + (model.name === selected ? " active" : ""), function () {
          selected = model.name;
          cards.forEach(function (c) { c.classList.toggle("active", c.dataset.model === selected); });
          drawDetail();
        });
        card.dataset.model = model.name;
        card.appendChild(el("strong", "", model.name));
        card.appendChild(el("span", "demo-muted", model.fields.length + " fields"));
        cards.push(card);
        list.appendChild(card);
      });
      filter.addEventListener("input", function () {
        var needle = filter.value.trim().toLowerCase();
        cards.forEach(function (card) {
          card.hidden = needle !== "" && card.textContent.toLowerCase().indexOf(needle) < 0;
        });
      });
      drawDetail();
    }
    render();
  }

  function mountStore(root) {
    var store = seedDocs();
    var query = "";
    var selected = "todo-1";

    function allDocs() {
      var list = [];
      Object.keys(store).sort().forEach(function (app) {
        store[app].forEach(function (doc) { list.push(doc); });
      });
      return list;
    }

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div", "demo-toolbar");
      var title = el("div");
      title.appendChild(el("div", "fw-semibold", "Storage explorer demo"));
      title.appendChild(el("div", "demo-muted", "data/resources/resources.db · apps: " + Object.keys(store).sort().join(", ")));
      head.appendChild(title);
      var search = input("resource-store-search", "Filter docs...", query);
      search.style.maxWidth = "180px";
      head.appendChild(search);
      shell.appendChild(head);

      var grid = el("div", "demo-grid two");
      var left = el("div", "demo-section");
      left.appendChild(el("div", "demo-section-title", "resources collection"));
      var table = el("table", "demo-table");
      var headRow = el("tr");
      ["app", "id", "type", "title"].forEach(function (text) { headRow.appendChild(el("th", "", text)); });
      table.appendChild(headRow);
      var tbody = el("tbody");
      table.appendChild(tbody);
      left.appendChild(table);
      var right = el("div", "demo-section");
      grid.appendChild(left);
      grid.appendChild(right);
      shell.appendChild(grid);
      root.appendChild(shell);

      function drawDetail() {
        clear(right);
        var doc = allDocs().filter(function (item) { return item.id === selected; })[0];
        if (!doc) return;
        right.appendChild(el("div", "demo-section-title", doc.app + " / " + doc.id));
        var pre = el("pre", "demo-output", JSON.stringify(doc, null, 2));
        right.appendChild(pre);
      }
      function drawRows() {
        clear(tbody);
        var needle = query.trim().toLowerCase();
        allDocs().filter(function (doc) {
          return !needle || (doc.app + " " + doc.id + " " + doc.type + " " + (doc.title || "") + " " + (doc.tag || "")).toLowerCase().indexOf(needle) >= 0;
        }).forEach(function (doc) {
          var tr = el("tr");
          tr.style.cursor = "pointer";
          if (doc.id === selected) tr.style.background = "#eff6ff";
          [doc.app, doc.id, doc.type || "-", doc.title || "-"].forEach(function (value) { tr.appendChild(el("td", "", value)); });
          tr.addEventListener("click", function () { selected = doc.id; render(); });
          tbody.appendChild(tr);
        });
      }
      search.addEventListener("input", function () { query = search.value; drawRows(); search.focus(); });
      drawRows();
      drawDetail();
    }
    render();
  }

  function mountRest(root) {
    var store = seedDocs();
    var endpoints = [
      { id: "apps", method: "GET", path: "/data-resource/api" },
      { id: "list", method: "GET", path: "/data-resource/api/todos" },
      { id: "filter", method: "GET", path: "/data-resource/api/todos?type=task" },
      { id: "page", method: "GET", path: "/data-resource/api/todos/page?page=0&size=2" },
      { id: "options", method: "GET", path: "/data-resource/api/todos/options?field=tag" },
      { id: "get", method: "GET", path: "/data-resource/api/todos/todo-1" },
      { id: "delete", method: "DELETE", path: "/data-resource/api/todos/todo-3" },
      { id: "create", method: "POST", path: "/data-resource/api/todos" }
    ];
    var selected = "list";
    var response = null;
    var body = '{"title":"new task","type":"task","tag":"work"}';

    function execute(endpoint) {
      if (endpoint.id === "apps") return Object.keys(store).sort();
      if (endpoint.id === "list") return store.todos || [];
      if (endpoint.id === "filter") return (store.todos || []).filter(function (doc) { return doc.type === "task"; });
      if (endpoint.id === "page") return { items: (store.todos || []).slice(0, 2), page: 0, size: 2, total: (store.todos || []).length, totalPages: 1 };
      if (endpoint.id === "options") return { field: "tag", values: Array.from(new Set((store.todos || []).map(function (doc) { return doc.tag; }).filter(Boolean))) };
      if (endpoint.id === "get") return (store.todos || []).find(function (doc) { return doc.id === "todo-1"; }) || { error: "not found" };
      if (endpoint.id === "delete") {
        store.todos = (store.todos || []).filter(function (doc) { return doc.id !== "todo-3"; });
        return { status: 204, message: "deleted todo-3" };
      }
      if (endpoint.id === "create") {
        var parsed;
        try { parsed = JSON.parse(body); } catch (error) { return { status: 400, error: error.message }; }
        var now = new Date().toISOString();
        var doc = Object.assign({ id: (store.todos || []).length ? "todo-" + (store.todos.length + 1) : "todo-1", app: "todos", createdAt: now, updatedAt: now }, parsed);
        store.todos = (store.todos || []).concat([doc]);
        return { status: 201, document: doc };
      }
      return {};
    }

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div");
      head.appendChild(el("div", "fw-semibold", "Resource REST explorer demo (no backend)"));
      head.appendChild(el("div", "demo-muted", "Select an endpoint, edit optional JSON body, then Send."));
      shell.appendChild(head);
      var grid = el("div", "demo-grid two");
      var left = el("div", "demo-grid");
      endpoints.forEach(function (endpoint) {
        var card = button("", "demo-card" + (endpoint.id === selected ? " active" : ""), function () {
          selected = endpoint.id;
          response = null;
          render();
        });
        var top = el("div", "demo-actions");
        top.appendChild(el("span", "demo-badge", endpoint.method));
        top.appendChild(el("span", "", endpoint.path));
        card.appendChild(top);
        left.appendChild(card);
      });
      grid.appendChild(left);

      var right = el("div", "demo-section");
      var endpoint = endpoints.filter(function (item) { return item.id === selected; })[0];
      right.appendChild(el("div", "demo-section-title", endpoint.method + " " + endpoint.path));
      if (endpoint.id === "create") {
        var area = el("textarea");
        area.id = "resource-rest-body";
        area.className = "source-editor";
        area.rows = 6;
        area.value = body;
        area.addEventListener("input", function () { body = area.value; });
        right.appendChild(el("label", "demo-field", "Request body"));
        right.appendChild(area);
      }
      var actions = el("div", "demo-actions mt-2");
      actions.appendChild(button("Send", "btn btn-sm btn-primary", function () {
        response = execute(endpoint);
        render();
      }));
      right.appendChild(actions);
      if (response !== null) {
        right.appendChild(el("div", "demo-section-title mt-3", "Response"));
        right.appendChild(el("pre", "demo-output", JSON.stringify(response, null, 2)));
      }
      grid.appendChild(right);
      shell.appendChild(grid);
      root.appendChild(shell);
    }
    render();
  }

  function mountWeb(root) {
    var store = seedDocs();
    var app = "todos";
    var docs = store[app] ? store[app].slice() : [];
    var selectedId = "";
    var editor = '{\n  "title": ""\n}';
    var status = "3 document(s) in todos";
    var filterType = "";
    var sortDir = "asc";
    var page = 0;
    var pageSize = 2;
    var optionsField = "tag";
    var error = "";
    var dirty = false;

    function visibleDocs() {
      var list = (store[app] || []).filter(function (doc) {
        return !filterType || (doc.type || "") === filterType;
      }).slice();
      list.sort(function (a, b) {
        var left = String(a.title || "");
        var right = String(b.title || "");
        return sortDir === "desc" ? right.localeCompare(left) : left.localeCompare(right);
      });
      return list;
    }

    function pageDocs() {
      var list = visibleDocs();
      var totalPages = Math.max(1, Math.ceil(list.length / pageSize));
      if (page >= totalPages) page = totalPages - 1;
      if (page < 0) page = 0;
      return {
        items: list.slice(page * pageSize, page * pageSize + pageSize),
        total: list.length,
        page: page,
        totalPages: totalPages
      };
    }

    function persist() { store[app] = docs.slice(); }

    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var header = el("div");
      header.appendChild(el("div", "fw-semibold", "Resource Console working demo (no backend)"));
      header.appendChild(el("div", "demo-muted", "Redesigned Resource Web: apps, query/filter/sort, paging, options, validation/dirty editor."));
      shell.appendChild(header);

      var toolbar = el("div", "demo-actions");
      var appInput = input("resource-demo-app", "todos", app);
      appInput.style.maxWidth = "130px";
      appInput.addEventListener("input", function () { app = appInput.value; });
      toolbar.appendChild(el("span", "demo-muted", "App"));
      toolbar.appendChild(appInput);
      toolbar.appendChild(button("Query", "btn btn-sm btn-outline-secondary", function () {
        docs = (store[app] || []).slice();
        selectedId = "";
        page = 0;
        error = "";
        status = docs.length + " document(s) in " + app;
        render();
      }));
      var typeSelect = document.createElement("select");
      typeSelect.id = "resource-demo-type";
      typeSelect.className = "form-select form-select-sm";
      typeSelect.style.maxWidth = "120px";
      ["", "task", "note"].forEach(function (value) {
        var option = document.createElement("option");
        option.value = value;
        option.textContent = value || "all types";
        typeSelect.appendChild(option);
      });
      typeSelect.value = filterType;
      typeSelect.addEventListener("change", function () { filterType = typeSelect.value; page = 0; render(); });
      toolbar.appendChild(typeSelect);
      var sortBtn = button("Sort: " + sortDir, "btn btn-sm btn-outline-secondary", function () {
        sortDir = sortDir === "asc" ? "desc" : "asc";
        render();
      });
      toolbar.appendChild(sortBtn);
      var optionsInput = input("resource-demo-options", "field", optionsField);
      optionsInput.style.maxWidth = "90px";
      optionsInput.addEventListener("input", function () { optionsField = optionsInput.value; });
      toolbar.appendChild(optionsInput);
      toolbar.appendChild(button("Options", "btn btn-sm btn-outline-secondary", function () {
        var values = Array.from(new Set(visibleDocs().map(function (doc) { return doc[optionsField]; }).filter(function (v) { return v !== undefined && v !== null; })));
        status = "Options " + optionsField + ": " + (values.length ? values.join(", ") : "(none)");
        render();
      }));
      toolbar.appendChild(button("Format", "btn btn-sm btn-outline-secondary", function () {
        try { editor = JSON.stringify(JSON.parse(editor), null, 2); error = ""; status = "formatted JSON"; }
        catch (err) { error = "Invalid JSON: " + err.message; }
        render();
      }));
      toolbar.appendChild(button("Create", "btn btn-sm btn-primary", function () {
        try {
          var parsed = JSON.parse(editor);
          var now = new Date().toISOString();
          var id = (store[app] || []).length
            ? app.replace(/[^a-z0-9]/gi, "").slice(0, 4).toLowerCase() + "-" + ((store[app] || []).length + 1)
            : "doc-1";
          var doc = Object.assign({ id: id, app: app, createdAt: now, updatedAt: now }, parsed);
          if (!store[app]) store[app] = [];
          store[app].push(doc);
          docs = store[app].slice();
          selectedId = doc.id;
          editor = JSON.stringify(doc, null, 2);
          dirty = false;
          error = "";
          status = "created " + doc.id;
        } catch (err) {
          error = "Invalid JSON: " + err.message;
        }
        render();
      }));
      toolbar.appendChild(button("Save", "btn btn-sm btn-primary", function () {
        if (!selectedId) { error = "select a document first"; render(); return; }
        try {
          var parsed = JSON.parse(editor);
          var updated = (store[app] || []).map(function (doc) {
            if (doc.id !== selectedId) return doc;
            return Object.assign({}, doc, parsed, { id: doc.id, app: app, createdAt: doc.createdAt, updatedAt: new Date().toISOString() });
          });
          store[app] = updated;
          docs = updated.slice();
          editor = JSON.stringify(updated.filter(function (doc) { return doc.id === selectedId; })[0], null, 2);
          dirty = false;
          error = "";
          status = "saved " + selectedId;
        } catch (err) {
          error = "Invalid JSON: " + err.message;
        }
        render();
      }));
      toolbar.appendChild(button("Delete", "btn btn-sm btn-outline-danger", function () {
        if (!selectedId) { error = "select a document first"; render(); return; }
        if (!window.confirm("Delete document " + selectedId + "?")) return;
        store[app] = (store[app] || []).filter(function (doc) { return doc.id !== selectedId; });
        docs = store[app].slice();
        selectedId = "";
        editor = '{\n  "title": ""\n}';
        dirty = false;
        error = "";
        status = "deleted";
        render();
      }));
      shell.appendChild(toolbar);
      shell.appendChild(el("p", "demo-muted", status + (dirty ? " · unsaved changes" : "")));
      if (error) shell.appendChild(el("p", "demo-message error", error));

      var current = pageDocs();
      var pager = el("div", "demo-actions");
      pager.appendChild(el("span", "demo-muted", "Page " + (current.page + 1) + " / " + current.totalPages + " · total " + current.total));
      pager.appendChild(button("Prev", "btn btn-sm btn-outline-secondary", function () { page = Math.max(0, page - 1); render(); }));
      pager.appendChild(button("Next", "btn btn-sm btn-outline-secondary", function () { page = Math.min(current.totalPages - 1, page + 1); render(); }));
      pager.appendChild(button("Size: " + pageSize, "btn btn-sm btn-outline-secondary", function () { pageSize = pageSize === 2 ? 3 : 2; page = 0; render(); }));
      shell.appendChild(pager);

      var panels = el("div", "demo-grid two");
      var docsList = el("div", "demo-grid");
      current.items.forEach(function (doc) {
        var card = button("", "demo-card" + (doc.id === selectedId ? " active" : ""), function () {
          selectedId = doc.id;
          editor = JSON.stringify(doc, null, 2);
          dirty = false;
          error = "";
          render();
        });
        card.appendChild(el("strong", "", doc.id + " · " + (doc.type || "doc")));
        card.appendChild(el("span", "demo-muted", (doc.title || "") + " · " + (doc.updatedAt || "")));
        docsList.appendChild(card);
      });
      if (current.items.length === 0) docsList.appendChild(el("p", "demo-muted", "No documents."));
      panels.appendChild(docsList);
      var editorWrap = el("div", "demo-grid");
      editorWrap.appendChild(el("label", "demo-field", "JSON editor"));
      var area = document.createElement("textarea");
      area.id = "resource-demo-editor";
      area.className = "source-editor";
      area.rows = 14;
      area.spellcheck = false;
      area.value = editor;
      area.addEventListener("input", function () { editor = area.value; dirty = true; });
      editorWrap.appendChild(area);
      panels.appendChild(editorWrap);
      shell.appendChild(panels);
      root.appendChild(shell);
    }
    render();
  }

  function mountIntegration(root) {
    var active = "data-resource";
    var tabs = [
      { id: "home", label: "Home", url: "/" },
      { id: "platform", label: "Package Platform", url: "/platform/index.html" },
      { id: "data-resource", label: "Data Resource", url: "/data-resource/index.html" },
      { id: "api-index", label: "API Index", url: "/api-index/index.html" }
    ];
    function render() {
      clear(root);
      var shell = el("div", "demo-shell");
      var head = el("div", "demo-toolbar");
      var title = el("div");
      title.appendChild(el("div", "fw-semibold", "Core Web tab shell demo"));
      title.appendChild(el("div", "demo-muted", "Switch hosted modules; Data Resource loads the Resource Editor iframe."));
      head.appendChild(title);
      shell.appendChild(head);
      var bar = el("div", "demo-tabs");
      tabs.forEach(function (tab) {
        bar.appendChild(button(tab.label, tab.id === active ? "active" : "", function () { active = tab.id; render(); }));
      });
      shell.appendChild(bar);
      var frame = el("div", "demo-frame");
      var tab = tabs.filter(function (item) { return item.id === active; })[0];
      if (active === "data-resource") {
        var inner = el("div", "demo-grid");
        inner.appendChild(el("div", "demo-url-bar", tab.url));
        var row = el("div", "demo-actions");
        ["Resource Editor", "App query", "JSON CRUD"].forEach(function (label) { row.appendChild(el("span", "demo-link-chip", label)); });
        inner.appendChild(row);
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

  window.DATA_RESOURCE_DRAFT_UI = {
    "resource-contracts": mountContracts,
    "resource-storage": mountStore,
    "resource-rest-api": mountRest,
    "resource-web": mountWeb,
    "resource-integration": mountIntegration
  };
})();
