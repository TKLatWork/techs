(function (global) {
  const NS = "http://www.w3.org/2000/svg";
  const palette = ["#2563eb", "#0d9488", "#d97706", "#7c3aed", "#dc2626", "#0891b2"];

  function div(className, text) {
    const node = document.createElement("div");
    node.className = className;
    if (text != null) node.textContent = text;
    return node;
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
    const vertical = Math.abs(toCy - fromCy) > Math.abs(toCx - fromCx);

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
      labelY: (startY + endY) / 2 - 6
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
          if (cfg.onBlockEnter) cfg.onBlockEnter(blockEl, block, group);
        });
        blockEl.addEventListener("mouseleave", function () {
          blockEl.classList.remove("fm-hover");
          (blockLinkIds[block.id] || []).forEach(function (id) {
            if (linkMap[id]) linkMap[id].classList.remove("fm-hover");
          });
          if (cfg.onBlockLeave) cfg.onBlockLeave(blockEl, block, group);
        });
        blockEl.addEventListener("click", function () {
          if (cfg.onBlockClick) cfg.onBlockClick(blockEl, block, group);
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
    setTimeout(scheduleRedraw, 0);
    setTimeout(scheduleRedraw, 200);

    return {
      root: root,
      blockMap: blockMap,
      linkMap: linkMap,
      redraw: redraw,
      highlight: highlight,
      clearHighlight: clearHighlight,
      destroy: function () {
        if (observer) observer.disconnect();
        global.removeEventListener("resize", scheduleRedraw);
        root.innerHTML = "";
      }
    };
  }

  global.FlowMap = { create: create };
})(window);
