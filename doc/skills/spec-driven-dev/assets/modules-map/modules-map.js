(function () {
  const NS = "http://www.w3.org/2000/svg";
  const palette = ["#2563eb", "#0d9488", "#d97706", "#7c3aed", "#dc2626", "#0891b2"];
  const kindColors = { Module: "#2563eb", Contract: "#0d9488", View: "#7c3aed" };
  const nodeW = 230;
  const nodeH = 88;
  const gapX = 56;
  const gapY = 56;
  const pad = 24;
  const maxCols = 3;

  const root = document.getElementById("modules-map-root");
  const data = window.SPEC_MODULES || { modules: [], relations: [] };
  const modules = data.modules || [];
  const relations = data.relations || [];
  const params = new URLSearchParams(window.location.search);
  const moduleId = params.get("module");
  const selectedModule = moduleId
    ? modules.find(function (mod) { return mod.id === moduleId; })
    : null;

  function svgEl(name, attrs) {
    const el = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
  }

  function addText(parent, x, y, value, attrs, anchor) {
    const text = svgEl("text", Object.assign({ x: x, y: y }, attrs || {}));
    if (anchor) text.setAttribute("text-anchor", anchor);
    text.textContent = value;
    parent.appendChild(text);
    return text;
  }

  function truncate(value, max) {
    const text = String(value == null ? "" : value);
    return text.length > max ? text.slice(0, max - 3) + "..." : text;
  }

  function edgePoint(node, other) {
    const dx = other.x + other.w / 2 - (node.x + node.w / 2);
    const dy = other.y + other.h / 2 - (node.y + node.h / 2);
    const sx = dx ? node.w / 2 / Math.abs(dx) : Infinity;
    const sy = dy ? node.h / 2 / Math.abs(dy) : Infinity;
    const s = Math.min(sx, sy);
    return {
      x: node.x + node.w / 2 + dx * s,
      y: node.y + node.h / 2 + dy * s
    };
  }

  function arrowHead(parent, x1, y1, x2, y2, color) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const baseX = x2 - ux * 9;
    const baseY = y2 - uy * 9;
    const px = -uy * 4;
    const py = ux * 4;
    parent.appendChild(svgEl("polygon", {
      points: [x2, y2, baseX + px, baseY + py, baseX - px, baseY - py].join(" "),
      fill: color
    }));
  }

  if (!root) return;

  let nodes = [];
  let edges = [];
  let note = "";

  if (selectedModule) {
    (selectedModule.contracts || []).forEach(function (contract, index) {
      const views = contract.views || [];
      const contractNodeId = selectedModule.id + ":" + contract.id;
      nodes.push({
        id: contractNodeId,
        name: contract.name,
        ref: contract.id,
        detail: views.length + (views.length === 1 ? " view" : " views"),
        kind: "Contract",
        color: palette[index % palette.length]
      });
      (contract.useCases || []).forEach(function (useCase) {
        const useCaseNodeId = contractNodeId + ":" + useCase.id;
        nodes.push({
          id: useCaseNodeId,
          name: useCase.name,
          ref: useCase.id,
          detail: "Use case",
          kind: "Use case",
          color: "#d97706"
        });
        edges.push({ from: contractNodeId, to: useCaseNodeId, label: "has" });
      });
    });
    (selectedModule.contractRelations || []).forEach(function (relation) {
      edges.push({
        from: selectedModule.id + ":" + relation.from,
        to: selectedModule.id + ":" + relation.to,
        label: relation.label
      });
    });
    if (!edges.length) note = "No contract relations defined yet.";
    const title = document.getElementById("modules-map-title");
    if (title) title.textContent = selectedModule.name + " contracts";
  } else {
    nodes = modules.map(function (mod, index) {
      const contracts = (mod.contracts || []).length;
      const viewCount = (mod.contracts || []).reduce(function (sum, contract) {
        return sum + (contract.views ? contract.views.length : 0);
      }, 0);
      return {
        id: mod.id,
        name: mod.name,
        ref: mod.skill || "",
        detail: contracts + (contracts === 1 ? " contract" : " contracts") +
          " · " + viewCount + (viewCount === 1 ? " view" : " views"),
        kind: "Module",
        color: palette[index % palette.length]
      };
    });
    edges = relations;
    if (!relations.length) note = "No module relations defined yet.";
  }

  if (!nodes.length) {
    root.textContent = selectedModule ? "No contracts registered." : "No modules registered.";
    return;
  }

  const rows = Math.ceil(nodes.length / maxCols);
  const colsUsed = Math.min(nodes.length, maxCols);
  const width = pad * 2 + colsUsed * nodeW + (colsUsed - 1) * gapX;
  const height = pad * 2 + rows * nodeH + (rows - 1) * gapY;

  const positions = {};
  nodes.forEach(function (node, index) {
    const column = index % maxCols;
    const row = Math.floor(index / maxCols);
    node.x = pad + column * (nodeW + gapX);
    node.y = pad + row * (nodeH + gapY);
    node.w = nodeW;
    node.h = nodeH;
    if (node.id) positions[node.id] = node;
  });

  const svg = svgEl("svg", {
    viewBox: "0 0 " + width + " " + height,
    class: "diagram",
    style: "max-width:" + Math.round(width * 1.5) + "px;",
    role: "img",
    "aria-label": selectedModule ? "Module map" : "Modules relation map"
  });

  edges.forEach(function (edge) {
    const from = positions[edge.from];
    const to = positions[edge.to];
    if (!from || !to) return;
    const start = edgePoint(from, to);
    const end = edgePoint(to, from);
    svg.appendChild(svgEl("line", {
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
      class: "map-link",
      "stroke-width": 1.4
    }));
    arrowHead(svg, start.x, start.y, end.x, end.y, "#94a3b8");
    if (edge.label) {
      addText(svg, (start.x + end.x) / 2, (start.y + end.y) / 2 - 6, edge.label, {
        class: "map-link-label"
      }, "middle");
    }
  });

  nodes.forEach(function (node) {
    const group = svgEl("g", { class: "map-node" });
    group.appendChild(svgEl("rect", {
      x: node.x,
      y: node.y,
      width: node.w,
      height: node.h,
      rx: 10,
      fill: "#fff",
      stroke: node.color,
      "stroke-width": 1.4
    }));
    group.appendChild(svgEl("circle", { cx: node.x + 17, cy: node.y + 21, r: 5, fill: node.color }));
    addText(group, node.x + 30, node.y + 26, truncate(node.name, 24), {
      "font-size": 13,
      "font-weight": 600,
      fill: "#0f172a"
    });
    addText(group, node.x + node.w - 14, node.y + 22, node.kind, {
      "font-size": 9,
      "font-weight": 700,
      fill: node.color
    }, "end");
    addText(group, node.x + 14, node.y + 49, truncate(node.ref || "", 30), {
      "font-size": 10,
      fill: "#64748b",
      "font-family": "ui-monospace, Consolas, monospace"
    });
    addText(group, node.x + 14, node.y + 69, truncate(node.detail || "", 32), {
      "font-size": 10,
      fill: "#94a3b8"
    });
    svg.appendChild(group);
  });

  root.appendChild(svg);

  if (note) {
    const noteEl = document.createElement("p");
    noteEl.className = "map-note";
    noteEl.textContent = note;
    root.appendChild(noteEl);
  }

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
