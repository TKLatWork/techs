(function () {
  "use strict";

  const data = window.SPEC_MODULES || { modules: [], relations: [] };
  const modules = data.modules || [];
  const tabs = data.tabs && data.tabs.length ? data.tabs : [
    { id: "overview", name: "Overview", kind: "overview" },
    { id: "map", name: "Modules Map", kind: "map", src: "assets/modules-map/modules-map.html" },
    { id: "module", name: "Spec module", kind: "module" }
  ];

  const tabsNav = document.getElementById("main-tabs");
  const viewsHost = document.getElementById("main-views");
  if (!tabsNav || !viewsHost) return;

  const panels = {};
  const controls = {};
  const ui = {};

  const state = {
    view: tabs[0].id,
    moduleId: modules.length ? modules[0].id : null,
    contractId: modules.length ? modules[0].contracts[0].id : null,
    subViewId: modules.length && modules[0].contracts[0].views && modules[0].contracts[0].views[0]
      ? modules[0].contracts[0].views[0].id
      : null
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function frame(className, id, title) {
    const node = document.createElement("iframe");
    node.className = className;
    node.id = id;
    node.title = title;
    node.loading = "lazy";
    node.referrerPolicy = "no-referrer";
    return node;
  }

  function buildOverview(panel) {
    const reference = data.reference || { label: "Shared rules", text: "SKILL.md", href: "SKILL.md" };
    const ref = el("p", "overview-ref", (reference.label || "Shared rules") + ": ");
    const link = el("a", "", reference.text || reference.href);
    link.href = reference.href;
    link.target = reference.target || "_blank";
    link.rel = "noreferrer";
    ref.appendChild(link);
    panel.appendChild(ref);

    const list = el("div", "module-list");
    list.id = "module-list";
    panel.appendChild(list);
    ui.moduleList = list;
  }

  function buildMap(panel, tab) {
    const mapFrame = frame("module-frame", "map-frame", tab.name || "Modules map");
    mapFrame.src = tab.src || "assets/modules-map/modules-map.html";
    panel.appendChild(mapFrame);
    ui.mapFrame = mapFrame;
  }

  function buildModule(panel) {
    const toolbar = el("div", "toolbar");

    const mapTab = el("button", "subtab", "Map");
    mapTab.type = "button";
    mapTab.id = "module-map-tab";
    ui.moduleMapTab = mapTab;

    const contractLabel = el("label", "", "Contract");
    contractLabel.htmlFor = "contract-select";

    const contractSelect = document.createElement("select");
    contractSelect.id = "contract-select";
    ui.contractSelect = contractSelect;

    const subtabs = el("nav", "subtabs");
    subtabs.id = "module-tabs";
    subtabs.setAttribute("role", "tablist");
    subtabs.setAttribute("aria-label", "Contract views");
    ui.moduleTabs = subtabs;

    toolbar.appendChild(mapTab);
    toolbar.appendChild(contractLabel);
    toolbar.appendChild(contractSelect);
    toolbar.appendChild(subtabs);
    panel.appendChild(toolbar);

    const moduleFrame = frame("module-frame", "module-frame", "Module view");
    const moduleMapFrame = frame("module-frame", "module-map-frame", "Module map");
    moduleMapFrame.hidden = true;

    const empty = el("div", "module-empty", "No views for this contract.");
    empty.id = "module-empty";
    empty.hidden = true;

    panel.appendChild(moduleFrame);
    panel.appendChild(moduleMapFrame);
    panel.appendChild(empty);
    ui.moduleFrame = moduleFrame;
    ui.moduleMapFrame = moduleMapFrame;
    ui.moduleEmpty = empty;
  }

  function buildControl(tab) {
    if (tab.kind === "module") {
      const label = el("label", "tab-select");
      label.id = "tab-" + tab.id;
      label.htmlFor = "module-nav";
      label.appendChild(document.createTextNode(tab.name));

      const select = document.createElement("select");
      select.id = "module-nav";
      select.setAttribute("aria-label", tab.name);
      label.appendChild(select);
      ui.moduleNav = select;
      return label;
    }

    const button = el("button", "tab", tab.name);
    button.type = "button";
    button.id = "tab-" + tab.id;
    return button;
  }

  tabs.forEach(function (tab) {
    const control = buildControl(tab);
    tabsNav.appendChild(control);
    controls[tab.id] = control;

    const panel = el("section", "view");
    panel.id = "panel-" + tab.id;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", "tab-" + tab.id);
    panel.hidden = true;
    viewsHost.appendChild(panel);
    panels[tab.id] = panel;

    if (tab.kind === "overview") buildOverview(panel);
    else if (tab.kind === "map") buildMap(panel, tab);
    else if (tab.kind === "module") buildModule(panel);
  });

  function moduleOf(id) {
    return modules.find(function (mod) { return mod.id === id; }) || modules[0];
  }

  function contractOf(mod, id) {
    return mod.contracts.find(function (contract) { return contract.id === id; }) || mod.contracts[0];
  }

  function moduleMapUrl(mod) {
    return "assets/modules-map/modules-map.html?module=" + encodeURIComponent(mod.id);
  }

  function setView(view) {
    state.view = view;
    tabs.forEach(function (tab) {
      const active = tab.id === view;
      if (panels[tab.id]) panels[tab.id].hidden = !active;
      const control = controls[tab.id];
      if (!control) return;
      control.classList.toggle("is-active", active);
      if (control.tagName === "BUTTON") control.setAttribute("aria-selected", String(active));
    });
  }

  function setModuleMode(mode) {
    if (!ui.moduleTabs) return;
    const map = mode === "map";
    const mod = moduleOf(state.moduleId);
    const contract = contractOf(mod, state.contractId);
    const hasViews = (contract.views || []).length > 0;
    ui.moduleMapTab.classList.toggle("is-active", map);
    ui.moduleMapFrame.hidden = !map;
    ui.moduleFrame.hidden = map || !hasViews;
    ui.moduleEmpty.hidden = map || hasViews;
    if (map) {
      Array.prototype.slice.call(ui.moduleTabs.querySelectorAll(".subtab")).forEach(function (button) {
        button.classList.remove("is-active");
        button.setAttribute("aria-selected", "false");
      });
    }
  }

  function renderContractOptions() {
    const mod = moduleOf(state.moduleId);
    ui.contractSelect.innerHTML = "";
    mod.contracts.forEach(function (contract) {
      const option = document.createElement("option");
      option.value = contract.id;
      option.textContent = contract.name;
      ui.contractSelect.appendChild(option);
    });
    ui.contractSelect.value = state.contractId;
  }

  function renderSubtabs() {
    const mod = moduleOf(state.moduleId);
    const contract = contractOf(mod, state.contractId);
    ui.moduleTabs.innerHTML = "";
    (contract.views || []).forEach(function (view) {
      const active = view.id === state.subViewId;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "subtab";
      button.dataset.view = view.id;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(active));
      button.classList.toggle("is-active", active);
      button.tabIndex = active ? 0 : -1;
      button.textContent = view.name;
      button.addEventListener("click", function () { setSubView(view.id); });
      ui.moduleTabs.appendChild(button);
    });
  }

  function setSubView(id) {
    const mod = moduleOf(state.moduleId);
    const contract = contractOf(mod, state.contractId);
    const views = contract.views || [];
    const view = views.find(function (item) { return item.id === id; }) || views[0];
    setModuleMode("contract");
    if (!view) {
      state.subViewId = null;
      ui.moduleTabs.innerHTML = "";
      return;
    }
    state.subViewId = view.id;
    Array.prototype.slice.call(ui.moduleTabs.querySelectorAll(".subtab")).forEach(function (button) {
      const active = button.dataset.view === view.id;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    ui.moduleFrame.src = view.src;
    ui.moduleFrame.title = mod.name + " - " + contract.name + " module view";
  }

  function openModule(id) {
    const mod = moduleOf(id);
    state.moduleId = mod.id;
    state.contractId = mod.contracts[0].id;
    const firstContract = mod.contracts[0];
    state.subViewId = firstContract.views && firstContract.views[0] ? firstContract.views[0].id : null;
    ui.moduleNav.value = mod.id;
    ui.moduleMapFrame.src = moduleMapUrl(mod);
    setView("module");
    renderContractOptions();
    renderSubtabs();
    setSubView(state.subViewId);
  }

  modules.forEach(function (mod) {
    if (ui.moduleNav) {
      const option = document.createElement("option");
      option.value = mod.id;
      option.textContent = mod.name;
      ui.moduleNav.appendChild(option);
    }

    const card = document.createElement("article");
    card.className = "module-card";
    const title = document.createElement("h3");
    title.textContent = mod.name;
    const summary = document.createElement("p");
    summary.textContent = mod.summary;
    const views = document.createElement("p");
    views.className = "module-meta";
    const viewCount = mod.contracts.reduce(function (sum, contract) {
      return sum + (contract.views || []).length;
    }, 0);
    views.textContent = viewCount + (viewCount === 1 ? " view" : " views");
    const open = document.createElement("button");
    open.type = "button";
    open.className = "mui-btn mui-btn--primary mui-btn--small";
    open.textContent = "Open module";
    open.addEventListener("click", function () { openModule(mod.id); });
    card.appendChild(title);
    card.appendChild(summary);
    card.appendChild(views);
    card.appendChild(open);
    if (ui.moduleList) ui.moduleList.appendChild(card);
  });

  if (!modules.length && ui.moduleList) {
    ui.moduleList.textContent = "No modules registered.";
  }

  tabs.forEach(function (tab) {
    const control = controls[tab.id];
    if (control) control.addEventListener("click", function () { setView(tab.id); });
  });

  if (ui.moduleMapTab) {
    ui.moduleMapTab.addEventListener("click", function () {
      const mod = moduleOf(state.moduleId);
      setView("module");
      setModuleMode("map");
      ui.moduleMapFrame.src = moduleMapUrl(mod);
    });
  }

  if (ui.moduleNav) {
    ui.moduleNav.addEventListener("change", function () {
      openModule(ui.moduleNav.value);
    });
  }

  if (ui.contractSelect) {
    ui.contractSelect.addEventListener("change", function () {
      const mod = moduleOf(state.moduleId);
      state.contractId = ui.contractSelect.value;
      const contract = contractOf(mod, state.contractId);
      state.subViewId = contract.views && contract.views[0] ? contract.views[0].id : null;
      setModuleMode("contract");
      renderSubtabs();
      setSubView(state.subViewId);
    });
  }

  window.addEventListener("message", function (event) {
    if (!event.data || event.data.type !== "spec-view-height") return;
    const height = Number(event.data.height);
    if (!height || height < 200) return;
    const target =
      ui.moduleFrame && event.source === ui.moduleFrame.contentWindow ? ui.moduleFrame :
      ui.moduleMapFrame && event.source === ui.moduleMapFrame.contentWindow ? ui.moduleMapFrame :
      ui.mapFrame && event.source === ui.mapFrame.contentWindow ? ui.mapFrame : null;
    if (!target) return;
    target.style.height = Math.min(Math.max(height, 320), 5000) + "px";
  });

  function wireArrowNav(nav) {
    nav.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const tabList = Array.prototype.slice.call(nav.querySelectorAll('[role="tab"]'));
      const current = tabList.indexOf(document.activeElement);
      if (current === -1) return;
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      const next = (current + step + tabList.length) % tabList.length;
      tabList[next].focus();
      tabList[next].click();
    });
  }

  if (ui.moduleTabs && modules.length) {
    wireArrowNav(ui.moduleTabs);
    ui.moduleNav.value = state.moduleId;
    renderContractOptions();
    renderSubtabs();
    setSubView(state.subViewId);
  }

  setView(tabs[0].id);
})();
