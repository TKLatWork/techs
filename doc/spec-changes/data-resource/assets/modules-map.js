(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("module-map");
    if (!root || !window.StageDiagram || !window.MODULE_MAP) return;

    var diagram = new window.StageDiagram(root, window.MODULE_MAP);
    window.moduleMap = diagram;

    var mapTab = document.getElementById("tab-map-btn");
    if (mapTab) {
      mapTab.addEventListener("shown.bs.tab", function () {
        diagram.updateZoomLayout();
        diagram.scheduleLinks();
      });
    }
  });
})();
