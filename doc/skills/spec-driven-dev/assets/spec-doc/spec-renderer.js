(function () {
  "use strict";

  const root = document.getElementById("spec-root");
  const data = window.SPEC_DOC;
  const contractFilter = new URLSearchParams(window.location.search).get("contract");

  function fail(message) {
    if (root) {
      root.textContent = "Spec data error: " + message;
    }
    console.error("spec-renderer:", message);
  }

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

  function codeTable(items) {
    const tableEl = el("table", "mui-table mui-table--bordered spec-code");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    ["File", "Path"].forEach(function (header) {
      headRow.appendChild(el("th", "", header));
    });
    thead.appendChild(headRow);
    tableEl.appendChild(thead);

    const tbody = document.createElement("tbody");
    items.forEach(function (item) {
      const tr = document.createElement("tr");
      const fileCell = document.createElement("td");
      const link = document.createElement("a");
      link.href = item;
      link.textContent = item.split("/").pop() || item;
      link.target = "_blank";
      link.rel = "noreferrer";
      fileCell.appendChild(link);
      tr.appendChild(fileCell);
      tr.appendChild(el("td", "spec-code-path", item.replace(/^(\.\.\/)+/, "") || item));
      tbody.appendChild(tr);
    });
    tableEl.appendChild(tbody);
    return tableEl;
  }

  function flag(value) {
    return value ? "True" : "False";
  }

  function validate(documentData) {
    if (!documentData || typeof documentData !== "object") {
      throw new Error("window.SPEC_DOC is missing");
    }
    ["title", "shortName"].forEach(function (key) {
      if (typeof documentData[key] !== "string" || !documentData[key].trim()) {
        throw new Error(key + " is required");
      }
    });
    if (!documentData.meta || typeof documentData.meta.approval !== "boolean") {
      throw new Error("meta.approval is required");
    }
    ["version", "shortName"].forEach(function (key) {
      if (!documentData.meta[key]) throw new Error("meta." + key + " is required");
    });
    if (!Array.isArray(documentData.terminology)) {
      throw new Error("terminology must be an array");
    }
    if (!Array.isArray(documentData.rules)) {
      throw new Error("rules must be an array");
    }
    if (!documentData.summary) {
      throw new Error("summary is required");
    }
    ["name", "module", "version"].forEach(function (key) {
      if (!documentData.summary[key]) throw new Error("summary." + key + " is required");
    });
    if (!Array.isArray(documentData.contracts) || !documentData.contracts.length) {
      throw new Error("contracts must be a non-empty array");
    }
    documentData.contracts.forEach(function (contract, index) {
      ["name", "spec", "version"].forEach(function (key) {
        if (!contract[key]) throw new Error("contracts[" + index + "]." + key + " is required");
      });
      if (typeof contract.approval !== "boolean") {
        throw new Error("contracts[" + index + "].approval is required");
      }
      if (!Array.isArray(contract.useCases) || !contract.useCases.length) {
        throw new Error("contracts[" + index + "].useCases must be a non-empty array");
      }
    });
    if (documentData.usecase && !documentData.usecase.src) {
      throw new Error("usecase.src is required");
    }
  }

  function appendContract(contract) {
    const section = el("section", "spec-contract");
    root.appendChild(document.createComment(
      " Contract: " + contract.name +
      " | Spec: " + (Array.isArray(contract.spec) ? contract.spec.join(", ") : contract.spec) +
      " | Version: " + contract.version +
      " | Change must have user approval: " + flag(contract.approval) + " "
    ));
    section.appendChild(heading("Contract: " + contract.name));
    const specItems = Array.isArray(contract.spec) ? contract.spec : [contract.spec];
    section.appendChild(el("h3", "", "Contract code"));
    section.appendChild(codeTable(specItems));
    if (contract.description) {
      section.appendChild(el("p", "", contract.description));
    }
    section.appendChild(table(
      ["Use case", "Behavior"],
      contract.useCases.map(function (useCase) {
        return [useCase.id, useCase.behavior];
      })
    ));
    if (contract.notes) {
      section.appendChild(el("p", "spec-note", contract.notes));
    }
    root.appendChild(section);
  }

  function render(documentData) {
    document.title = documentData.title;

    if (contractFilter) {
      const scoped = documentData.contracts.find(function (contract) {
        return contract.id === contractFilter || contract.name === contractFilter;
      });
      if (!scoped) {
        throw new Error("Unknown contract: " + contractFilter);
      }
      root.appendChild(el("h1", "", documentData.title));
      root.appendChild(el("p", "shortname", documentData.shortName));
      appendContract(scoped);
      return;
    }

    root.appendChild(el("h1", "", documentData.title));
    root.appendChild(el("p", "shortname", documentData.shortName));

    root.appendChild(heading("Meta"));
    root.appendChild(definitionList([
      ["Version", documentData.meta.version],
      ["ShortName", documentData.meta.shortName],
      ["Change must have user approval", flag(documentData.meta.approval)]
    ]));

    root.appendChild(heading("Terminology"));
    root.appendChild(table(
      ["Term", "Meaning"],
      documentData.terminology.map(function (item) { return [item.term, item.meaning]; })
    ));

    const rules = el("details");
    rules.appendChild(el("summary", "", "Rules"));
    const ruleList = el("ul");
    documentData.rules.forEach(function (rule) {
      ruleList.appendChild(el("li", "", rule));
    });
    rules.appendChild(ruleList);
    root.appendChild(rules);

    root.appendChild(heading("Summary"));
    root.appendChild(definitionList([
      ["Name", documentData.summary.name],
      ["Overall module", documentData.summary.module],
      ["Version", documentData.summary.version]
    ]));

    documentData.contracts.forEach(appendContract);

    if (documentData.usecase) {
      root.appendChild(heading("UseCase"));
      if (documentData.usecase.note) {
        root.appendChild(el("p", "", documentData.usecase.note));
      }
      const frame = document.createElement("iframe");
      frame.className = "spec-usecase-frame";
      frame.title = "UseCase diagram";
      frame.src = documentData.usecase.src;
      frame.style.minHeight = (documentData.usecase.height || 520) + "px";
      root.appendChild(frame);

      window.addEventListener("message", function (event) {
        if (event.source !== frame.contentWindow) return;
        if (!event.data || event.data.type !== "spec-view-height") return;
        frame.style.height = Math.min(Math.max(event.data.height, 320), 2000) + "px";
      });
    }
  }

  if (!root) return;
  try {
    validate(data);
    render(data);
  } catch (error) {
    fail(error.message);
  }
})();
