(function () {
  const root = document.getElementById("modules-map-root");
  const data = window.SPEC_MODULES || { modules: [], relations: [] };
  const modules = data.modules || [];
  const relations = data.relations || [];
  const params = new URLSearchParams(window.location.search);
  const moduleId = params.get("module");
  const selectedModule = moduleId
    ? modules.find(function (mod) { return mod.id === moduleId; })
    : null;

  let nodes = [];
  let links = [];
  let note = "";

  if (selectedModule) {
    (selectedModule.contracts || []).forEach(function (contract) {
      const contractNodeId = selectedModule.id + ":" + contract.id;
      const views = contract.views || [];
      nodes.push({
        id: contractNodeId,
        name: contract.name,
        ref: contract.id,
        detail: contract.description || (views.length + (views.length === 1 ? " view" : " views")),
        kind: "Contract",
        explain: contract.description || ("Contract " + contract.name + ".")
      });
      (contract.useCases || []).forEach(function (useCase) {
        const useCaseNodeId = contractNodeId + ":" + useCase.id;
        nodes.push({
          id: useCaseNodeId,
          name: useCase.name,
          ref: useCase.id,
          detail: "Use case",
          kind: "Use case",
          color: "#d97706",
          explain: "Use case " + useCase.name + " of contract " + contract.name + "."
        });
        links.push({ from: contractNodeId, to: useCaseNodeId, label: "has" });
      });
    });

    (selectedModule.contractRelations || []).forEach(function (relation) {
      links.push({
        from: selectedModule.id + ":" + relation.from,
        to: selectedModule.id + ":" + relation.to,
        label: relation.label
      });
    });

    if (!links.length) note = "No contract relations defined yet.";
    const title = document.getElementById("modules-map-title");
    if (title) title.textContent = selectedModule.name + " contracts";
  } else {
    nodes = modules.map(function (mod) {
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
        explain: mod.summary || ("Module " + mod.name + ".")
      };
    });

    links = relations.map(function (relation) {
      return { from: relation.from, to: relation.to, label: relation.label };
    });

    if (!relations.length) note = "No module relations defined yet.";
  }

  if (!nodes.length) {
    root.textContent = selectedModule ? "No contracts registered." : "No modules registered.";
    return;
  }

  FlowMap.graph(root, {
    nodes: nodes,
    links: links,
    columns: 3
  });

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
