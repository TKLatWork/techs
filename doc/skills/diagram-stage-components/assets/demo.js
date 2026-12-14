(function () {
  "use strict";

  var root = document.getElementById("stage-diagram-demo");
  if (!root || !window.StageDiagram) return;

  var diagram = new window.StageDiagram(root, window.DEMO_STAGE_DIAGRAM);
  window.demoDiagram = diagram;
})();
