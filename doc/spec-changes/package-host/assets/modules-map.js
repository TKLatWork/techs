(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var root = document.getElementById("package-host-map");
    if (!root || !window.StageDiagram || !window.PACKAGE_HOST_MODULE_MAP) return;

    var diagram = new window.StageDiagram(root, window.PACKAGE_HOST_MODULE_MAP);
    window.packageHostModuleMap = diagram;

    var mapTab = document.getElementById("tab-map-btn");
    if (mapTab) {
      mapTab.addEventListener("shown.bs.tab", function () {
        diagram.updateZoomLayout();
        diagram.scheduleLinks();
      });
    }
  });
})();
