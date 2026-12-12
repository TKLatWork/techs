(function () {
  const data = window.SPEC_MODULES || { modules: [], relations: [] };
  const modules = data.modules;

  const state = {
    view: "overview",
    moduleId: modules[0].id,
    contractId: modules[0].contracts[0].id,
    subViewId: modules[0].contracts[0].views[0].id
  };

  const overviewTab = document.getElementById("tab-overview");
  const mapTab = document.getElementById("tab-map");
  const moduleTab = document.querySelector(".tab-select");
  const moduleNav = document.getElementById("module-nav");
  const overviewPanel = document.getElementById("panel-overview");
  const mapPanel = document.getElementById("panel-map");
  const modulePanel = document.getElementById("panel-module");
  const moduleList = document.getElementById("module-list");
  const moduleTabs = document.getElementById("module-tabs");
  const moduleFrame = document.getElementById("module-frame");
  const moduleMapTab = document.getElementById("module-map-tab");
  const moduleMapFrame = document.getElementById("module-map-frame");
  const moduleEmpty = document.getElementById("module-empty");
  const mapFrame = document.getElementById("map-frame");
  const contractSelect = document.getElementById("contract-select");

  function moduleOf(id) {
    return modules.find(function (mod) { return mod.id === id; }) || modules[0];
  }

  function contractOf(mod, id) {
    return mod.contracts.find(function (contract) { return contract.id === id; }) || mod.contracts[0];
  }

  function moduleMapUrl(mod) {
    return "assets/modules-map/modules-map.html?module=" + encodeURIComponent(mod.id);
  }

  function setModuleMode(mode) {
    const map = mode === "map";
    const mod = moduleOf(state.moduleId);
    const contract = contractOf(mod, state.contractId);
    const hasViews = (contract.views || []).length > 0;
    moduleMapTab.classList.toggle("is-active", map);
    moduleMapFrame.hidden = !map;
    moduleFrame.hidden = map || !hasViews;
    moduleEmpty.hidden = map || hasViews;
    if (map) {
      Array.prototype.slice.call(moduleTabs.querySelectorAll(".subtab")).forEach(function (button) {
        button.classList.remove("is-active");
        button.setAttribute("aria-selected", "false");
      });
    }
  }

  function setView(view) {
    state.view = view;
    const overview = view === "overview";
    const map = view === "map";
    overviewTab.classList.toggle("is-active", overview);
    mapTab.classList.toggle("is-active", map);
    moduleTab.classList.toggle("is-active", view === "module");
    overviewPanel.hidden = !overview;
    mapPanel.hidden = !map;
    modulePanel.hidden = view !== "module";
  }

  function renderContractOptions() {
    const mod = moduleOf(state.moduleId);
    contractSelect.innerHTML = "";
    mod.contracts.forEach(function (contract) {
      const option = document.createElement("option");
      option.value = contract.id;
      option.textContent = contract.name;
      contractSelect.appendChild(option);
    });
    contractSelect.value = state.contractId;
  }

  function renderSubtabs() {
    const mod = moduleOf(state.moduleId);
    const contract = contractOf(mod, state.contractId);
    moduleTabs.innerHTML = "";
    contract.views.forEach(function (view) {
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
      moduleTabs.appendChild(button);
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
      moduleTabs.innerHTML = "";
      return;
    }
    state.subViewId = view.id;
    Array.prototype.slice.call(moduleTabs.querySelectorAll(".subtab")).forEach(function (button) {
      const active = button.dataset.view === view.id;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    moduleFrame.src = view.src;
    moduleFrame.title = mod.name + " - " + contract.name + " module view";
  }

  function openModule(id) {
    const mod = moduleOf(id);
    state.moduleId = mod.id;
    state.contractId = mod.contracts[0].id;
    const firstContract = mod.contracts[0];
    state.subViewId = firstContract.views && firstContract.views[0] ? firstContract.views[0].id : null;
    moduleNav.value = mod.id;
    moduleMapFrame.src = moduleMapUrl(mod);
    setView("module");
    renderContractOptions();
    renderSubtabs();
    setSubView(state.subViewId);
  }

  modules.forEach(function (mod) {
    const option = document.createElement("option");
    option.value = mod.id;
    option.textContent = mod.name;
    moduleNav.appendChild(option);

    const card = document.createElement("article");
    card.className = "module-card";
    const title = document.createElement("h3");
    title.textContent = mod.name;
    const summary = document.createElement("p");
    summary.textContent = mod.summary;
    const views = document.createElement("p");
    views.className = "module-meta";
    const viewCount = mod.contracts.reduce(function (sum, contract) {
      return sum + contract.views.length;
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
    moduleList.appendChild(card);
  });

  overviewTab.addEventListener("click", function () { setView("overview"); });

  mapTab.addEventListener("click", function () { setView("map"); });

  moduleMapTab.addEventListener("click", function () {
    const mod = moduleOf(state.moduleId);
    setView("module");
    setModuleMode("map");
    moduleMapFrame.src = moduleMapUrl(mod);
  });

  moduleTab.addEventListener("click", function () { setView("module"); });

  moduleNav.addEventListener("change", function () {
    openModule(moduleNav.value);
  });

  contractSelect.addEventListener("change", function () {
    const mod = moduleOf(state.moduleId);
    state.contractId = contractSelect.value;
    const contract = contractOf(mod, state.contractId);
    state.subViewId = contract.views && contract.views[0] ? contract.views[0].id : null;
    setModuleMode("contract");
    renderSubtabs();
    setSubView(state.subViewId);
  });

  window.addEventListener("message", function (event) {
    if (!event.data || event.data.type !== "spec-view-height") return;
    const height = Number(event.data.height);
    if (!height || height < 200) return;
    const target = event.source === moduleFrame.contentWindow ? moduleFrame :
      event.source === moduleMapFrame.contentWindow ? moduleMapFrame :
      event.source === mapFrame.contentWindow ? mapFrame : null;
    if (!target) return;
    target.style.height = Math.min(Math.max(height, 320), 5000) + "px";
  });

  function wireArrowNav(nav) {
    nav.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const tabs = Array.prototype.slice.call(nav.querySelectorAll('[role="tab"]'));
      const current = tabs.indexOf(document.activeElement);
      if (current === -1) return;
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      const next = (current + step + tabs.length) % tabs.length;
      tabs[next].focus();
      tabs[next].click();
    });
  }

  wireArrowNav(moduleTabs);

  moduleNav.value = state.moduleId;
  renderContractOptions();
  renderSubtabs();
  setSubView(state.subViewId);
  setView("overview");
})();
