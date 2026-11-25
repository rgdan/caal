<div align="center">

# TEC CAAL

**A small building. Every side worth exploring.**

An interactive architectural miniature with soft toon shading, crisp outlines,
and geometry authored by hand in Three.js.

[View live](https://rgdan.github.io/caal/) · [Run locally](#run-locally) · [Controls](#take-a-look-around) · [Development](docs/README.md)

![The TEC CAAL, seen from the front and service side](docs/images/overview.png)

</div>

## Take a look around

Orbit the building, inspect the lattice sunshades and service equipment, or step
around to the rear balcony. **Auto orbit** gives you a slow, continuous tour;
interacting with the scene puts you back in control.

| Control | Action |
| :--- | :--- |
| Drag / arrow keys | Orbit the building |
| Scroll / pinch | Zoom |
| **Menu** | Open the compact scene controls |
| **Auto orbit** | Start a slow orbit; select **Stop orbit** to stop |
| **Pause motion** | Pause both the camera tour and fan animation |
| **Night** | Light the wall fixtures and softly illuminate windows and glass doors |
| **Background** | Choose a scene color; day and night keep separate choices |
| **Fullscreen** | Hide controls and expand the viewer; press **Esc** or use the browser’s fullscreen control to leave |
| **Reset view** / **R** | Stop the tour and return to the opening view |

Arrow keys and **R** work while the canvas is focused. Auto orbit starts off.
Reduced-motion preferences also pause the fans on load.

## Run locally

Requires **Node.js 20+** and **Python 3** for the local server.

```sh
npm ci
npm run build
npm start
```

Open **[localhost:4180](http://127.0.0.1:4180/)** in a browser with WebGL 2 support.
Rebuild and refresh after editing the source. All generated files live in `dist/`;
`src/index.html` is the only HTML source template.

### Take it offline

The build also creates **`dist/tec-caal.html`**: a single, self-contained file
that you can open directly or share. No server, external models, textures, or
network requests are needed to view it.

## Inside the repository

| Path | Purpose |
| :--- | :--- |
| [`src/scene/campus.js`](src/scene/campus.js) | Building geometry, materials, and fan animation |
| [`src/main.js`](src/main.js) | Lighting, camera, auto orbit, and scene controls |
| [`src/core/`](src/core/) | Toon rendering and orbit helpers |
| [`src/index.html`](src/index.html) | Viewer layout and accessible controls |
| [`docs/`](docs/README.md) | Building, testing, architecture, and static hosting |
| [`qa/check.mjs`](qa/check.mjs) | Browser and geometry checks |

Generated HTML, bundles, and test reports stay out of Git. The README gallery is kept separately in `docs/images/`.

---

Built with **Three.js**, **esbuild**, and adapted **Diorama** helpers.
Sign lettering uses Gentilis; its notice is included in generated HTML.
Dimensions are estimated from references;
this is an illustrative model rather than a measured architectural drawing.
