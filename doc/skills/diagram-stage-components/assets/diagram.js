(function (global) {
  "use strict";

  var SVG_NS = "http://www.w3.org/2000/svg";
  var DEFAULT_ACCENT = "#64748b";
  var DEFAULT_ZOOM = 1;
  var MIN_ZOOM = 0.5;
  var MAX_ZOOM = 2;

  function resolveRoot(target) {
    var root = typeof target === "string" ? document.querySelector(target) : target;
    if (!root) throw new Error("StageDiagram: root element not found");
    return root;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function svgEl(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (key) {
        if (attrs[key] !== undefined && attrs[key] !== null) {
          node.setAttribute(key, attrs[key]);
        }
      });
    }
    return node;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function uniq(list) {
    var out = [];
    var seen = {};
    list.forEach(function (item) {
      if (typeof item !== "string" || !item || seen[item]) return;
      seen[item] = true;
      out.push(item);
    });
    return out;
  }

  function indexFor(value, list, fallback) {
    var max = Math.max(list.length - 1, 0);
    if (typeof value === "number" && isFinite(value)) {
      return clamp(Math.round(value), 0, max);
    }
    if (typeof value === "string" && value) {
      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === value || list[i].name === value) return i;
      }
      var parsed = parseInt(value, 10);
      if (!isNaN(parsed)) return clamp(parsed, 0, max);
    }
    return clamp(fallback, 0, max);
  }

  function normalizeData(raw) {
    var data = raw && typeof raw === "object" ? raw : {};

    var stages = (Array.isArray(data.stages) ? data.stages : []).map(function (stage, index) {
      var src = stage && typeof stage === "object" ? stage : { name: String(stage || "") };
      return {
        id: src.id || "stage-" + index,
        name: src.name || src.label || "Stage " + (index + 1),
        orientation: src.orientation === "vertical" ? "vertical" : "horizontal",
        color: src.color || null,
        description: src.description || ""
      };
    });

    var hStages = stages.filter(function (stage) { return stage.orientation === "horizontal"; });
    var vStages = stages.filter(function (stage) { return stage.orientation === "vertical"; });

    var groups = (Array.isArray(data.groups) ? data.groups : []).map(function (group, index) {
      var src = group && typeof group === "object" ? group : { name: String(group || "") };
      return {
        id: src.id || "group-" + index,
        name: src.name || src.label || "Group " + (index + 1),
        row: indexFor(src.row, hStages, 0),
        column: indexFor(src.column, vStages, 0),
        color: src.color || null,
        description: src.description || ""
      };
    });

    var componentsSrc = Array.isArray(data.components) ? data.components.slice() : [];
    if (!componentsSrc.length && Array.isArray(data.groups)) {
      var inline = [];
      data.groups.forEach(function (group, index) {
        if (group && Array.isArray(group.components)) {
          group.components.forEach(function (component) {
            inline.push(Object.assign({}, component, {
              group: component.group || group.id || "group-" + index
            }));
          });
        }
      });
      componentsSrc = inline;
    }

    var groupIds = {};
    groups.forEach(function (group) { groupIds[group.id] = true; });

    if (!groups.length && componentsSrc.length) {
      groups.push({
        id: "group-default",
        name: "Components",
        row: 0,
        column: 0,
        color: null,
        description: ""
      });
      groupIds["group-default"] = true;
    }

    var defaultGroup = groups.length ? groups[0].id : null;
    var components = componentsSrc.map(function (component, index) {
      var src = component && typeof component === "object" ? component : { name: String(component || "") };
      var groupId = src.group || src.groupId || src.group_id || null;
      if (!groupId || !groupIds[groupId]) groupId = defaultGroup;
      return {
        id: src.id || "comp-" + index,
        name: src.name || src.label || src.title || "Component " + (index + 1),
        subtitle: src.subtitle || src.summary || "",
        group: groupId,
        color: src.color || null,
        description: src.description || "",
        meta: src.meta || null,
        ref: src.ref || src.href || "",
        tabs: Array.isArray(src.tabs) ? src.tabs : null,
        hidden: !!src.hidden
      };
    });

    var componentIds = {};
    components.forEach(function (component) { componentIds[component.id] = true; });

    var links = (Array.isArray(data.links) ? data.links : []).map(function (link, index) {
      var src = link && typeof link === "object" ? link : {};
      return {
        id: src.id || "link-" + index,
        from: src.from || src.source || src.start || "",
        to: src.to || src.target || src.end || "",
        label: src.label || src.name || "",
        color: src.color || null,
        hidden: !!src.hidden
      };
    }).filter(function (link) {
      return link.from && link.to && link.from !== link.to &&
        componentIds[link.from] && componentIds[link.to];
    });

    var linkIds = {};
    links.forEach(function (link) { linkIds[link.id] = true; });

    var steps = (Array.isArray(data.steps) ? data.steps : []).map(function (step, index) {
      var src = step && typeof step === "object" ? step : { label: String(step || "") };
      var comps = [];
      if (Array.isArray(src.components)) comps = comps.concat(src.components);
      if (Array.isArray(src.blocks)) comps = comps.concat(src.blocks);
      if (src.component) comps.push(src.component);
      if (src.block) comps.push(src.block);

      var linkSteps = [];
      if (Array.isArray(src.links)) linkSteps = linkSteps.concat(src.links);
      if (src.link) linkSteps.push(src.link);

      return {
        id: src.id || "step-" + index,
        label: src.label || src.name || src.description || "Step " + (index + 1),
        components: uniq(comps).filter(function (id) { return componentIds[id]; }),
        links: uniq(linkSteps).filter(function (id) { return linkIds[id]; })
      };
    });

    var canvasInput = data.canvas && typeof data.canvas === "object" ? data.canvas : {};
    var canvas = {
      width: Number(canvasInput.width) > 0 ? Number(canvasInput.width) : 1120,
      height: Number(canvasInput.height) > 0 ? Number(canvasInput.height) : null,
      minColWidth: Number(canvasInput.minColWidth) > 0 ? Number(canvasInput.minColWidth) : 260,
      minRowHeight: Number(canvasInput.minRowHeight) > 0 ? Number(canvasInput.minRowHeight) : 200
    };

    var componentMap = {};
    var groupMap = {};
    var linkMap = {};
    components.forEach(function (item) { componentMap[item.id] = item; });
    groups.forEach(function (item) { groupMap[item.id] = item; });
    links.forEach(function (item) { linkMap[item.id] = item; });

    return {
      raw: data,
      stages: stages,
      hStages: hStages,
      vStages: vStages,
      groups: groups,
      components: components,
      links: links,
      steps: steps,
      canvas: canvas,
      componentMap: componentMap,
      groupMap: groupMap,
      linkMap: linkMap
    };
  }

  function pathFromPoints(points, radius) {
    var pts = [];
    points.forEach(function (point) {
      var last = pts[pts.length - 1];
      if (last && Math.abs(last.x - point.x) < 0.01 && Math.abs(last.y - point.y) < 0.01) return;
      pts.push({ x: point.x, y: point.y });
    });
    if (pts.length < 2) return "";

    var simplified = [pts[0]];
    for (var i = 1; i < pts.length - 1; i += 1) {
      var prev = simplified[simplified.length - 1];
      var cur = pts[i];
      var next = pts[i + 1];
      var sameX = Math.abs(prev.x - cur.x) < 0.01 && Math.abs(cur.x - next.x) < 0.01;
      var sameY = Math.abs(prev.y - cur.y) < 0.01 && Math.abs(cur.y - next.y) < 0.01;
      if (!sameX && !sameY) simplified.push(cur);
    }
    simplified.push(pts[pts.length - 1]);
    if (simplified.length < 2) simplified = pts;

    var r = radius || 8;
    var d = "M " + simplified[0].x.toFixed(2) + " " + simplified[0].y.toFixed(2);
    for (var j = 1; j < simplified.length - 1; j += 1) {
      var a = simplified[j - 1];
      var b = simplified[j];
      var c = simplified[j + 1];
      var inLen = Math.hypot(b.x - a.x, b.y - a.y);
      var outLen = Math.hypot(c.x - b.x, c.y - b.y);
      var corner = Math.min(r, inLen / 2, outLen / 2);
      if (corner < 0.5) {
        d += " L " + b.x.toFixed(2) + " " + b.y.toFixed(2);
        continue;
      }
      var inUx = (b.x - a.x) / inLen;
      var inUy = (b.y - a.y) / inLen;
      var outUx = (c.x - b.x) / outLen;
      var outUy = (c.y - b.y) / outLen;
      var p1 = { x: b.x - inUx * corner, y: b.y - inUy * corner };
      var p2 = { x: b.x + outUx * corner, y: b.y + outUy * corner };
      d += " L " + p1.x.toFixed(2) + " " + p1.y.toFixed(2) +
        " Q " + b.x.toFixed(2) + " " + b.y.toFixed(2) + " " + p2.x.toFixed(2) + " " + p2.y.toFixed(2);
    }
    var end = simplified[simplified.length - 1];
    d += " L " + end.x.toFixed(2) + " " + end.y.toFixed(2);
    return { path: d, points: simplified };
  }

  function segmentsOf(points) {
    var segments = [];
    for (var i = 0; i < points.length - 1; i += 1) {
      var a = points[i];
      var b = points[i + 1];
      if (Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01) continue;
      var horizontal = Math.abs(a.y - b.y) < 0.01;
      segments.push({
        horizontal: horizontal,
        x1: Math.min(a.x, b.x),
        x2: Math.max(a.x, b.x),
        y1: Math.min(a.y, b.y),
        y2: Math.max(a.y, b.y),
        fixed: horizontal ? a.y : a.x
      });
    }
    return segments;
  }

  function segmentsConflict(a, b) {
    if (a.horizontal !== b.horizontal) return false;
    if (a.horizontal) {
      if (Math.abs(a.fixed - b.fixed) >= 5) return false;
      return Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) > 4;
    }
    if (Math.abs(a.fixed - b.fixed) >= 5) return false;
    return Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) > 4;
  }

  function segmentHitsRect(segment, rect, margin) {
    if (segment.horizontal) {
      if (segment.fixed < rect.y - margin || segment.fixed > rect.y + rect.h + margin) return false;
      return segment.x2 >= rect.x - margin && segment.x1 <= rect.x + rect.w + margin;
    }
    if (segment.fixed < rect.x - margin || segment.fixed > rect.x + rect.w + margin) return false;
    return segment.y2 >= rect.y - margin && segment.y1 <= rect.y + rect.h + margin;
  }

  function pointOnSide(box, side, offset) {
    var margin = 10;
    if (side === "right") {
      return { x: box.x + box.w, y: clamp(box.cy + offset, box.y + margin, box.y + box.h - margin), side: side };
    }
    if (side === "left") {
      return { x: box.x, y: clamp(box.cy + offset, box.y + margin, box.y + box.h - margin), side: side };
    }
    if (side === "bottom") {
      return { x: clamp(box.cx + offset, box.x + margin, box.x + box.w - margin), y: box.y + box.h, side: side };
    }
    return { x: clamp(box.cx + offset, box.x + margin, box.x + box.w - margin), y: box.y, side: side };
  }

  function sideClearance(box, side, boxes, ignoreIds) {
    var min = 200;
    boxes.forEach(function (other) {
      if (other.id === box.id || ignoreIds[other.id]) return;
      var overlapsY = other.y < box.y + box.h + 4 && other.y + other.h > box.y - 4;
      var overlapsX = other.x < box.x + box.w + 4 && other.x + other.w > box.x - 4;
      if (side === "right") {
        if (!overlapsY) return;
        var rightGap = other.x - (box.x + box.w);
        if (rightGap >= -1) min = Math.min(min, Math.max(0, rightGap));
      } else if (side === "left") {
        if (!overlapsY) return;
        var leftGap = box.x - (other.x + other.w);
        if (leftGap >= -1) min = Math.min(min, Math.max(0, leftGap));
      } else if (side === "bottom") {
        if (!overlapsX) return;
        var bottomGap = other.y - (box.y + box.h);
        if (bottomGap >= -1) min = Math.min(min, Math.max(0, bottomGap));
      } else if (side === "top") {
        if (!overlapsX) return;
        var topGap = box.y - (other.y + other.h);
        if (topGap >= -1) min = Math.min(min, Math.max(0, topGap));
      }
    });
    return min;
  }

  function pickSides(a, b, boxes) {
    var gapX = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w));
    var gapY = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));
    var dx = b.cx - a.cx;
    var dy = b.cy - a.cy;
    var hSides = dx >= 0 ? ["right", "left"] : ["left", "right"];
    var vSides = dy >= 0 ? ["bottom", "top"] : ["top", "bottom"];

    function score(gap, sides) {
      var ignoreA = {}; ignoreA[b.id] = true;
      var ignoreB = {}; ignoreB[a.id] = true;
      var srcClear = sideClearance(a, sides[0], boxes, ignoreA);
      var dstClear = sideClearance(b, sides[1], boxes, ignoreB);
      var value = gap >= 0 ? Math.min(gap, 360) : -500;
      if (srcClear < 20) value -= 320;
      else value += Math.min(srcClear, 60);
      if (dstClear < 20) value -= 320;
      else value += Math.min(dstClear, 60);
      return value;
    }

    var hScore = score(gapX, hSides);
    var vScore = score(gapY, vSides);
    if (hScore !== vScore) return hScore > vScore ? hSides : vSides;
    if (Math.abs(dx) >= Math.abs(dy)) return hSides;
    return vSides;
  }

  function buildPathPoints(p0, p1, sideA, lane) {
    if (sideA === "left" || sideA === "right") {
      var midX = (p0.x + p1.x) / 2 + lane;
      return [p0, { x: midX, y: p0.y }, { x: midX, y: p1.y }, p1];
    }
    var midY = (p0.y + p1.y) / 2 + lane;
    return [p0, { x: p0.x, y: midY }, { x: p1.x, y: midY }, p1];
  }

  function rectsOverlap(a, b, pad) {
    return a.x < b.x + b.w + pad &&
      a.x + a.w + pad > b.x &&
      a.y < b.y + b.h + pad &&
      a.y + a.h + pad > b.y;
  }

  function chooseLabelPoint(text, points, componentBoxes, placedLabels) {
    var width = Math.max(24, String(text).length * 5.4 + 8);
    var height = 13;
    var fractions = [0.5, 0.3, 0.7];
    var offsets = [0, -18, 18, -34, 34, -48, 48];
    var best = null;

    for (var i = 0; i < points.length - 1; i += 1) {
      var a = points[i];
      var b = points[i + 1];
      var length = Math.hypot(b.x - a.x, b.y - a.y);
      if (length < 6) continue;
      var horizontalSegment = Math.abs(b.y - a.y) < 0.01;
      for (var o = 0; o < offsets.length; o += 1) {
        var offset = offsets[o];
        for (var j = 0; j < fractions.length; j += 1) {
          var t = fractions[j];
          var x = a.x + (b.x - a.x) * t + (horizontalSegment ? 0 : offset);
          var y = a.y + (b.y - a.y) * t + (horizontalSegment ? offset : 0);
          var rect = { x: x - width / 2, y: y - height / 2, w: width, h: height };
          var score = 0;
          placedLabels.forEach(function (placed) {
            if (rectsOverlap(rect, placed, 3)) score += 20;
          });
          componentBoxes.forEach(function (box) {
            if (rectsOverlap(rect, box, 1)) score += 4;
          });
          score += Math.abs(offset) * 0.02;
          if (!best || score < best.score ||
              (score === best.score && length > best.length)) {
            best = { x: x, y: y, rect: rect, score: score, length: length };
          }
        }
      }
    }

    if (!best && points.length) {
      var last = points[0];
      best = {
        x: last.x,
        y: last.y,
        rect: { x: last.x - width / 2, y: last.y - height / 2, w: width, h: height },
        score: 99
      };
    }
    return best;
  }

  function StageDiagram(root, data) {
    if (!(this instanceof StageDiagram)) return new StageDiagram(root, data);

    this.root = resolveRoot(root);
    this.root.classList.add("sd-host");

    this.data = null;
    this.zoom = DEFAULT_ZOOM;
    this.selected = {};
    this.activeStep = -1;
    this.hiddenGroups = {};
    this.hiddenStages = {};
    this.controlsHidden = false;
    this.peekTimer = null;
    this.hideDetailTimer = null;
    this.linkRaf = null;
    this.resizeObserver = null;
    this.detailState = { componentId: null, tabIndex: 0, expanded: false, pointer: null };
    this.detailMoveRaf = null;

    this.stageEls = {};
    this.groupEls = {};
    this.compEls = {};
    this.hoveredCompId = null;

    this._onKeyDown = this.handleKeyDown.bind(this);
    document.addEventListener("keydown", this._onKeyDown);

    this.setData(data);
  }

  StageDiagram.prototype.setData = function (data) {
    if (this.linkRaf) {
      cancelAnimationFrame(this.linkRaf);
      this.linkRaf = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    this.data = normalizeData(data);
    this.zoom = DEFAULT_ZOOM;
    this.selected = {};
    this.activeStep = -1;
    this.hiddenGroups = {};
    this.hiddenStages = {};
    this.controlsHidden = false;
    this.detailState = { componentId: null, tabIndex: 0, expanded: false, pointer: null };
    this.stageEls = {};
    this.groupEls = {};
    this.compEls = {};
    this.hoveredCompId = null;

    this.build();
  };

  StageDiagram.prototype.build = function () {
    if (this.hideDetailTimer) {
      clearTimeout(this.hideDetailTimer);
      this.hideDetailTimer = null;
    }
    this.root.innerHTML = "";

    var data = this.data;
    var app = el("div", "sd-app");
    this.app = app;
    app.style.setProperty("--sd-zoom", String(this.zoom));

    this.controls = this.buildControls();
    app.appendChild(this.controls);

    this.toggleBtn = el("button", "sd-control-toggle", "Show controls");
    this.toggleBtn.type = "button";
    this.toggleBtn.setAttribute("aria-label", "Show controls");
    this.toggleBtn.setAttribute("aria-pressed", "false");
    app.appendChild(this.toggleBtn);

    var viewport = el("div", "sd-viewport");
    this.viewport = viewport;
    var zoomSpace = el("div", "sd-zoom-space");
    this.zoomSpace = zoomSpace;
    var zoomLayer = el("div", "sd-zoom");
    this.zoomLayer = zoomLayer;
    var surface = el("div", "sd-surface");
    this.surface = surface;

    surface.style.minWidth = data.canvas.width + "px";
    if (data.canvas.height) surface.style.minHeight = data.canvas.height + "px";

    var grid = el("div", "sd-grid");
    this.grid = grid;
    var cols = Math.max(data.vStages.length, 1);
    var rows = Math.max(data.hStages.length, 1);
    grid.style.gridTemplateColumns = "repeat(" + cols + ", minmax(" + data.canvas.minColWidth + "px, 1fr))";
    grid.style.gridTemplateRows = "repeat(" + rows + ", minmax(" + data.canvas.minRowHeight + "px, auto))";

    this.buildStages(grid);
    this.buildGroupsAndComponents(grid);

    if (!data.components.length) {
      var empty = el("div", "sd-empty", "No components to display.");
      surface.appendChild(empty);
    }

    var svg = svgEl("svg", { "class": "sd-links", "aria-hidden": "true" });
    this.svg = svg;
    surface.appendChild(grid);
    surface.appendChild(svg);

    zoomLayer.appendChild(surface);
    zoomSpace.appendChild(zoomLayer);
    viewport.appendChild(zoomSpace);
    app.appendChild(viewport);

    this.detail = el("div", "sd-detail");
    this.detail.hidden = true;
    this.detail.setAttribute("role", "region");
    this.detail.setAttribute("aria-label", "Component details");
    app.appendChild(this.detail);

    this.status = el("div", "sd-status");
    this.status.setAttribute("aria-live", "polite");
    app.appendChild(this.status);

    this.root.appendChild(app);

    this.bindEvents();
    this.updateZoomLayout();
    this.updateZoomUi();
    this.updateStepUi();
    this.applyVisibility();
    this.syncDetailConstraint();

    if (typeof ResizeObserver !== "undefined") {
      var self = this;
      this.resizeObserver = new ResizeObserver(function () {
        self.scheduleLinks();
      });
      this.resizeObserver.observe(this.surface);
    }
    window.addEventListener("resize", this.scheduleLinksBound || (this.scheduleLinksBound = this.scheduleLinks.bind(this)));
  };

  StageDiagram.prototype.buildStages = function (grid) {
    var self = this;
    var data = this.data;

    data.hStages.forEach(function (stage, index) {
      var band = el("div", "sd-stage sd-stage--horizontal");
      band.style.gridRow = String(index + 1);
      band.style.gridColumn = "1 / -1";
      band.dataset.stageId = stage.id;
      if (stage.color) band.style.setProperty("--sd-stage-color", stage.color);
      var label = el("span", "sd-stage-label", stage.name);
      if (stage.description) label.title = stage.description;
      band.appendChild(label);
      grid.appendChild(band);
      self.stageEls[stage.id] = band;
    });

    data.vStages.forEach(function (stage, index) {
      var band = el("div", "sd-stage sd-stage--vertical");
      band.style.gridColumn = String(index + 1);
      band.style.gridRow = "1 / -1";
      band.dataset.stageId = stage.id;
      if (stage.color) band.style.setProperty("--sd-stage-color", stage.color);
      var label = el("span", "sd-stage-label", stage.name);
      if (stage.description) label.title = stage.description;
      band.appendChild(label);
      grid.appendChild(band);
      self.stageEls[stage.id] = band;
    });
  };

  StageDiagram.prototype.buildGroupsAndComponents = function (grid) {
    var self = this;
    var data = this.data;
    var cells = {};

    data.groups.forEach(function (group) {
      var key = group.row + ":" + group.column;
      var cell = cells[key];
      if (!cell) {
        cell = el("div", "sd-cell");
        cell.style.gridRow = String(group.row + 1);
        cell.style.gridColumn = String(group.column + 1);
        grid.appendChild(cell);
        cells[key] = cell;
      }

      var groupEl = el("div", "sd-group");
      groupEl.dataset.groupId = group.id;
      if (group.color) groupEl.style.setProperty("--sd-group-accent", group.color);

      var title = el("div", "sd-group-title");
      title.appendChild(el("span", "sd-group-name", group.name));
      if (group.description) title.title = group.description;
      groupEl.appendChild(title);

      var body = el("div", "sd-group-body");
      groupEl.appendChild(body);
      cell.appendChild(groupEl);
      self.groupEls[group.id] = groupEl;
    });

    data.components.forEach(function (component) {
      var groupEl = self.groupEls[component.group];
      if (!groupEl) return;
      var body = groupEl.querySelector(".sd-group-body");
      var btn = el("button", "sd-comp");
      btn.type = "button";
      btn.dataset.componentId = component.id;
      btn.setAttribute("aria-pressed", "false");
      btn.style.setProperty("--sd-accent", component.color || DEFAULT_ACCENT);

      btn.appendChild(el("span", "sd-comp-name", component.name));
      if (component.subtitle) btn.appendChild(el("span", "sd-comp-sub", component.subtitle));

      body.appendChild(btn);
      self.compEls[component.id] = btn;
    });
  };

  StageDiagram.prototype.buildControls = function () {
    var self = this;
    var data = this.data;
    var controls = el("div", "sd-controls");
    controls.setAttribute("role", "region");
    controls.setAttribute("aria-label", "Diagram controls");

    var inner = el("div", "sd-controls-inner");
    controls.appendChild(inner);

    var playback = el("div", "sd-control-section sd-control-playback");
    playback.appendChild(el("span", "sd-control-label", "Playback"));
    var prevBtn = el("button", "sd-btn", "Prev");
    prevBtn.type = "button";
    prevBtn.setAttribute("aria-label", "Previous step");
    prevBtn.addEventListener("click", function () { self.prevStep(); });
    var nextBtn = el("button", "sd-btn", "Next");
    nextBtn.type = "button";
    nextBtn.setAttribute("aria-label", "Next step");
    nextBtn.addEventListener("click", function () { self.nextStep(); });
    var counter = el("span", "sd-step-counter", "0 / 0");
    var stepLabel = el("span", "sd-step-label", "");
    playback.appendChild(prevBtn);
    playback.appendChild(nextBtn);
    playback.appendChild(counter);
    playback.appendChild(stepLabel);
    inner.appendChild(playback);
    this.prevBtn = prevBtn;
    this.nextBtn = nextBtn;
    this.stepCounter = counter;
    this.stepLabel = stepLabel;

    var zoomSection = el("div", "sd-control-section sd-control-zoom");
    zoomSection.appendChild(el("span", "sd-control-label", "Zoom"));
    var zoomOut = el("button", "sd-btn", "-");
    zoomOut.type = "button";
    zoomOut.setAttribute("aria-label", "Zoom out");
    zoomOut.addEventListener("click", function () { self.zoomOut(); });
    var zoomLabel = el("span", "sd-zoom-label", "100%");
    var zoomIn = el("button", "sd-btn", "+");
    zoomIn.type = "button";
    zoomIn.setAttribute("aria-label", "Zoom in");
    zoomIn.addEventListener("click", function () { self.zoomIn(); });
    var zoomReset = el("button", "sd-btn", "Reset");
    zoomReset.type = "button";
    zoomReset.addEventListener("click", function () { self.setZoom(1); });
    zoomSection.appendChild(zoomOut);
    zoomSection.appendChild(zoomLabel);
    zoomSection.appendChild(zoomIn);
    zoomSection.appendChild(zoomReset);
    inner.appendChild(zoomSection);
    this.zoomLabel = zoomLabel;
    this.zoomOutBtn = zoomOut;
    this.zoomInBtn = zoomIn;

    var filters = el("div", "sd-control-section sd-control-filters");
    filters.appendChild(el("span", "sd-control-label", "Filters"));
    this.popovers = [];

    function createPopover(title, items) {
      var wrap = el("div", "sd-popover");
      var btn = el("button", "sd-btn sd-popover-toggle");
      btn.type = "button";
      btn.setAttribute("aria-haspopup", "true");
      btn.setAttribute("aria-expanded", "false");
      btn.appendChild(document.createTextNode(title));
      var caret = el("span", "sd-caret");
      caret.setAttribute("aria-hidden", "true");
      btn.appendChild(caret);

      var menu = el("div", "sd-popover-menu");
      menu.hidden = true;
      var list = el("div", "sd-checklist");
      items.forEach(function (item) {
        var label = el("label", "sd-check");
        var input = document.createElement("input");
        input.type = "checkbox";
        input.checked = true;
        if (item.title) input.title = item.title;
        input.addEventListener("change", item.onChange);
        label.appendChild(input);
        label.appendChild(el("span", "", item.name));
        list.appendChild(label);
      });
      menu.appendChild(list);
      wrap.appendChild(btn);
      wrap.appendChild(menu);

      btn.addEventListener("click", function (event) {
        event.stopPropagation();
        var open = !wrap.classList.contains("is-open");
        self.closePopovers();
        if (open) {
          wrap.classList.add("is-open");
          menu.hidden = false;
          btn.setAttribute("aria-expanded", "true");
        }
      });

      self.popovers.push({ wrap: wrap, button: btn, menu: menu });
      return wrap;
    }

    filters.appendChild(createPopover("Groups", data.groups.map(function (group) {
      return {
        name: group.name,
        onChange: function (event) {
          if (event.target.checked) delete self.hiddenGroups[group.id];
          else self.hiddenGroups[group.id] = true;
          self.applyVisibility();
        }
      };
    })));

    filters.appendChild(createPopover("Stages", data.stages.map(function (stage) {
      return {
        name: stage.name,
        title: stage.orientation === "vertical" ? "Vertical stage" : "Horizontal stage",
        onChange: function (event) {
          if (event.target.checked) delete self.hiddenStages[stage.id];
          else self.hiddenStages[stage.id] = true;
          self.applyVisibility();
        }
      };
    })));
    inner.appendChild(filters);

    var hideBtn = el("button", "sd-btn sd-hide-controls", "Hide");
    hideBtn.type = "button";
    hideBtn.addEventListener("click", function () { self.toggleControls(false); });
    inner.appendChild(hideBtn);

    return controls;
  };

  StageDiagram.prototype.bindEvents = function () {
    var self = this;
    var app = this.app;

    this.toggleBtn.addEventListener("click", function () {
      self.toggleControls();
    });

    if (this.viewport) {
      this.viewport.addEventListener("scroll", function () {
        if (self.detailState.componentId) self.repositionDetail();
      });
    }

    this.detail.addEventListener("mouseenter", function () {
      if (self.hideDetailTimer) {
        clearTimeout(self.hideDetailTimer);
        self.hideDetailTimer = null;
      }
    });
    this.detail.addEventListener("mouseleave", function () {
      self.scheduleHideDetail();
    });
    this.detail.addEventListener("focusin", function () {
      if (self.hideDetailTimer) {
        clearTimeout(self.hideDetailTimer);
        self.hideDetailTimer = null;
      }
    });
    this.detail.addEventListener("focusout", function () {
      self.scheduleHideDetail();
    });

    this.grid.addEventListener("mouseover", function (event) {
      var compEl = event.target.closest ? event.target.closest(".sd-comp") : null;
      if (!compEl || !self.grid.contains(compEl)) return;
      if (event.relatedTarget && compEl.contains(event.relatedTarget)) return;
      self.showDetail(compEl.dataset.componentId, compEl, { x: event.clientX, y: event.clientY });
    });

    this.grid.addEventListener("mousemove", function (event) {
      var compEl = event.target.closest ? event.target.closest(".sd-comp") : null;
      if (!compEl || self.detailState.componentId !== compEl.dataset.componentId) return;
      self.detailState.pointer = { x: event.clientX, y: event.clientY };
      if (self.detailMoveRaf) return;
      self.detailMoveRaf = requestAnimationFrame(function () {
        self.detailMoveRaf = null;
        self.repositionDetail();
      });
    });

    this.grid.addEventListener("mouseout", function (event) {
      var compEl = event.target.closest ? event.target.closest(".sd-comp") : null;
      if (!compEl) return;
      if (event.relatedTarget && compEl.contains(event.relatedTarget)) return;
      self.scheduleHideDetail();
    });

    this.grid.addEventListener("focusin", function (event) {
      var compEl = event.target.closest ? event.target.closest(".sd-comp") : null;
      if (compEl) self.showDetail(compEl.dataset.componentId, compEl);
    });

    this.grid.addEventListener("focusout", function (event) {
      var compEl = event.target.closest ? event.target.closest(".sd-comp") : null;
      if (!compEl) return;
      self.scheduleHideDetail();
    });

    this.grid.addEventListener("click", function (event) {
      var compEl = event.target.closest ? event.target.closest(".sd-comp") : null;
      if (!compEl) return;
      self.toggleSelect(compEl.dataset.componentId, event);
    });

    app.addEventListener("click", function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      if (!target.closest(".sd-popover")) self.closePopovers();
      if (target.closest(".sd-comp") || target.closest(".sd-detail") ||
          target.closest(".sd-controls") || target.closest(".sd-control-toggle")) return;
      if (Object.keys(self.selected).length) {
        self.selected = {};
        self.syncSelectionUi();
        self.applyFocus();
      }
    });

    if (this.surface && !this.data.components.length) {
      this.scheduleLinks();
    }
  };

  StageDiagram.prototype.toggleControls = function (forceHidden) {
    var hidden = typeof forceHidden === "boolean" ? forceHidden : !this.controlsHidden;
    this.controlsHidden = hidden;
    this.app.classList.toggle("is-controls-hidden", hidden);
    if (hidden) this.closePopovers();
    this.toggleBtn.textContent = "Show controls";
    this.toggleBtn.setAttribute("aria-label", "Show controls");
    this.toggleBtn.setAttribute("aria-pressed", String(hidden));
  };

  StageDiagram.prototype.closePopovers = function () {
    if (!this.popovers) return;
    this.popovers.forEach(function (popover) {
      popover.wrap.classList.remove("is-open");
      popover.menu.hidden = true;
      popover.button.setAttribute("aria-expanded", "false");
    });
  };

  StageDiagram.prototype.isComponentVisible = function (component) {
    if (!component || component.hidden) return false;
    var group = this.data.groupMap[component.group];
    if (!group) return false;
    if (this.hiddenGroups[group.id]) return false;
    var hStage = this.data.hStages[group.row];
    if (hStage && this.hiddenStages[hStage.id]) return false;
    var vStage = this.data.vStages[group.column];
    if (vStage && this.hiddenStages[vStage.id]) return false;
    return true;
  };

  StageDiagram.prototype.applyVisibility = function () {
    var self = this;
    var data = this.data;

    data.stages.forEach(function (stage) {
      var stageEl = self.stageEls[stage.id];
      if (stageEl) stageEl.classList.toggle("is-hidden", !!self.hiddenStages[stage.id]);
    });

    data.groups.forEach(function (group) {
      var groupEl = self.groupEls[group.id];
      if (!groupEl) return;
      var hStage = data.hStages[group.row];
      var vStage = data.vStages[group.column];
      var hidden = !!self.hiddenGroups[group.id] ||
        (hStage && self.hiddenStages[hStage.id]) ||
        (vStage && self.hiddenStages[vStage.id]);
      groupEl.classList.toggle("is-hidden", !!hidden);
    });

    data.components.forEach(function (component) {
      var compEl = self.compEls[component.id];
      if (compEl) compEl.classList.toggle("is-hidden", !self.isComponentVisible(component));
    });

    var selectedIds = Object.keys(this.selected);
    selectedIds.forEach(function (id) {
      var component = data.componentMap[id];
      if (!self.isComponentVisible(component)) delete self.selected[id];
    });

    if (this.detailState.componentId) {
      var activeComp = data.componentMap[this.detailState.componentId];
      if (!this.isComponentVisible(activeComp)) this.hideDetail();
    }

    this.syncSelectionUi();
    this.renderLinks();
    this.applyFocus();
  };

  StageDiagram.prototype.toggleSelect = function (id, event) {
    if (!this.data.componentMap[id]) return;
    var multi = event && (event.ctrlKey || event.metaKey || event.shiftKey);
    if (multi) {
      if (this.selected[id]) delete this.selected[id];
      else this.selected[id] = true;
    } else if (Object.keys(this.selected).length === 1 && this.selected[id]) {
      this.selected = {};
    } else {
      this.selected = {};
      this.selected[id] = true;
    }
    this.syncSelectionUi();
    this.applyFocus();
  };

  StageDiagram.prototype.select = function (ids) {
    this.selected = {};
    if (Array.isArray(ids)) {
      var self = this;
      ids.forEach(function (id) {
        if (self.data.componentMap[id]) self.selected[id] = true;
      });
    } else if (ids && this.data.componentMap[ids]) {
      this.selected[ids] = true;
    }
    this.syncSelectionUi();
    this.applyFocus();
  };

  StageDiagram.prototype.syncSelectionUi = function () {
    var self = this;
    this.data.components.forEach(function (component) {
      var compEl = self.compEls[component.id];
      if (compEl) compEl.setAttribute("aria-pressed", String(!!self.selected[component.id]));
    });
  };

  StageDiagram.prototype.applyFocus = function () {
    var self = this;
    var selectedIds = Object.keys(this.selected);
    var hasSelection = selectedIds.length > 0;
    var step = this.activeStep >= 0 ? this.data.steps[this.activeStep] : null;
    var stepComps = {};
    var stepLinks = {};
    if (step) {
      step.components.forEach(function (id) { stepComps[id] = true; });
      step.links.forEach(function (id) { stepLinks[id] = true; });
    }

    var related = {};
    var selectedLinks = {};
    if (hasSelection) {
      this.data.links.forEach(function (link) {
        var fromSelected = !!self.selected[link.from];
        var toSelected = !!self.selected[link.to];
        if (fromSelected || toSelected) {
          selectedLinks[link.id] = true;
          if (fromSelected) related[link.to] = true;
          if (toSelected) related[link.from] = true;
        }
      });
      selectedIds.forEach(function (id) { delete related[id]; });
    }

    var hasFocus = hasSelection || !!step;

    this.data.components.forEach(function (component) {
      var compEl = self.compEls[component.id];
      if (!compEl) return;
      var isSelected = !!self.selected[component.id];
      var isStep = !!stepComps[component.id];
      var isRelated = !!related[component.id];
      var active = isSelected || isStep || isRelated;
      compEl.classList.toggle("is-selected", isSelected);
      compEl.classList.toggle("is-step", isStep);
      compEl.classList.toggle("is-related", isRelated && !isSelected && !isStep);
      compEl.classList.toggle("is-dimmed", hasFocus && !active);
    });

    this.data.links.forEach(function (link) {
      var linkEl = self.svg ? self.svg.querySelector('[data-link-id="' + cssEscape(link.id) + '"]') : null;
      if (!linkEl) return;
      var isStep = !!stepLinks[link.id];
      var isSelectedLink = !!selectedLinks[link.id];
      var active = isStep || isSelectedLink;
      linkEl.classList.toggle("is-step", isStep);
      linkEl.classList.toggle("is-highlighted", isSelectedLink);
      linkEl.classList.toggle("is-dimmed", hasFocus && !active);
    });
  };

  function cssEscape(value) {
    if (global.CSS && typeof global.CSS.escape === "function") return global.CSS.escape(String(value));
    return String(value).replace(/["\\]/g, "\\$&");
  }

  StageDiagram.prototype.renderLinks = function () {
    if (!this.svg || !this.surface) return;
    var self = this;
    var data = this.data;
    while (this.svg.firstChild) this.svg.removeChild(this.svg.firstChild);

    var width = this.surface.clientWidth;
    var height = this.surface.clientHeight;
    if (!width || !height) return;

    this.svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    this.svg.setAttribute("width", String(width));
    this.svg.setAttribute("height", String(height));

    var scale = this.zoom || 1;
    var surfaceRect = this.surface.getBoundingClientRect();
    var boxes = {};
    data.components.forEach(function (component) {
      if (!self.isComponentVisible(component)) return;
      var compEl = self.compEls[component.id];
      if (!compEl) return;
      var rect = compEl.getBoundingClientRect();
      if (!rect.width && !rect.height) return;
      boxes[component.id] = {
        id: component.id,
        x: (rect.left - surfaceRect.left) / scale,
        y: (rect.top - surfaceRect.top) / scale,
        w: rect.width / scale,
        h: rect.height / scale,
        cx: (rect.left - surfaceRect.left) / scale + (rect.width / scale) / 2,
        cy: (rect.top - surfaceRect.top) / scale + (rect.height / scale) / 2
      };
    });

    var componentBoxes = Object.keys(boxes).map(function (id) { return boxes[id]; });
    var visibleLinks = data.links.filter(function (link) {
      return !link.hidden && boxes[link.from] && boxes[link.to];
    });

    var sideGroups = {};
    var sideMap = {};
    visibleLinks.forEach(function (link) {
      var sides = pickSides(boxes[link.from], boxes[link.to], componentBoxes);
      sideMap[link.id] = { source: sides[0], target: sides[1] };
      var keys = [link.from + ":" + sides[0], link.to + ":" + sides[1]];
      keys.forEach(function (key) {
        if (!sideGroups[key]) sideGroups[key] = [];
        sideGroups[key].push(link.id);
      });
    });

    var occupied = [];
    var placedLabels = [];
    var laneOffsets = [0, 14, -14, 28, -28, 42, -42, 56, -56, 70, -70, 84, -84, 98, -98, 112, -112, 126, -126, 140, -140];
    var obstacles = Object.keys(boxes).map(function (id) { return { id: id, rect: boxes[id] }; });

    visibleLinks.forEach(function (link) {
      var sourceBox = boxes[link.from];
      var targetBox = boxes[link.to];
      var sides = sideMap[link.id];
      var sourceIndex = sideGroups[link.from + ":" + sides.source].indexOf(link.id);
      var sourceCount = sideGroups[link.from + ":" + sides.source].length;
      var targetIndex = sideGroups[link.to + ":" + sides.target].indexOf(link.id);
      var targetCount = sideGroups[link.to + ":" + sides.target].length;
      var sourceOffset = (sourceIndex - (sourceCount - 1) / 2) * 10;
      var targetOffset = (targetIndex - (targetCount - 1) / 2) * 10;
      var p0 = pointOnSide(sourceBox, sides.source, sourceOffset);
      var p1 = pointOnSide(targetBox, sides.target, targetOffset);

      var otherObstacles = obstacles.filter(function (item) {
        return item.id !== link.from && item.id !== link.to;
      }).map(function (item) { return item.rect; });

      var best = null;
      for (var i = 0; i < laneOffsets.length; i += 1) {
        var rawPoints = buildPathPoints(p0, p1, sides.source, laneOffsets[i]);
        var shaped = pathFromPoints(rawPoints, 8);
        if (!shaped) continue;
        var segments = segmentsOf(shaped.points);
        var linkConflicts = 0;
        var obstacleConflicts = 0;
        segments.forEach(function (segment) {
          occupied.forEach(function (used) {
            if (segmentsConflict(segment, used)) linkConflicts += 1;
          });
          otherObstacles.forEach(function (rect) {
            if (segmentHitsRect(segment, rect, 6)) obstacleConflicts += 1;
          });
        });
        var score = linkConflicts * 12 + obstacleConflicts * 8;
        var candidate = { shaped: shaped, segments: segments, score: score };
        if (!best || score < best.score) best = candidate;
        if (score === 0) break;
      }
      if (!best) return;

      best.segments.forEach(function (segment) { occupied.push(segment); });

      var group = svgEl("g", { "class": "sd-link", "data-link-id": link.id });
      if (link.color) group.style.setProperty("--sd-link-color", link.color);

      var title = svgEl("title");
      title.textContent = (link.label ? link.label + ": " : "") +
        (data.componentMap[link.from].name + " to " + data.componentMap[link.to].name);
      group.appendChild(title);

      var hit = svgEl("path", { "class": "sd-link-hit", "d": best.shaped.path });
      var line = svgEl("path", { "class": "sd-link-path", "d": best.shaped.path });
      group.appendChild(hit);
      group.appendChild(line);

      if (link.label) {
        var labelPoint = chooseLabelPoint(link.label, best.shaped.points, componentBoxes, placedLabels);
        if (labelPoint) {
          placedLabels.push(labelPoint.rect);
          var label = svgEl("text", {
            "class": "sd-link-label",
            "x": labelPoint.x.toFixed(2),
            "y": labelPoint.y.toFixed(2),
            "text-anchor": "middle",
            "dominant-baseline": "middle"
          });
          label.textContent = link.label;
          group.appendChild(label);
        }
      }

      var pts = best.shaped.points;
      var last = pts[pts.length - 1];
      var prev = pts[pts.length - 2];
      var dx = last.x - prev.x;
      var dy = last.y - prev.y;
      var length = Math.hypot(dx, dy);
      if (length > 0.01) {
        var ux = dx / length;
        var uy = dy / length;
        var back = 8;
        var half = 3.6;
        var tip = last;
        var baseX = last.x - ux * back;
        var baseY = last.y - uy * back;
        var arrow = svgEl("polygon", {
          "class": "sd-link-arrow",
          "points": [
            tip.x.toFixed(2) + "," + tip.y.toFixed(2),
            (baseX + -uy * half).toFixed(2) + "," + (baseY + ux * half).toFixed(2),
            (baseX - -uy * half).toFixed(2) + "," + (baseY - ux * half).toFixed(2)
          ].join(" ")
        });
        group.appendChild(arrow);
      }

      self.svg.appendChild(group);
    });
  };

  StageDiagram.prototype.scheduleLinks = function () {
    var self = this;
    if (this.linkRaf) return;
    this.linkRaf = requestAnimationFrame(function () {
      self.linkRaf = null;
      self.updateZoomLayout();
      self.renderLinks();
      self.applyFocus();
    });
  };

  StageDiagram.prototype.updateZoomLayout = function () {
    if (!this.viewport || !this.zoomSpace || !this.zoomLayer || !this.surface || !this.app) return;
    var naturalWidth = Math.max(this.data.canvas.width, this.app.clientWidth || 0);
    this.zoomLayer.style.width = naturalWidth + "px";
    var naturalHeight = this.surface.offsetHeight || this.data.canvas.height || 0;
    var zoom = this.zoom || 1;
    this.zoomSpace.style.width = Math.ceil(naturalWidth * zoom) + "px";
    this.zoomSpace.style.height = Math.ceil(naturalHeight * zoom) + "px";
  };

  StageDiagram.prototype.linksForComponent = function (componentId) {
    var data = this.data;
    return data.links.filter(function (link) {
      return link.from === componentId || link.to === componentId;
    });
  };

  StageDiagram.prototype.showDetail = function (componentId, anchorEl, pointer) {
    var component = this.data.componentMap[componentId];
    if (!component || !this.isComponentVisible(component)) return;
    if (this.hideDetailTimer) {
      clearTimeout(this.hideDetailTimer);
      this.hideDetailTimer = null;
    }
    this.hoveredCompId = componentId;
    if (this.detailState.componentId !== componentId) {
      this.detailState.componentId = componentId;
      this.detailState.tabIndex = 0;
      this.detailState.pointer = pointer ? { x: pointer.x, y: pointer.y } : null;
    } else if (pointer) {
      this.detailState.pointer = { x: pointer.x, y: pointer.y };
    }
    this.detail.hidden = false;
    this.detail.classList.toggle("sd-detail--expanded", !!this.detailState.expanded);
    this.detail.style.setProperty("--sd-accent", component.color || DEFAULT_ACCENT);
    this.renderDetail(component, anchorEl || this.compEls[componentId]);
  };

  StageDiagram.prototype.renderDetail = function (component, anchorEl) {
    var self = this;
    var detail = this.detail;
    detail.innerHTML = "";

    var header = el("div", "sd-detail-header");
    var info = el("div", "sd-detail-info");
    info.appendChild(el("div", "sd-detail-title", component.name));
    if (component.subtitle) info.appendChild(el("div", "sd-detail-subtitle", component.subtitle));
    if (component.ref) {
      var refLine = el("div", "sd-detail-ref");
      var code = el("code", "", component.ref);
      refLine.appendChild(code);
      info.appendChild(refLine);
    }
    header.appendChild(info);

    var expandBtn = el("button", "sd-detail-expand", this.detailState.expanded ? "Shrink" : "Expand");
    expandBtn.type = "button";
    expandBtn.setAttribute("aria-expanded", String(!!this.detailState.expanded));
    expandBtn.addEventListener("click", function () {
      self.detailState.expanded = !self.detailState.expanded;
      detail.classList.toggle("sd-detail--expanded", self.detailState.expanded);
      expandBtn.textContent = self.detailState.expanded ? "Shrink" : "Expand";
      expandBtn.setAttribute("aria-expanded", String(self.detailState.expanded));
      requestAnimationFrame(function () {
        self.repositionDetail(anchorEl);
      });
    });
    header.appendChild(expandBtn);
    detail.appendChild(header);

    var tabs = [];
    var detailsTab = { id: "details", label: "Details", kind: "details" };
    if (component.description || component.meta || component.ref || component.subtitle) {
      tabs.push(detailsTab);
    }
    if (component.tabs) {
      component.tabs.forEach(function (rawTab, index) {
        var src = rawTab && typeof rawTab === "object" ? rawTab : { content: String(rawTab) };
        tabs.push({
          id: src.id || "tab-" + index,
          label: src.label || src.name || src.title || "Tab " + (index + 1),
          kind: "custom",
          data: src
        });
      });
    }
    var linked = this.linksForComponent(component.id);
    if (linked.length) tabs.push({ id: "links", label: "Links", kind: "links" });
    if (!tabs.length) tabs.push(detailsTab);

    var tabIndex = clamp(this.detailState.tabIndex || 0, 0, tabs.length - 1);
    this.detailState.tabIndex = tabIndex;

    var tabBar = el("div", "sd-detail-tabs");
    tabBar.setAttribute("role", "tablist");
    var body = el("div", "sd-detail-body");
    body.setAttribute("role", "tabpanel");

    function selectTab(index, focus) {
      var next = (index + tabs.length) % tabs.length;
      self.detailState.tabIndex = next;
      tabButtons.forEach(function (btn, btnIndex) {
        var active = btnIndex === next;
        btn.setAttribute("aria-selected", String(active));
        btn.tabIndex = active ? 0 : -1;
        btn.classList.toggle("is-active", active);
      });
      body.innerHTML = "";
      renderTabBody(body, tabs[next], component, linked, self.data.componentMap);
      if (focus) tabButtons[next].focus();
    }

    var tabButtons = tabs.map(function (tab, index) {
      var btn = el("button", "sd-detail-tab", tab.label);
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", "false");
      btn.addEventListener("click", function () { selectTab(index, false); });
      btn.addEventListener("keydown", function (event) {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          event.stopPropagation();
          selectTab(index + 1, true);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          event.stopPropagation();
          selectTab(index - 1, true);
        }
      });
      tabBar.appendChild(btn);
      return btn;
    });

    detail.appendChild(tabBar);
    detail.appendChild(body);
    selectTab(tabIndex, false);

    this.repositionDetail(anchorEl);
  };

  function renderTabBody(container, tab, component, linked, componentMap) {
    if (tab.kind === "details") {
      if (component.description) {
        appendTextBlocks(container, component.description);
      } else if (component.subtitle) {
        appendTextBlocks(container, component.subtitle);
      }
      if (component.meta) appendMeta(container, component.meta);
      return;
    }
    if (tab.kind === "links") {
      var list = el("ul", "sd-detail-links");
      linked.forEach(function (link) {
        var otherId = link.from === component.id ? link.to : link.from;
        var other = componentMap ? componentMap[otherId] : null;
        var line = el("li", "sd-detail-link-item");
        var direction = link.from === component.id ? "→ " : "← ";
        line.textContent = direction + (other ? other.name : otherId) +
          (link.label ? " — " + link.label : "");
        list.appendChild(line);
      });
      container.appendChild(list);
      return;
    }

    var data = tab.data;
    if (typeof data.content === "string") appendTextBlocks(container, data.content);
    if (Array.isArray(data.content)) appendList(container, data.content);
    if (data.items !== undefined) appendList(container, Array.isArray(data.items) ? data.items : [data.items]);
    if (data.fields !== undefined) appendMeta(container, data.fields);
    if (typeof data.text === "string") appendTextBlocks(container, data.text);
    if (typeof data.note === "string") appendTextBlocks(container, data.note);
    if (typeof data.content !== "string" && !Array.isArray(data.content) &&
        data.items === undefined && data.fields === undefined && !data.text && !data.note) {
      if (typeof data === "string") appendTextBlocks(container, data);
    }
  }

  function appendTextBlocks(container, text) {
    String(text).split(/\n+/).forEach(function (line) {
      var trimmed = line.trim();
      if (!trimmed) return;
      container.appendChild(el("p", "sd-detail-paragraph", trimmed));
    });
  }

  function appendList(container, items) {
    var list = el("ul", "sd-detail-list");
    items.forEach(function (item) {
      var li = el("li");
      if (item && typeof item === "object") {
        if (item.label || item.name || item.key) {
          li.appendChild(el("strong", "", String(item.label || item.name || item.key) + ": "));
          li.appendChild(document.createTextNode(String(item.value !== undefined ? item.value : "")));
        } else {
          li.textContent = Object.keys(item).map(function (key) {
            return key + ": " + item[key];
          }).join(", ");
        }
      } else {
        li.textContent = String(item);
      }
      list.appendChild(li);
    });
    container.appendChild(list);
  }

  function appendMeta(container, meta) {
    var entries = [];
    if (Array.isArray(meta)) {
      meta.forEach(function (item) {
        if (item && typeof item === "object") {
          entries.push([item.label || item.name || item.key || "", item.value !== undefined ? item.value : ""]);
        } else {
          entries.push(["", String(item)]);
        }
      });
    } else if (meta && typeof meta === "object") {
      Object.keys(meta).forEach(function (key) {
        entries.push([key, meta[key]]);
      });
    } else {
      entries.push(["", String(meta)]);
    }
    var dl = el("dl", "sd-meta");
    entries.forEach(function (entry) {
      dl.appendChild(el("dt", "", entry[0]));
      dl.appendChild(el("dd", "", typeof entry[1] === "object" ? JSON.stringify(entry[1]) : String(entry[1])));
    });
    container.appendChild(dl);
  }

  StageDiagram.prototype.repositionDetail = function (anchorEl) {
    if (!this.detail || this.detail.hidden || !this.app) return;
    var appRect = this.app.getBoundingClientRect();
    var d = this.detail.getBoundingClientRect();
    var targetWidth = Math.min(this.detailState.expanded ? 480 : 320, appRect.width - 16);
    var gap = 14;
    var left;
    var top;
    var pointer = this.detailState.pointer;

    if (pointer) {
      var px = pointer.x - appRect.left;
      var py = pointer.y - appRect.top;
      left = px + gap;
      if (left + targetWidth > appRect.width - 8) left = px - targetWidth - gap;
      left = clamp(left, 8, Math.max(8, appRect.width - targetWidth - 8));
      top = clamp(py - 12, 8, Math.max(8, appRect.height - d.height - 8));
    } else {
      var anchor = anchorEl || this.compEls[this.detailState.componentId];
      if (!anchor) return;
      var a = anchor.getBoundingClientRect();
      left = a.right - appRect.left + gap;
      if (left + targetWidth > appRect.width - 8) {
        left = a.left - appRect.left - targetWidth - gap;
      }
      left = clamp(left, 8, Math.max(8, appRect.width - targetWidth - 8));
      top = clamp(a.top - appRect.top, 8, Math.max(8, appRect.height - d.height - 8));
    }

    this.detail.style.left = left + "px";
    this.detail.style.top = top + "px";
  };

  StageDiagram.prototype.scheduleHideDetail = function () {
    var self = this;
    if (this.hideDetailTimer) clearTimeout(this.hideDetailTimer);
    this.hideDetailTimer = setTimeout(function () {
      self.hideDetailTimer = null;
      if (self.detail && (self.detail.matches(":hover") || self.detail.contains(document.activeElement))) return;
      if (self.grid && self.grid.querySelector(".sd-comp:hover")) return;
      self.hideDetail();
    }, 220);
  };

  StageDiagram.prototype.hideDetail = function () {
    if (this.hideDetailTimer) {
      clearTimeout(this.hideDetailTimer);
      this.hideDetailTimer = null;
    }
    this.hoveredCompId = null;
    this.detailState.componentId = null;
    this.detailState.pointer = null;
    if (this.detail) this.detail.hidden = true;
  };

  StageDiagram.prototype.syncDetailConstraint = function () {
    if (this.detail && this.detailState.componentId) {
      this.repositionDetail();
    }
  };

  StageDiagram.prototype.updateZoomUi = function () {
    if (this.app) this.app.style.setProperty("--sd-zoom", String(this.zoom));
    this.updateZoomLayout();
    if (this.zoomLabel) this.zoomLabel.textContent = Math.round(this.zoom * 100) + "%";
    if (this.zoomOutBtn) this.zoomOutBtn.disabled = this.zoom <= MIN_ZOOM;
    if (this.zoomInBtn) this.zoomInBtn.disabled = this.zoom >= MAX_ZOOM;
    if (this.detailState.componentId) {
      var self = this;
      requestAnimationFrame(function () {
        if (self.detailState.componentId) self.repositionDetail();
      });
    }
  };

  StageDiagram.prototype.setZoom = function (zoom) {
    this.zoom = clamp(Number(zoom) || DEFAULT_ZOOM, MIN_ZOOM, MAX_ZOOM);
    this.updateZoomUi();
  };

  StageDiagram.prototype.zoomIn = function () {
    this.setZoom(Math.round((this.zoom + 0.1) * 100) / 100);
  };

  StageDiagram.prototype.zoomOut = function () {
    this.setZoom(Math.round((this.zoom - 0.1) * 100) / 100);
  };

  StageDiagram.prototype.updateStepUi = function () {
    var steps = this.data.steps;
    var total = steps.length;
    var active = this.activeStep;
    if (this.stepCounter) this.stepCounter.textContent = (active >= 0 ? active + 1 : 0) + " / " + total;
    if (this.prevBtn) this.prevBtn.disabled = !total || active < 0;
    if (this.nextBtn) this.nextBtn.disabled = !total || active >= total - 1;
    if (this.stepLabel) {
      if (!total) this.stepLabel.textContent = "No steps";
      else if (active < 0) this.stepLabel.textContent = "Step through " + total + " step(s)";
      else this.stepLabel.textContent = steps[active].label;
    }
    if (this.status) {
      if (active >= 0 && steps[active]) {
        this.status.textContent = "Step " + (active + 1) + "/" + total + ": " + steps[active].label;
        this.status.classList.add("is-visible");
      } else {
        this.status.textContent = "";
        this.status.classList.remove("is-visible");
      }
    }
  };

  StageDiagram.prototype.setStep = function (index) {
    var total = this.data.steps.length;
    if (!total) {
      this.activeStep = -1;
    } else {
      this.activeStep = clamp(Number(index), -1, total - 1);
    }
    this.updateStepUi();
    this.applyFocus();
  };

  StageDiagram.prototype.nextStep = function () {
    if (!this.data.steps.length) return;
    if (this.activeStep >= this.data.steps.length - 1) return;
    this.setStep(this.activeStep + 1);
  };

  StageDiagram.prototype.prevStep = function () {
    if (!this.data.steps.length) return;
    if (this.activeStep <= -1) return;
    this.setStep(this.activeStep - 1);
  };

  StageDiagram.prototype.handleKeyDown = function (event) {
    if (!this.app || !document.body.contains(this.app)) return;
    var target = event.target;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" || target.isContentEditable) &&
        event.key !== "Escape") return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    var active = document.activeElement;
    var inside = this.app.contains(active);
    var hovered = this.app.matches(":hover");
    if (!inside && !hovered && active && active !== document.body) return;

    var key = event.key;
    if (key === "ArrowRight") {
      event.preventDefault();
      this.nextStep();
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      this.prevStep();
    } else if (key === "+" || key === "=") {
      event.preventDefault();
      this.zoomIn();
    } else if (key === "-" || key === "_") {
      event.preventDefault();
      this.zoomOut();
    } else if (key === "0") {
      event.preventDefault();
      this.setZoom(1);
    } else if (key === "Escape") {
      var openPopover = this.popovers && this.popovers.some(function (popover) {
        return popover.wrap.classList.contains("is-open");
      });
      if (openPopover) {
        this.closePopovers();
        return;
      }
      if (Object.keys(this.selected).length) {
        this.selected = {};
        this.syncSelectionUi();
        this.applyFocus();
      }
      this.hideDetail();
    } else if (key === "c" || key === "C") {
      event.preventDefault();
      this.toggleControls();
    }
  };

  StageDiagram.prototype.destroy = function () {
    if (this.linkRaf) cancelAnimationFrame(this.linkRaf);
    if (this.detailMoveRaf) cancelAnimationFrame(this.detailMoveRaf);
    if (this.peekTimer) clearTimeout(this.peekTimer);
    if (this.hideDetailTimer) clearTimeout(this.hideDetailTimer);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.scheduleLinksBound) window.removeEventListener("resize", this.scheduleLinksBound);
    document.removeEventListener("keydown", this._onKeyDown);
    if (this.root) {
      this.root.innerHTML = "";
      this.root.classList.remove("sd-host");
    }
    this.app = null;
  };

  StageDiagram.normalizeData = normalizeData;

  global.StageDiagram = StageDiagram;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = StageDiagram;
  }
})(typeof window !== "undefined" ? window : this);
