(function () {
  "use strict";

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function renderSwagger(module, host) {
    if (!host || host.dataset.rendered === "true" || !module.apiDef) return;
    host.dataset.rendered = "true";
    if (window.SwaggerUIBundle) {
      window.SwaggerUIBundle({
        spec: module.apiDef,
        domNode: host,
        deepLinking: false,
        docExpansion: "list",
        defaultModelsExpandDepth: 1,
        layout: "BaseLayout"
      });
    } else {
      host.appendChild(el("pre", "bg-body-tertiary p-3 rounded small", JSON.stringify(module.apiDef, null, 2)));
    }
  }

  function createPane(id, active) {
    var pane = el("div", "tab-pane fade" + (active ? " show active" : ""));
    pane.id = id;
    pane.setAttribute("role", "tabpanel");
    return pane;
  }

  function renderRequirements(pane, module) {
    var wrap = el("div");
    var header = el("div", "d-flex align-items-start justify-content-between gap-3 mb-2");
    var titleWrap = el("div");
    titleWrap.appendChild(el("h3", "h5 mb-1", module.name));
    titleWrap.appendChild(el("div", "text-secondary small", module.responsibility));
    header.appendChild(titleWrap);
    header.appendChild(el("code", "small text-nowrap", module.id));
    wrap.appendChild(header);

    var locationRow = el("div", "mb-3");
    locationRow.appendChild(el("div", "text-secondary small text-uppercase fw-semibold", "Location"));
    locationRow.appendChild(el("code", "", module.location));
    wrap.appendChild(locationRow);

    wrap.appendChild(el("div", "text-secondary small text-uppercase fw-semibold mb-1", "Requirements"));
    var list = el("ul", "small mb-3");
    (module.requirements || []).forEach(function (requirement) {
      list.appendChild(el("li", "mb-1", requirement));
    });
    wrap.appendChild(list);

    var row = el("div", "row g-3");
    var contractsCol = el("div", "col-sm-6");
    contractsCol.appendChild(el("div", "text-secondary small text-uppercase fw-semibold mb-1", "Contracts"));
    var contractsList = el("ul", "list-group list-group-flush border rounded small");
    (module.contracts || []).forEach(function (contract) {
      contractsList.appendChild(el("li", "list-group-item py-2", contract));
    });
    contractsCol.appendChild(contractsList);
    row.appendChild(contractsCol);

    var useCasesCol = el("div", "col-sm-6");
    useCasesCol.appendChild(el("div", "text-secondary small text-uppercase fw-semibold mb-1", "Use cases"));
    var useCaseWrap = el("div", "d-flex flex-wrap gap-1");
    (module.useCases || []).forEach(function (useCase) {
      useCaseWrap.appendChild(el("span", "badge text-bg-light border", useCase));
    });
    useCasesCol.appendChild(useCaseWrap);
    row.appendChild(useCasesCol);
    wrap.appendChild(row);
    pane.appendChild(wrap);
  }

  function renderDraftUi(pane, module) {
    var draft = module.draftUi || {};
    if (draft.title) pane.appendChild(el("h4", "h6 mb-1", draft.title));
    if (draft.description) pane.appendChild(el("p", "small text-secondary mb-2", draft.description));
    var preview = el("div", "draft-ui-preview");
    var demo = window.DATA_RESOURCE_DRAFT_UI && window.DATA_RESOURCE_DRAFT_UI[module.id];
    if (typeof demo === "function") {
      demo(preview);
    } else {
      preview.innerHTML = draft.html || "<div class='text-secondary small'>No UI draft.</div>";
    }
    pane.appendChild(preview);
  }

  function renderInterface(pane, module) {
    var pre = el("pre", "module-code-block bg-body-tertiary border rounded p-3 small");
    var code = el("code", "", module.interface || "// No interface defined.");
    pre.appendChild(code);
    pane.appendChild(pre);
  }

  function renderModule(module) {
    var host = document.getElementById("module-detail");
    if (!host || !module) return;
    host.innerHTML = "";

    var safeId = String(module.id).replace(/[^a-zA-Z0-9_-]/g, "-");
    var tabs = [
      { id: "requirements", label: "Requirements" },
      { id: "draft-ui", label: "Draft UI" },
      { id: "api-def", label: "API Def" },
      { id: "interface", label: "Interface" }
    ];

    var nav = el("ul", "nav nav-tabs module-inner-tabs mb-3");
    nav.setAttribute("role", "tablist");
    var content = el("div", "tab-content");

    var card = el("div", "card");
    var body = el("div", "card-body");

    tabs.forEach(function (tab, index) {
      var paneId = "module-" + safeId + "-" + tab.id;
      var buttonId = paneId + "-btn";
      var li = el("li", "nav-item");
      li.setAttribute("role", "presentation");
      var button = el("button", "nav-link" + (index === 0 ? " active" : ""), tab.label);
      button.type = "button";
      button.id = buttonId;
      button.setAttribute("role", "tab");
      button.setAttribute("data-bs-toggle", "tab");
      button.setAttribute("data-bs-target", "#" + paneId);
      button.setAttribute("aria-controls", paneId);
      button.setAttribute("aria-selected", String(index === 0));
      li.appendChild(button);
      nav.appendChild(li);

      var pane = createPane(paneId, index === 0);
      pane.setAttribute("aria-labelledby", buttonId);
      content.appendChild(pane);

      if (tab.id === "requirements") renderRequirements(pane, module);
      else if (tab.id === "draft-ui") renderDraftUi(pane, module);
      else if (tab.id === "api-def") {
        var swaggerHost = el("div", "swagger-host");
        pane.appendChild(swaggerHost);
        button.addEventListener("shown.bs.tab", function () {
          renderSwagger(module, swaggerHost);
        });
      } else if (tab.id === "interface") renderInterface(pane, module);
    });

    host.appendChild(nav);
    body.appendChild(content);
    card.appendChild(body);
    host.appendChild(card);
  }

  document.addEventListener("DOMContentLoaded", function () {
    var select = document.getElementById("module-select");
    var plan = window.CHANGE_PLAN;
    if (!select || !plan || !Array.isArray(plan.modules)) return;

    plan.modules.forEach(function (module) {
      var option = document.createElement("option");
      option.value = module.id;
      option.textContent = module.name;
      select.appendChild(option);
    });

    select.addEventListener("change", function () {
      var selected = plan.modules.filter(function (module) {
        return module.id === select.value;
      })[0];
      var tabButton = document.getElementById("tab-modules-btn");
      if (tabButton && !tabButton.classList.contains("active")) tabButton.click();
      renderModule(selected);
    });

    if (plan.modules.length) {
      select.value = plan.modules[0].id;
      renderModule(plan.modules[0]);
    }
  });
})();

