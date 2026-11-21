# Working on the miniature

[← Back to the project](../README.md)

## Build and preview

Use Node.js 20+ and Python 3. Install the locked dependencies with `npm ci`,
then run `npm run build` and `npm start`. The viewer is served on
`http://127.0.0.1:4180/`. Changes need a rebuild and browser refresh.

The build produces two versions from the same `src/index.html` template:

| Output | Use |
| --- | --- |
| `dist/index.html` + `dist/app.js` | Local preview or static hosting |
| `dist/tec-caal.html` | A self-contained, offline viewer |

Both outputs include the scene, Gentilis sign lettering, and relevant bundled notices.
They are generated files and are excluded from version control.

## Check a change

Install Chromium once, then build and run the browser suite:

```sh
npx playwright-core install chromium
npm run build
npm test
```

On a Linux machine missing browser libraries, use
`npx playwright-core install --with-deps chromium` instead. An existing browser
can be selected with `CHROME_PATH=/absolute/path/to/chrome npm test`.

The suite checks desktop and phone framing, geometry and facade relationships,
door clearance, the balcony, keyboard controls, pause/reset, fullscreen, auto orbit, manual
takeover, reduced motion, deterministic captures, and offline loading. Reports
are written to `qa/report.json`. Screenshot comparisons run in memory; no
screenshot directory is created.

GitHub Actions runs the build and browser suite on pushes to `main` and pull
requests. A successful `main` build publishes `dist/` to GitHub Pages; pull
requests only run checks. The QA report is uploaded as a workflow artifact.

## Scene layout

`createCampus()` in `src/scene/campus.js` authors the scene using shared box,
beam, window, roof, and door helpers. Static meshes are merged by material;
animated fans and geometry landmarks remain available for inspection.

- **+Z** faces the sign and front entrances; **−Z** is the rear.
- **+X** faces the long window elevation; **−X** is the service elevation.
- Front, right, tower, and rear groups have a `+1.7` X offset. Their mesh
  coordinates are local; the service group uses world-aligned coordinates.
- The main roof is one sloped slab. Walls meet its underside, with open eaves
  on the sides and rear.
- The rear block extends to Z `−11.6`. The balcony floor is Y `3.75`, with
  light gray rails and a solid blue door adjoining the side wall.

The scene intentionally omits surrounding trees, roads, the generator, and
neighboring buildings. Reference photographs and annotations were supplied in
the project conversation; the originals are not included in this repository.
All building geometry is authored here, with no downloaded models or textures.

## Camera and motion

Fullscreen hides the footer controls. Exit with Escape or the browser’s native
fullscreen control to restore them.

The opening view fits actual mesh vertices to the viewport. Manual orbit uses
Three.js `OrbitControls`; panning is disabled. Auto orbit is an explicit toggle
with a steady camera speed, approximately one revolution every 100 seconds.
Auto orbit preserves the current camera distance and zoom. It does not
automatically reframe the building; use scroll or pinch to adjust the view.
Dragging, zooming, keyboard navigation, and resetting stop it immediately.
Pause holds both the camera and fans; play resumes the selected motion.

Auto orbit is off on load, including with reduced motion. Reduced motion also
starts the fan animation paused. Camera and fans share the existing render loop;
no animation dependency is needed.

For debugging, `window.__diorama` exposes the scene, camera, controls, landmarks,
`freeze(seconds)`, and `view(position, target)`. These support reproducible QA
captures. `?t=0` freezes the viewer at a specific animation time.

## Static hosting

Run `npm run build`, then publish the contents of `dist/` with their relative
paths intact. GitHub Pages and other static hosts can serve
these files. In this repository, `.github/workflows/pages.yml` builds, tests,
and deploys the site automatically after pushes to `main`. Pages uses GitHub
Actions as its publishing source. The live viewer is
[rgdan.github.io/caal](https://rgdan.github.io/caal/). Alternatively, share
`dist/tec-caal.html` directly.

## Scope of validation

Dimensions and concealed surfaces are estimated, and the TEC lettering is an
approximation. Browser checks use Chromium with software rendering. Physical
phone performance and every possible mesh collision have not been verified.
The project has not selected a license for its original code; third-party
notices remain in the adapted core source files and generated outputs.
