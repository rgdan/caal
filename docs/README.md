# Working on the miniature

[← Back to the project](../README.md)

## Build and preview

Use Node.js 20+. Install the locked dependencies with `npm ci`,
then run `npm run build` and `npm start`. The viewer is served on
`http://127.0.0.1:4180/`. Changes need a rebuild and browser refresh.

The build produces `dist/index.html`, `dist/app.js`, `dist/styles.css`, and the
favicon and sharing image. These generated files are excluded from version control. The HTML includes
the relevant third-party notices.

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

`qa/check.mjs` starts the browser and collects the report; `geometry-checks.js`
and `viewer-checks.js` contain the respective checks.

The suite checks desktop and phone framing, geometry and facade relationships,
door clearance, the balcony, keyboard-accessible menu controls, pause/reset, fullscreen, auto orbit, manual
takeover, reduced motion, deterministic captures, and local-only loading. Reports
are written to `qa/report.json`. Screenshot comparisons run in memory; no
screenshot directory is created.

GitHub Actions runs the build and browser suite on pushes to `main` and pull
requests. A successful `main` build publishes `dist/` to GitHub Pages; pull
requests only run checks. The QA report is uploaded as a workflow artifact.

## Scene layout

`createCampus()` in `src/scene/campus.js` assembles the building. The front,
right, service, and rear modules hold their respective geometry;
`components.js` supplies shared windows, doors, AC units, and geometry helpers.
They share a plain context containing the materials, groups, fixtures, glazing,
animated fans, fixed-size objects, and geometry landmarks.

After the building sections are created, `layout.js` applies the building-wide
transforms, aligns the office windows, and merges static meshes by material.
The coordinates in the building modules are the original coordinates before
these transforms. `night.js` then creates the lights and glow effects.

- **+Z** faces the sign and front entrances; **−Z** is the rear.
- **+X** faces the long window elevation; **−X** is the service elevation.
- Front, right, tower, and rear groups have a `+1.7` X offset. Their mesh
  coordinates are local; the service group uses world-aligned coordinates.
- Before batching, a 0.5-unit width insertion through authored X `0.1` to
  `1.95` widens the chimney and rear offices toward **−X**, rightward in the
  rear view. Adjoining walls and roof extend with them; doors, windows and
  fittings retain their dimensions. The building also extends 20% along **−Z**
  from the front, with doors, windows, fixtures and AC units kept at their
  original sizes and spaced along the longer walls.
- Seven AC units sit across the rear roofs: three on the office roof and four
  on the taller block. Units 1–5 face **−Z**; units 6–7 face **+X**, leftward
  in the rear view.
- The main roof is one sloped slab with shortened rear eaves. It meets the tower
  without a gap.
- The service elevation has a wider rear projection and two deeper, wider lower
  piers. The upper windows share a lowered sill line; a wide window and light sit
  between the piers, and the glazed door sits near the front corner. Four
  extended sunshade panels form one run, with the front panel separate. Three
  AC units are centered on the front pier. The paired drainpipes wrap onto the
  front face near the corner.
- Six downward-angled wall lights follow the annotated window elevation: one on the
  stairwell return, three along the lower windows, one at the rear corner,
  and one on the short return wall beside the rear door.
- Before the length extension, the rear block extends to Z `−12.5` and reaches Y `7.655`; its adjoining
  upper and lower volumes also project outward. The balcony floor is Y `3.75`,
  with light gray rails on a landing. Paired white louvers face the landing and ground level;
  single blue doors sit flush against the block’s side. Narrow two-pane windows
  with layered metal frames sit close together near the pipe
  corner; the rear face is blank.
  The office windows share the same frame and panes; the upper pair is spaced
  symmetrically and the lower window is centered in its wall. A 2.4-metre open grated platform with blue-gray
  rails sits level with the block’s coping, beneath the main roof overhang.
  The concrete overhang follows the balcony’s two exposed edges as an open
  L-shaped rim just below the grated platform.

The scene intentionally omits surrounding trees, roads, the generator, and
neighboring buildings. Reference photographs and annotations were supplied in
the project conversation; the originals are not included in this repository.
All building geometry is authored here, with no downloaded models or textures.

## Camera and motion

`src/main.js` starts the viewer. `src/viewer/viewer.js` owns rendering and
animation state, `camera.js` frames the model, and `menu.js` connects the
controls. `src/core/orbit.js` handles camera movement; `src/core/stroked-toon.js`
creates the rendering materials and outlines. The markup and styles are in
`src/index.html` and `src/styles.css`.

The scene shows a single menu button. Its native dialog slides in from the left
and contains the orbit, motion, night, background, reset and fullscreen controls.
Escape or a click outside closes it and returns focus to the menu button.
Keyboard and reduced-motion preferences avoid the sliding transition.
Fullscreen closes the drawer and hides the menu button. Exit with Escape or the
browser’s native fullscreen control to restore it.

Night mode dims the daylight, turns on warm spotlights at each wall fixture,
and adds translucent beams from the fixtures and a restrained emissive glow to
windows and glazed doors. The TEC lettering
has a soft white backlight shaped around the letters. Fixture lights use a shared
procedural glow texture and do not allocate shadow maps.
`src/scene/night.js` builds these effects after the final geometry transforms.
The background color picker updates the whole canvas surround, including
fullscreen. Day and night retain separate color choices for the current session.

The opening view fits actual mesh vertices to the viewport. Manual orbit uses
Three.js `OrbitControls`; panning is disabled. Auto orbit is an explicit toggle
with a steady camera speed, approximately one revolution every 100 seconds.
Auto orbit preserves the current camera distance and zoom. It does not
automatically reframe the building; use scroll or pinch to adjust the view.
Dragging, zooming, and resetting stop it immediately.
Pause holds both the camera and fans; play resumes the selected motion.

Auto orbit is off on load, including with reduced motion. Reduced motion also
starts the fan animation paused. Camera and fans share the existing render loop;
no animation dependency is needed.

For debugging, `window.__diorama` exposes the scene, camera, controls, landmarks,
`freeze(seconds)`, and `view(position, target)`. These support reproducible QA
captures. `?t=0` freezes the viewer at a specific animation time.
`?view=rear-service` opens the corrected maintenance corner from a low angle.

## Static hosting

Run `npm run build`, then publish the contents of `dist/` with their relative
paths intact. GitHub Pages and other static hosts can serve
these files. In this repository, `.github/workflows/pages.yml` builds, tests,
and deploys the site automatically after pushes to `main`. Pages uses GitHub
Actions as its publishing source. The live viewer is
[rgdan.github.io/caal](https://rgdan.github.io/caal/).

## Scope of validation

Dimensions and concealed surfaces are estimated, and the TEC lettering is an
approximation. Browser checks use Chromium with software rendering. Physical
phone performance and every possible mesh collision have not been verified.
The project has not selected a license for its original code; third-party
notices remain in the adapted core source files and generated outputs.
