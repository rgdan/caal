<div align="center">

# TEC CAAL

Interactive 3D model of the TEC CAAL building.

[View live](https://rgdan.github.io/caal/) · [Run locally](#run-locally) · [Controls](#controls) · [Development](docs/README.md)

![A full orbit around the TEC CAAL model](docs/images/orbit.gif)

[View a still image](docs/images/overview.png)

</div>

## Controls

| Control | Action |
| :--- | :--- |
| Drag | Orbit the building |
| Scroll / pinch | Zoom |
| **Menu** | Open the compact scene controls |
| **Auto orbit** | Start a slow orbit; select **Stop orbit** to stop |
| **Pause motion** | Pause both the camera tour and fan animation |
| **Night** | Light the wall fixtures and softly illuminate windows and glass doors |
| **Background** | Choose a scene color; day and night keep separate choices |
| **Fullscreen** | Hide controls and expand the viewer; press **Esc** or use the browser’s fullscreen control to leave |
| **Reset view** | Stop the tour and return to the opening view |

Auto orbit starts off.
Reduced-motion preferences also pause the fans on load.

## Run locally

Requires **Node.js 20+**.

```sh
npm ci
npm run build
npm start
```

Open **[localhost:4180](http://127.0.0.1:4180/)** in a browser with WebGL 2 support.
Rebuild and refresh after editing the source. All generated files live in `dist/`;
`src/index.html` is the only HTML source template.

## Inside the repository

| Path | Purpose |
| :--- | :--- |
| [`src/scene/`](src/scene/) | Building sections, shared components, and night lighting |
| [`src/main.js`](src/main.js) | Viewer startup |
| [`src/viewer/`](src/viewer/) | Scene rendering, camera framing, and menu controls |
| [`src/core/`](src/core/) | Rendering and orbit helpers |
| [`src/index.html`](src/index.html) and [`src/styles.css`](src/styles.css) | Viewer markup and styles |
| [`docs/`](docs/README.md) | Building, testing, architecture, and static hosting |
| [`qa/`](qa/) | Browser, geometry, and viewer checks |

Generated HTML, bundles, and test reports stay out of Git. The README gallery is kept separately in `docs/images/`.

---

Built with **Three.js**, **esbuild**, and adapted **Diorama** helpers.
Sign lettering uses Gentilis; its notice is included in generated HTML.
Dimensions are estimated from references;
this is an illustrative model rather than a measured architectural drawing.
