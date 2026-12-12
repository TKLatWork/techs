(function () {
  "use strict";

  const doc = window.USECASE_DOC;
  const shell = document.getElementById("usecase-shell");
  if (!shell || !doc) return;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function heading(text) {
    return el("h2", "", text);
  }

  function definitionList(rows) {
    const dl = el("dl", "meta");
    rows.forEach(function (row) {
      dl.appendChild(el("dt", "", row[0]));
      dl.appendChild(el("dd", "", row[1]));
    });
    return dl;
  }

  function table(headers, rows) {
    const tableEl = el("table", "mui-table mui-table--bordered");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    headers.forEach(function (header) {
      headRow.appendChild(el("th", "", header));
    });
    thead.appendChild(headRow);
    tableEl.appendChild(thead);

    const tbody = document.createElement("tbody");
    rows.forEach(function (row) {
      const tr = document.createElement("tr");
      row.forEach(function (value) {
        tr.appendChild(el("td", "", value));
      });
      tbody.appendChild(tr);
    });
    tableEl.appendChild(tbody);
    return tableEl;
  }

  function details(summary, className) {
    const node = el("details", className || "");
    node.appendChild(el("summary", "", summary));
    return node;
  }

  function flag(value) {
    return value ? "True" : "False";
  }

  const h1 = document.createElement("h1");
  h1.appendChild(document.createTextNode((doc.headingPrefix || "Spec:") + " "));
  const moduleName = el("span", "", "module");
  moduleName.id = "module-name";
  h1.appendChild(moduleName);
  shell.appendChild(h1);

  const specDoc = details("Spec doc", "panel");
  const standard = details("Standard doc content", "panel");

  standard.appendChild(heading("Meta"));
  standard.appendChild(definitionList([
    ["Version", doc.meta.version],
    ["ShortName", doc.meta.shortName],
    ["Change must have user approval", flag(doc.meta.approval)]
  ]));

  standard.appendChild(heading("Terminology"));
  standard.appendChild(table(
    ["Term", "Meaning"],
    doc.terminology.map(function (item) { return [item.term, item.meaning]; })
  ));

  const rules = el("details");
  rules.appendChild(el("summary", "", "Rules"));
  rules.appendChild(el("h3", "", "Spec"));
  const specRules = el("ul");
  doc.rules.spec.forEach(function (rule) {
    specRules.appendChild(el("li", "", rule));
  });
  rules.appendChild(specRules);
  rules.appendChild(el("h3", "", "UseCase"));
  const useCaseRules = el("ul");
  doc.rules.usecase.forEach(function (rule) {
    useCaseRules.appendChild(el("li", "", rule));
  });
  rules.appendChild(useCaseRules);
  standard.appendChild(rules);

  standard.appendChild(heading("Summary"));
  standard.appendChild(definitionList([
    ["Name", doc.summary.name],
    ["Overall module", doc.summary.module],
    ["Version", doc.summary.version]
  ]));

  specDoc.appendChild(standard);

  const jsonPanel = details("Diagram JSON", "panel");
  const textarea = document.createElement("textarea");
  textarea.id = "diagram-json";
  textarea.spellcheck = false;
  textarea.setAttribute("aria-label", "Diagram JSON");
  textarea.value = JSON.stringify(doc.diagram, null, 2);
  jsonPanel.appendChild(textarea);
  const error = el("p", "json-error", "");
  error.id = "json-error";
  error.hidden = true;
  jsonPanel.appendChild(error);

  specDoc.appendChild(jsonPanel);
  shell.appendChild(specDoc);

  const root = el("div", "");
  root.id = "usecase-root";
  shell.appendChild(root);
})();
