(function (global) {
  const NS = "http://www.w3.org/2000/svg";
  const palette = ["#2563eb", "#0d9488", "#d97706", "#7c3aed", "#dc2626", "#0891b2"];

  const DEFAULT_GUIDE = {
    title: "Diagram scope/render-rules",
    items: [
      "Do: model contracts/modules, flows, groups/nodes, links, and use cases from real files, contracts, or domain objects.",
      "Do: place one group at each row/column crossing and keep one block per component.",
      "Do: label links and route them with 90-degree orthogonal turns.",
      "Do: scope a contract view to its own fragment; the full view composes all fragments.",
      "Do: keep selection, hover, colors, and playback as presentation only.",
      "Don't: put documentation, contract content, or duplicated items in the diagram.",
      "Don't: use diagonal links, unlabeled relations, or cross-scope links in a scoped view."
    ]
  };

  function renderGuide(container, guide) {
    if (!container || guide === false) return;
    const cfg = guide || DEFAULT_GUIDE;
    container.innerHTML = "";
    const details = document.createElement("details");
    details.className = "fm-guide";
    const summary = document.createElement("summary");
    summary.textContent = cfg.title || DEFAULT_GUIDE.title;
    details.appendChild(summary);
    if (cfg.items && cfg.items.length) {
      const list = document.createElement("ul");
      cfg.items.forEach(function (item) {
        const li = document.createElement("li");
        li.textContent = item;
        list.appendChild(li);
      });
      details.appendChild(list);
    }
    container.appendChild(details);
  }

  function div(className, text) {
    const node = document.createElement("div");
    node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function makeHoverCard() {
    const card = div("fm-hover");
    card.hidden = true;

    const head = div("fm-hover-head");
    const dot = div("fm-hover-dot");
    const name = div("fm-hover-name");
    head.appendChild(dot);
    head.appendChild(name);

    const tabs = div("fm-hover-tabs");
    const metaTab = document.createElement("button");
    metaTab.type = "button";
    metaTab.className = "fm-hover-tab is-active";
    metaTab.textContent = "Meta";
    const explainTab = document.createElement("button");
    explainTab.type = "button";
    explainTab.className = "fm-hover-tab";
    explainTab.textContent = "Explain";
    tabs.appendChild(metaTab);
    tabs.appendChild(explainTab);

    const metaPane = div("fm-hover-pane fm-hover-meta");
    const explainPane = div("fm-hover-pane fm-hover-explain");
    explainPane.hidden = true;

    card.appendChild(head);
    card.appendChild(tabs);
    card.appendChild(metaPane);
    card.appendChild(explainPane);
    document.body.appendChild(card);

    let hideTimer = null;

    function setTab(which) {
      const meta = which === "meta";
      metaTab.classList.toggle("is-active", meta);
      explainTab.classList.toggle("is-active", !meta);
      metaPane.hidden = !meta;
      explainPane.hidden = meta;
    }

    function position(target) {
      const rect = target.getBoundingClientRect();
      const width = card.offsetWidth;
      const height = card.offsetHeight;
      let x = rect.right + 10;
      let y = rect.top;
      if (x + width > window.innerWidth - 8) x = rect.left - width - 10;
      if (x < 8) x = 8;
      if (y + height > window.innerHeight - 8) y = window.innerHeight - height - 8;
      if (y < 8) y = 8;
      card.style.left = x + "px";
      card.style.top = y + "px";
    }

    function show(target, data) {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
      name.textContent = data.name || "";
      dot.style.background = data.color || "#94a3b8";
      metaPane.innerHTML = "";
      (data.meta || []).forEach(function (pair) {
        const row = div("fm-hover-row");
        row.appendChild(div("fm-hover-label", pair[0]));
        row.appendChild(div("fm-hover-value", pair[1]));
        metaPane.appendChild(row);
      });
      explainPane.textContent = data.explain || "No explanation.";
      setTab("meta");
      card.hidden = false;
      position(target);
    }

    function hideSoon() {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        card.hidden = true;
        hideTimer = null;
      }, 180);
    }

    metaTab.addEventListener("click", function () { setTab("meta"); });
    explainTab.addEventListener("click", function () { setTab("explain"); });
    card.addEventListener("mouseenter", function () {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    });
    card.addEventListener("mouseleave", hideSoon);

    return {
      show: show,
      hideSoon: hideSoon,
      destroy: function () {
        if (hideTimer) clearTimeout(hideTimer);
        card.remove();
      }
    };
  }

  function svgEl(name, attrs) {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, value));
    return node;
  }

  function routeLink(from, to) {
    const fromCx = from.x + from.w / 2;
    const fromCy = from.y + from.h / 2;
    const toCx = to.x + to.w / 2;
    const toCy = to.y + to.h / 2;
    const verticallySeparated = (to.y >= from.y + from.h) || (from.y >= to.y + to.h);
    const vertical = verticallySeparated || Math.abs(toCy - fromCy) > Math.abs(toCx - fromCx);

    if (vertical) {
      const down = toCy >= fromCy;
      const startX = fromCx;
      const startY = down ? from.y + from.h : from.y;
      const endX = toCx;
      const endY = down ? to.y : to.y + to.h;
      const midY = (startY + endY) / 2;
      return {
        d: "M " + startX + " " + startY + " V " + midY + " H " + endX + " V " + endY,
        arrow: { x1: endX, y1: endY - (down ? 10 : -10), x2: endX, y2: endY },
        labelX: (startX + endX) / 2,
        labelY: midY - 6
      };
    }

    const right = toCx >= fromCx;
    const startX = right ? from.x + from.w : from.x;
    const startY = fromCy;
    const endX = right ? to.x : to.x + to.w;
    const endY = toCy;
    const midX = (startX + endX) / 2;
    return {
      d: "M " + startX + " " + startY + " H " + midX + " V " + endY + " H " + endX,
      arrow: { x1: endX - (right ? 10 : -10), y1: endY, x2: endX, y2: endY },
      labelX: midX,
      labelY: Math.min(from.y, to.y) - 6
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

  function create(root, config) {
    const cfg = Object.assign({ stages: [], groups: [], links: [] }, config || {});
    const rowStages = cfg.stages.filter((stage) => stage.orientation !== "vertical");
    const colStages = cfg.stages.filter((stage) => stage.orientation === "vertical");
    const rowCount = Math.max(rowStages.length, 1);
    const colCount = Math.max(colStages.length, 1);

    root.innerHTML = "";
    root.classList.add("fm");
    const guideTarget = cfg.guideHost || root;
    renderGuide(guideTarget, cfg.guide === false ? false : cfg.guide);

    const grid = div("fm-grid");
    grid.style.gridTemplateColumns = "repeat(" + colCount + ", minmax(0, 1fr))";
    grid.style.gridTemplateRows = "auto repeat(" + rowCount + ", minmax(150px, auto))";
    root.appendChild(grid);

    colStages.forEach(function (stage, column) {
      const label = div("fm-vlabel", stage.name || "");
      label.style.gridColumn = String(column + 1);
      label.style.gridRow = "1";
      grid.appendChild(label);

      const band = div("fm-stage fm-stage-v");
      band.style.gridColumn = String(column + 1);
      band.style.gridRow = "2 / -1";
      grid.appendChild(band);
    });

    rowStages.forEach(function (stage, row) {
      const band = div("fm-stage fm-stage-h");
      band.style.gridRow = String(row + 2);
      band.style.gridColumn = "1 / -1";
      if (stage.name) band.appendChild(div("fm-hlabel", stage.name));
      grid.appendChild(band);
    });

    const maxCols = Math.max.apply(null, cfg.groups.map(function (group) {
      return (group.blocks || []).length;
    }).concat([1]));
    const groupWidth = maxCols * 170 + (maxCols - 1) * 14 + 36 + 8;
    root.style.setProperty("--fm-group-width", groupWidth + "px");

    const blockMap = {};
    const linkMap = {};
    const blockColor = {};
    const blockLinkIds = {};
    const hover = makeHoverCard();
    const blockNames = {};

    cfg.groups.forEach(function (group) {
      (group.blocks || []).forEach(function (block) {
        if (block.id) blockNames[block.id] = block.name;
      });
    });

    function linksText(id) {
      const items = [];
      cfg.links.forEach(function (link) {
        if (link.from === id) items.push((link.label || "link") + " -> " + (blockNames[link.to] || link.to));
        if (link.to === id) items.push((blockNames[link.from] || link.from) + " -> " + (link.label || "link"));
      });
      return items.length ? items.join("; ") : "No links";
    }

    cfg.links.forEach(function (link, index) {
      if (!link.id) link.id = "fm-link-" + index;
    });

    cfg.links.forEach(function (link) {
      if (!link.id) return;
      [link.from, link.to].forEach(function (id) {
        blockLinkIds[id] = blockLinkIds[id] || [];
        blockLinkIds[id].push(link.id);
      });
    });

    cfg.groups.forEach(function (group, index) {
      const color = palette[index % palette.length];
      group.color = color;

      const cell = div("fm-cell");
      cell.style.gridColumn = String((group.column || 0) + 1);
      cell.style.gridRow = String((group.row || 0) + 2);

      const groupEl = div("fm-group");
      groupEl.style.setProperty("--fm-color", color);
      groupEl.style.width = groupWidth + "px";
      groupEl.appendChild(div("fm-group-title", group.name || ""));

      const blocks = div("fm-blocks");
      (group.blocks || []).forEach(function (block) {
        const blockEl = document.createElement("div");
        blockEl.className = "fm-block";
        blockEl.tabIndex = 0;
        blockEl.setAttribute("role", "button");
        blockEl.title = block.name + (block.ref ? " - " + block.ref : "");
        blockEl.style.setProperty("--fm-color", color);
        blockEl.appendChild(div("fm-block-name", block.name || ""));
        blockEl.appendChild(div("fm-block-ref", block.ref || ""));
        if (block.href) blockEl.appendChild(div("fm-block-href", "↗"));

        if (block.id) {
          blockMap[block.id] = blockEl;
          blockColor[block.id] = color;
        }

        blockEl.addEventListener("mouseenter", function () {
          blockEl.classList.add("fm-hover");
          (blockLinkIds[block.id] || []).forEach(function (id) {
            if (linkMap[id]) linkMap[id].classList.add("fm-hover");
          });
          hover.show(blockEl, {
            name: block.name,
            color: color,
            meta: [
              ["Ref", block.ref || "-"],
              ["Group", group.name],
              ["Links", linksText(block.id)]
            ],
            explain: block.explain || ("Block " + block.name + (block.ref ? " (" + block.ref + ")" : "") + " in " + group.name + ".")
          });
          if (cfg.onBlockEnter) cfg.onBlockEnter(blockEl, block, group);
        });
        blockEl.addEventListener("mouseleave", function () {
          blockEl.classList.remove("fm-hover");
          (blockLinkIds[block.id] || []).forEach(function (id) {
            if (linkMap[id]) linkMap[id].classList.remove("fm-hover");
          });
          hover.hideSoon();
          if (cfg.onBlockLeave) cfg.onBlockLeave(blockEl, block, group);
        });
        blockEl.addEventListener("click", function () {
          toggleSelection(block.id);
          if (cfg.onBlockClick) cfg.onBlockClick(blockEl, block, group);
        });
        blockEl.addEventListener("keydown", function (event) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleSelection(block.id);
          }
        });

        blocks.appendChild(blockEl);
      });

      groupEl.appendChild(blocks);
      cell.appendChild(groupEl);
      grid.appendChild(cell);
    });

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "fm-links");
    root.appendChild(svg);

    let active = { blocks: [], links: [], relatedBlocks: [] };
    let selection = { blockId: null, blocks: [], links: [] };
    let frame = null;
    let observer = null;

    function rectOf(element, rootRect) {
      const rect = element.getBoundingClientRect();
      return {
        x: rect.left - rootRect.left,
        y: rect.top - rootRect.top,
        w: rect.width,
        h: rect.height
      };
    }

    function applySelection() {
      Object.keys(blockMap).forEach(function (id) {
        blockMap[id].classList.toggle("fm-selected", id === selection.blockId);
        blockMap[id].classList.toggle(
          "fm-selected-related",
          id !== selection.blockId && selection.blocks.indexOf(id) !== -1
        );
      });
      Object.keys(linkMap).forEach(function (id) {
        linkMap[id].classList.toggle("fm-selected-link", selection.links.indexOf(id) !== -1);
      });
      root.classList.toggle("fm-selecting", selection.blockId !== null);
    }

    function selectBlock(id) {
      const blocks = [id];
      const links = [];
      cfg.links.forEach(function (link) {
        if (link.from !== id && link.to !== id) return;
        links.push(link.id);
        const other = link.from === id ? link.to : link.from;
        if (other && blocks.indexOf(other) === -1) blocks.push(other);
      });
      selection = { blockId: id, blocks: blocks, links: links };
      applySelection();
    }

    function clearSelection() {
      selection = { blockId: null, blocks: [], links: [] };
      applySelection();
    }

    function toggleSelection(id) {
      if (!id) return;
      if (selection.blockId === id) {
        clearSelection();
      } else {
        selectBlock(id);
      }
    }

    function applyState() {
      Object.keys(blockMap).forEach(function (id) {
        blockMap[id].classList.toggle("fm-active", active.blocks.indexOf(id) !== -1);
        blockMap[id].classList.toggle("fm-related", active.relatedBlocks.indexOf(id) !== -1);
      });
      Object.keys(linkMap).forEach(function (id) {
        linkMap[id].classList.toggle("fm-active", active.links.indexOf(id) !== -1);
      });
      const playing = active.blocks.length > 0 || active.links.length > 0;
      root.classList.toggle("fm-playing", playing);
    }

    function redraw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      Object.keys(linkMap).forEach(function (id) { delete linkMap[id]; });

      const rootRect = root.getBoundingClientRect();
      cfg.links.forEach(function (link) {
        const fromEl = blockMap[link.from];
        const toEl = blockMap[link.to];
        if (!fromEl || !toEl) return;

        const route = routeLink(rectOf(fromEl, rootRect), rectOf(toEl, rootRect));
        const color = blockColor[link.from] || "#64748b";
        const group = svgEl("g", { class: "fm-link" });
        group.appendChild(svgEl("path", { d: route.d, class: "fm-link-hit" }));
        group.appendChild(svgEl("path", { d: route.d, stroke: color, class: "fm-link-line" }));
        arrowHead(group, route.arrow.x1, route.arrow.y1, route.arrow.x2, route.arrow.y2, color);
        if (link.label) {
          const text = svgEl("text", {
            x: route.labelX,
            y: route.labelY,
            class: "fm-link-label",
            fill: color,
            "text-anchor": "middle"
          });
          text.textContent = link.label;
          group.appendChild(text);
        }
        group.addEventListener("mouseenter", function () { group.classList.add("fm-hover"); });
        group.addEventListener("mouseleave", function () { group.classList.remove("fm-hover"); });
        svg.appendChild(group);
        if (link.id) linkMap[link.id] = group;
      });

      applyState();
      applySelection();
    }

    function scheduleRedraw() {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        redraw();
      });
    }

    function highlight(options) {
      const opts = options || {};
      const blocks = opts.blocks || [];
      const links = opts.links || [];
      const related = [];
      links.forEach(function (id) {
        const link = cfg.links.find(function (item) { return item.id === id; });
        if (!link) return;
        if (related.indexOf(link.from) === -1) related.push(link.from);
        if (related.indexOf(link.to) === -1) related.push(link.to);
      });
      active = { blocks: blocks, links: links, relatedBlocks: related };
      applyState();
    }

    function clearHighlight() {
      active = { blocks: [], links: [], relatedBlocks: [] };
      applyState();
    }

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(scheduleRedraw);
      observer.observe(root);
    }
    global.addEventListener("resize", scheduleRedraw);
    root.addEventListener("click", function (event) {
      const target = event.target;
      if (target && target.closest && (target.closest(".fm-block") || target.closest(".fm-link"))) return;
      clearSelection();
    });
    setTimeout(scheduleRedraw, 0);
    setTimeout(scheduleRedraw, 200);

    return {
      root: root,
      blockMap: blockMap,
      linkMap: linkMap,
      redraw: redraw,
      highlight: highlight,
      clearHighlight: clearHighlight,
      selectBlock: selectBlock,
      clearSelection: clearSelection,
      destroy: function () {
        if (observer) observer.disconnect();
        global.removeEventListener("resize", scheduleRedraw);
        hover.destroy();
        root.innerHTML = "";
      }
    };
  }

  function graph(root, config) {
    const cfg = Object.assign({ nodes: [], links: [], columns: 3 }, config || {});
    root.innerHTML = "";
    root.classList.add("fm", "fm-graph");
    const guideTarget = cfg.guideHost || root;
    renderGuide(guideTarget, cfg.guide === false ? false : cfg.guide);

    if (!cfg.nodes.length) {
      root.textContent = "No nodes.";
      return { root: root, redraw: function () {}, destroy: function () { root.innerHTML = ""; } };
    }

    const columns = Math.max(1, Math.min(cfg.columns || 3, cfg.nodes.length));
    const grid = div("fm-graph-grid");
    grid.style.gridTemplateColumns = "repeat(" + columns + ", minmax(0, 1fr))";
    root.appendChild(grid);

    const nodeMap = {};
    const nodeColor = {};
    const hover = makeHoverCard();

    cfg.links.forEach(function (link, index) {
      if (!link.id) link.id = "fm-link-" + index;
    });

    cfg.nodes.forEach(function (node, index) {
      const color = node.color || palette[index % palette.length];
      node.color = color;
      const card = div("fm-node");
      card.style.setProperty("--fm-color", color);
      card.tabIndex = 0;
      card.setAttribute("role", "button");

      const head = div("fm-node-head");
      const dot = div("fm-node-dot");
      dot.style.background = color;
      head.appendChild(dot);
      head.appendChild(div("fm-node-name", node.name || ""));
      head.appendChild(div("fm-node-kind", node.kind || ""));
      card.appendChild(head);
      if (node.ref) card.appendChild(div("fm-node-ref", node.ref));
      if (node.detail) card.appendChild(div("fm-node-detail", node.detail));

      if (node.id) {
        nodeMap[node.id] = card;
        nodeColor[node.id] = color;
      }
      card.addEventListener("mouseenter", function () {
        hover.show(card, {
          name: node.name,
          color: color,
          meta: [
            ["Ref", node.ref || "-"],
            ["Kind", node.kind || "-"],
            ["Detail", node.detail || "-"]
          ],
          explain: node.explain || ("Node " + node.name + (node.kind ? " (" + node.kind + ")" : "") + ".")
        });
      });
      card.addEventListener("mouseleave", hover.hideSoon);
      card.addEventListener("click", function () { toggleSelection(node.id); });
      card.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggleSelection(node.id);
        }
      });
      grid.appendChild(card);
    });

    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "fm-links");
    root.appendChild(svg);

    const linkMap = {};
    let selection = { nodeId: null, nodes: [], links: [] };
    let frame = null;
    let observer = null;

    function applySelection() {
      Object.keys(nodeMap).forEach(function (id) {
        nodeMap[id].classList.toggle("fm-selected", id === selection.nodeId);
        nodeMap[id].classList.toggle(
          "fm-selected-related",
          id !== selection.nodeId && selection.nodes.indexOf(id) !== -1
        );
      });
      Object.keys(linkMap).forEach(function (id) {
        linkMap[id].classList.toggle("fm-selected-link", selection.links.indexOf(id) !== -1);
      });
      root.classList.toggle("fm-selecting", selection.nodeId !== null);
    }

    function selectNode(id) {
      if (!id) return;
      const nodes = [id];
      const links = [];
      cfg.links.forEach(function (link) {
        if (link.from !== id && link.to !== id) return;
        links.push(link.id);
        const other = link.from === id ? link.to : link.from;
        if (other && nodes.indexOf(other) === -1) nodes.push(other);
      });
      selection = { nodeId: id, nodes: nodes, links: links };
      applySelection();
    }

    function clearSelection() {
      selection = { nodeId: null, nodes: [], links: [] };
      applySelection();
    }

    function toggleSelection(id) {
      if (!id) return;
      if (selection.nodeId === id) clearSelection();
      else selectNode(id);
    }

    function rectOf(element, rootRect) {
      const rect = element.getBoundingClientRect();
      return { x: rect.left - rootRect.left, y: rect.top - rootRect.top, w: rect.width, h: rect.height };
    }

    function redraw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      Object.keys(linkMap).forEach(function (id) { delete linkMap[id]; });

      const rootRect = root.getBoundingClientRect();
      cfg.links.forEach(function (link) {
        const fromEl = nodeMap[link.from];
        const toEl = nodeMap[link.to];
        if (!fromEl || !toEl) return;
        const route = routeLink(rectOf(fromEl, rootRect), rectOf(toEl, rootRect));
        const color = nodeColor[link.from] || "#94a3b8";
        const group = svgEl("g", { class: "fm-link" });
        group.appendChild(svgEl("path", { d: route.d, class: "fm-link-hit" }));
        group.appendChild(svgEl("path", { d: route.d, stroke: color, class: "fm-link-line" }));
        arrowHead(group, route.arrow.x1, route.arrow.y1, route.arrow.x2, route.arrow.y2, color);
        if (link.label) {
          const text = svgEl("text", {
            x: route.labelX,
            y: route.labelY,
            class: "fm-link-label",
            fill: color,
            "text-anchor": "middle"
          });
          text.textContent = link.label;
          group.appendChild(text);
        }
        group.addEventListener("mouseenter", function () { group.classList.add("fm-hover"); });
        group.addEventListener("mouseleave", function () { group.classList.remove("fm-hover"); });
        svg.appendChild(group);
        if (link.id) linkMap[link.id] = group;
      });
      applySelection();
    }

    function scheduleRedraw() {
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = null;
        redraw();
      });
    }

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(scheduleRedraw);
      observer.observe(root);
    }
    global.addEventListener("resize", scheduleRedraw);
    root.addEventListener("click", function (event) {
      const target = event.target;
      if (target && target.closest && (target.closest(".fm-node") || target.closest(".fm-link"))) return;
      clearSelection();
    });
    setTimeout(scheduleRedraw, 0);
    setTimeout(scheduleRedraw, 200);

    return {
      root: root,
      nodeMap: nodeMap,
      linkMap: linkMap,
      redraw: redraw,
      selectNode: selectNode,
      clearSelection: clearSelection,
      destroy: function () {
        if (observer) observer.disconnect();
        global.removeEventListener("resize", scheduleRedraw);
        hover.destroy();
        root.innerHTML = "";
      }
    };
  }

  global.FlowMap = { create: create, graph: graph };
})(window);
