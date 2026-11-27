import { createViewer } from "./viewer/viewer.js";
import { connectMenu } from "./viewer/menu.js";

try {
  const viewer = createViewer(document.querySelector("canvas"));
  connectMenu(viewer);
  viewer.start();
  window.__diorama = viewer;
  window.__dioramaReady = true;
  document.querySelector("#loading").hidden = true;
} catch (error) {
  const status = document.querySelector("#loading");
  status.hidden = false;
  status.textContent =
    "The scene could not load. Please use a browser with WebGL 2 enabled.";
  console.error(error);
}
