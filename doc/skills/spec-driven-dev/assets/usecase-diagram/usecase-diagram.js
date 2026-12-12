(function () {
  const root = document.getElementById("usecase-root");
  const input = document.getElementById("diagram-json");
  const error = document.getElementById("json-error");
  const contractFilter = new URLSearchParams(window.location.search).get("contract");
  let timer = null;
  let activePlayback = null;

  const BLOCK_SCHEMA = {
    type: "object",
    required: ["id", "name"],
    properties: {
      id: { type: "string" },
      name: { type: "string" },
      ref: { type: "string" },
      href: { type: "string" }
    },
    additionalProperties: false
  };

  const GROUP_SCHEMA = {
    type: "object",
    required: ["name", "row", "column", "blocks"],
    properties: {
      name: { type: "string" },
      row: { type: "integer", minimum: 0 },
      column: { type: "integer", minimum: 0 },
      blocks: { type: "array", minItems: 1, items: BLOCK_SCHEMA }
    },
    additionalProperties: false
  };

  const LINK_SCHEMA = {
    type: "object",
    required: ["id", "from", "to"],
    properties: {
      id: { type: "string" },
      from: { type: "string" },
      to: { type: "string" },
      label: { type: "string" }
    },
    additionalProperties: false
  };

  const STEP_SCHEMA = {
    type: "object",
    anyOf: [
      { type: "object", required: ["block"] },
      { type: "object", required: ["blocks"] },
      { type: "object", required: ["link"] },
      { type: "object", required: ["links"] }
    ],
    properties: {
      block: { type: "string" },
      blocks: { type: "array", minItems: 1, items: { type: "string" } },
      link: { type: "string" },
      links: { type: "array", minItems: 1, items: { type: "string" } },
      label: { type: "string" }
    },
    additionalProperties: false
  };

  const USE_CASE_SCHEMA = {
    type: "object",
    required: ["id", "name", "steps"],
    properties: {
      id: { type: "string" },
      name: { type: "string" },
      contract: { type: "string" },
      steps: { type: "array", minItems: 1, items: STEP_SCHEMA }
    },
    additionalProperties: false
  };

  const STAGE_SCHEMA = {
    type: "object",
    required: ["name", "orientation"],
    properties: {
      name: { type: "string" },
      orientation: { enum: ["horizontal", "vertical"] }
    },
    additionalProperties: false
  };

  const CONTRACT_SCHEMA = {
    type: "object",
    required: ["groups", "useCases"],
    properties: {
      groups: { type: "array", minItems: 1, items: GROUP_SCHEMA },
      links: { type: "array", items: LINK_SCHEMA },
      useCases: { type: "array", minItems: 1, items: USE_CASE_SCHEMA }
    },
    additionalProperties: false
  };

  const JSON_SCHEMA = {
    type: "object",
    required: ["module", "stages", "contracts"],
    properties: {
      module: { type: "string" },
      stages: { type: "array", items: STAGE_SCHEMA },
      contracts: {
        type: "object",
        additionalProperties: CONTRACT_SCHEMA
      },
      links: { type: "array", items: LINK_SCHEMA }
    },
    additionalProperties: false
  };

  function validateSchema(value, schema, path, errors) {
    if (!schema || typeof schema !== "object") return;

    if (schema.type) {
      const typeOk =
        schema.type === "object" ? value !== null && typeof value === "object" && !Array.isArray(value) :
        schema.type === "array" ? Array.isArray(value) :
        schema.type === "string" ? typeof value === "string" :
        schema.type === "integer" ? Number.isInteger(value) :
        schema.type === "number" ? typeof value === "number" :
        schema.type === "boolean" ? typeof value === "boolean" :
        true;
      if (!typeOk) {
        errors.push(path + " must be " + schema.type);
        return;
      }
    }

    if (schema.enum && schema.enum.indexOf(value) === -1) {
      errors.push(path + " must be one of: " + schema.enum.join(", "));
    }

    if (schema.minimum !== undefined && typeof value === "number" && value < schema.minimum) {
      errors.push(path + " must be >= " + schema.minimum);
    }

    if (schema.anyOf) {
      const matched = schema.anyOf.some((option) => {
        const optionErrors = [];
        validateSchema(value, option, path, optionErrors);
        return optionErrors.length === 0;
      });
      if (!matched) errors.push(path + " must match one of the allowed shapes");
    }

    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      if (schema.required) {
        schema.required.forEach((key) => {
          if (!Object.prototype.hasOwnProperty.call(value, key)) {
            errors.push(path + "." + key + " is required");
          }
        });
      }
      const properties = schema.properties || {};
      Object.keys(value).forEach((key) => {
        if (properties[key]) {
          validateSchema(value[key], properties[key], path + "." + key, errors);
        } else if (schema.additionalProperties === false) {
          errors.push(path + "." + key + " is not allowed");
        } else if (schema.additionalProperties && typeof schema.additionalProperties === "object") {
          validateSchema(value[key], schema.additionalProperties, path + "." + key, errors);
        }
      });
    }

    if (Array.isArray(value)) {
      if (schema.minItems !== undefined && value.length < schema.minItems) {
        errors.push(path + " must have at least " + schema.minItems + " item(s)");
      }
      if (schema.items) {
        value.forEach((item, index) => {
          validateSchema(item, schema.items, path + "[" + index + "]", errors);
        });
      }
    }
  }

  function validateReferences(spec, errors) {
    const blockIds = new Set();
    (spec.groups || []).forEach((group, groupIndex) => {
      (group.blocks || []).forEach((block, blockIndex) => {
        if (!block || !block.id) return;
        if (blockIds.has(block.id)) {
          errors.push("$.groups[" + groupIndex + "].blocks[" + blockIndex + "].id duplicates " + block.id);
        }
        blockIds.add(block.id);
      });
    });

    const linkIds = new Set();
    (spec.links || []).forEach((link, linkIndex) => {
      if (link.id) {
        if (linkIds.has(link.id)) {
          errors.push("$.links[" + linkIndex + "].id duplicates " + link.id);
        }
        linkIds.add(link.id);
      }
      if (!blockIds.has(link.from)) {
        errors.push("$.links[" + linkIndex + "].from references unknown block " + link.from);
      }
      if (!blockIds.has(link.to)) {
        errors.push("$.links[" + linkIndex + "].to references unknown block " + link.to);
      }
    });

    (spec.useCases || []).forEach((useCase, useCaseIndex) => {
      (useCase.steps || []).forEach((step, stepIndex) => {
        const stepPath = "$.useCases[" + useCaseIndex + "].steps[" + stepIndex + "]";
        const blocks = step.blocks || (step.block ? [step.block] : []);
        const links = step.links || (step.link ? [step.link] : []);
        blocks.forEach((id) => {
          if (!blockIds.has(id)) errors.push(stepPath + " references unknown block " + id);
        });
        links.forEach((id) => {
          if (!linkIds.has(id)) errors.push(stepPath + " references unknown link " + id);
        });
      });
    });
  }

  function composeSpec(spec) {
    const contracts = spec.contracts || {};
    const composed = {
      module: spec.module,
      stages: spec.stages || [],
      groups: [],
      links: (spec.links || []).slice(),
      useCases: []
    };
    Object.keys(contracts).forEach(function (contractId) {
      const fragment = contracts[contractId] || {};
      (fragment.groups || []).forEach(function (group) { composed.groups.push(group); });
      (fragment.links || []).forEach(function (link) { composed.links.push(link); });
      (fragment.useCases || []).forEach(function (useCase) {
        composed.useCases.push(Object.assign({ contract: contractId }, useCase));
      });
    });
    return composed;
  }

  function showError(message) {
    error.hidden = false;
    error.textContent = message;
  }

  function playbackButton(label, extraClass) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mui-btn mui-btn--small" + (extraClass ? " " + extraClass : "");
    button.textContent = label;
    return button;
  }

  function buildPlayback(flow, useCases) {
    const bar = document.createElement("div");
    bar.className = "playback";

    const select = document.createElement("select");
    useCases.forEach((useCase, index) => {
      const option = document.createElement("option");
      option.value = String(index);
      option.textContent = useCase.id + " - " + useCase.name;
      select.appendChild(option);
    });
    if (useCases.length < 2) select.hidden = true;

    const prev = playbackButton("Prev");
    const play = playbackButton("Play", "mui-btn--primary");
    const next = playbackButton("Next");
    const counter = document.createElement("span");
    counter.className = "counter";
    const status = document.createElement("span");
    status.className = "status";

    bar.appendChild(select);
    bar.appendChild(prev);
    bar.appendChild(play);
    bar.appendChild(next);
    bar.appendChild(counter);
    bar.appendChild(status);

    let caseIndex = 0;
    let stepIndex = -1;
    let timerId = null;

    function steps() {
      return useCases[caseIndex].steps || [];
    }

    function stop() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      play.textContent = "Play";
    }

    function goPrev() {
      stop();
      show(stepIndex - 1);
    }

    function goNext() {
      stop();
      show(stepIndex + 1);
    }

    function updateStatus() {
      const list = steps();
      counter.textContent = (stepIndex + 1) + " / " + list.length;
      status.textContent = list[stepIndex].label || "";
    }

    function show(index) {
      const list = steps();
      if (!list.length) {
        counter.textContent = "0 / 0";
        status.textContent = "No steps";
        return;
      }
      stepIndex = Math.max(0, Math.min(index, list.length - 1));
      const step = list[stepIndex];
      const blockTargets = step.blocks || (step.block ? [step.block] : []);
      const linkTargets = step.links || (step.link ? [step.link] : []);
      flow.highlight({ blocks: blockTargets, links: linkTargets });
      updateStatus();
    }

    function reset() {
      stop();
      flow.clearHighlight();
      stepIndex = -1;
      counter.textContent = "0 / " + steps().length;
      status.textContent = steps().length ? "Press Play or Left/Right to run " + useCases[caseIndex].id : "No steps";
    }

    prev.addEventListener("click", goPrev);
    next.addEventListener("click", goNext);

    play.addEventListener("click", () => {
      const list = steps();
      if (!list.length) return;
      if (timerId) {
        stop();
        return;
      }
      if (stepIndex < 0 || stepIndex >= list.length - 1) show(0);
      play.textContent = "Pause";
      timerId = setInterval(() => {
        if (stepIndex >= list.length - 1) {
          stop();
          return;
        }
        show(stepIndex + 1);
      }, 1300);
    });

    select.addEventListener("change", () => {
      stop();
      caseIndex = Number(select.value);
      reset();
      show(0);
    });

    reset();
    return {
      bar: bar,
      api: {
        prev: goPrev,
        next: goNext,
        destroy: stop
      }
    };
  }

  function render(spec) {
    if (activePlayback) {
      activePlayback.destroy();
      activePlayback = null;
    }
    root.innerHTML = "";
    document.getElementById("module-name").textContent = spec.module || "module";

    const composed = composeSpec(spec);
    const stageList = composed.stages || [];
    const rowStages = stageList.filter((stage) => stage.orientation !== "vertical");
    let colStages = stageList.filter((stage) => stage.orientation === "vertical");
    let groups = composed.groups.slice();
    let links = composed.links.slice();
    let useCases = composed.useCases.slice();

    if (contractFilter && spec.contracts && spec.contracts[contractFilter]) {
      const selectedIndex = colStages.findIndex(function (stage) {
        return String(stage.name || "").toLowerCase() === contractFilter.toLowerCase();
      });
      if (selectedIndex >= 0) {
        const fragment = spec.contracts[contractFilter];
        colStages = [colStages[selectedIndex]];
        groups = (fragment.groups || []).slice();
        groups.forEach(function (group) { group.column = 0; });
        const visibleBlocks = {};
        groups.forEach(function (group) {
          (group.blocks || []).forEach(function (block) { visibleBlocks[block.id] = true; });
        });
        links = links.filter(function (link) {
          return visibleBlocks[link.from] && visibleBlocks[link.to];
        });
        useCases = (fragment.useCases || []).map(function (useCase) {
          return Object.assign({ contract: contractFilter }, useCase);
        });
      }
    }

    if (!groups.length) {
      root.textContent = "No components.";
      return;
    }

    const blockName = {};
    groups.forEach(function (group) {
      (group.blocks || []).forEach(function (block) {
        if (block.id) blockName[block.id] = block.name;
      });
    });

    function connectionsText(id) {
      const items = [];
      links.forEach(function (link) {
        if (link.from === id) items.push((link.label || "link") + " -> " + (blockName[link.to] || link.to));
        if (link.to === id) items.push((blockName[link.from] || link.from) + " -> " + (link.label || "link"));
      });
      return items.length ? items.join("; ") : "No links";
    }

    const panel = document.createElement("div");
    panel.className = "hover-panel";
    panel.hidden = true;

    const panelHead = document.createElement("div");
    panelHead.className = "hover-panel-head";
    const panelDot = document.createElement("span");
    panelDot.className = "hover-panel-dot";
    const panelName = document.createElement("span");
    panelName.className = "hover-panel-name";
    panelHead.appendChild(panelDot);
    panelHead.appendChild(panelName);

    const panelBody = document.createElement("dl");
    const refLabel = document.createElement("dt");
    refLabel.textContent = "Ref";
    const refValue = document.createElement("dd");
    const groupLabel = document.createElement("dt");
    groupLabel.textContent = "Group";
    const groupValue = document.createElement("dd");
    const linksLabel = document.createElement("dt");
    linksLabel.textContent = "Links";
    const linksValue = document.createElement("dd");
    panelBody.appendChild(refLabel);
    panelBody.appendChild(refValue);
    panelBody.appendChild(groupLabel);
    panelBody.appendChild(groupValue);
    panelBody.appendChild(linksLabel);
    panelBody.appendChild(linksValue);

    const panelOpen = document.createElement("a");
    panelOpen.className = "hover-panel-open";
    panelOpen.textContent = "Open ↗";
    panelOpen.target = "_blank";
    panelOpen.rel = "noreferrer";
    panelOpen.hidden = true;

    panel.appendChild(panelHead);
    panel.appendChild(panelBody);
    panel.appendChild(panelOpen);
    root.appendChild(panel);

    let hidePanelTimer = null;

    function positionPanel(node) {
      const rect = node.getBoundingClientRect();
      const panelWidth = panel.offsetWidth;
      const panelHeight = panel.offsetHeight;
      let x = rect.right + 10;
      let y = rect.top;
      if (x + panelWidth > window.innerWidth - 8) x = rect.left - panelWidth - 10;
      if (x < 8) x = 8;
      if (y + panelHeight > window.innerHeight - 8) y = window.innerHeight - panelHeight - 8;
      if (y < 8) y = 8;
      panel.style.left = x + "px";
      panel.style.top = y + "px";
    }

    function showPanel(node, block, group) {
      if (hidePanelTimer) {
        clearTimeout(hidePanelTimer);
        hidePanelTimer = null;
      }
      panelName.textContent = block.name;
      panelDot.style.background = group.color || "#94a3b8";
      refValue.textContent = block.ref || "-";
      groupValue.textContent = group.name;
      linksValue.textContent = connectionsText(block.id);
      if (block.href) {
        panelOpen.hidden = false;
        panelOpen.href = block.href;
      } else {
        panelOpen.hidden = true;
        panelOpen.removeAttribute("href");
      }
      panel.hidden = false;
      positionPanel(node);
    }

    function hidePanelSoon() {
      if (hidePanelTimer) clearTimeout(hidePanelTimer);
      hidePanelTimer = setTimeout(function () {
        panel.hidden = true;
        hidePanelTimer = null;
      }, 180);
    }

    panel.addEventListener("mouseenter", function () {
      if (hidePanelTimer) {
        clearTimeout(hidePanelTimer);
        hidePanelTimer = null;
      }
    });
    panel.addEventListener("mouseleave", hidePanelSoon);

    const host = document.createElement("div");
    root.appendChild(host);

    const flow = FlowMap.create(host, {
      stages: rowStages.concat(colStages),
      groups: groups,
      links: links,
      onBlockEnter: function (node, block, group) {
        showPanel(node, block, group);
      },
      onBlockLeave: hidePanelSoon
    });

    if (useCases.length) {
      const playback = buildPlayback(flow, useCases);
      root.insertBefore(playback.bar, host);
      activePlayback = playback.api;
    }
  }

  function refresh() {
    let spec;
    try {
      spec = JSON.parse(input.value);
    } catch (err) {
      showError("Invalid JSON: " + err.message);
      return;
    }

    const errors = [];
    validateSchema(spec, JSON_SCHEMA, "$", errors);
    if (!errors.length) validateReferences(composeSpec(spec), errors);

    if (errors.length) {
      const shown = errors.slice(0, 4).join(" | ");
      showError("Schema: " + shown + (errors.length > 4 ? " (+" + (errors.length - 4) + " more)" : ""));
      return;
    }

    error.hidden = true;
    error.textContent = "";

    try {
      render(spec);
    } catch (err) {
      showError("Render error: " + err.message);
    }
  }

  document.addEventListener("keydown", function (event) {
    if (!activePlayback) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const target = event.target;
    const tag = target && target.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || (target && target.isContentEditable)) return;
    event.preventDefault();
    if (event.key === "ArrowLeft") activePlayback.prev();
    else activePlayback.next();
  });

  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(refresh, 250);
  });

  refresh();

  if (window.parent && window.parent !== window) {
    const reportHeight = function () {
      window.parent.postMessage({
        type: "spec-view-height",
        height: Math.ceil(document.documentElement.scrollHeight)
      }, "*");
    };
    window.addEventListener("load", reportHeight);
    if (window.ResizeObserver) {
      new ResizeObserver(reportHeight).observe(document.body);
    }
  }
})();
