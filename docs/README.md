# Development guide

[Back to the project](../README.md)

## Setup

Install Node.js 20 or newer, then run:

```sh
npm ci
npm run build
npm start
```

Open [localhost:4180](http://127.0.0.1:4180/) in a browser with WebGL 2 support.
Rebuild and refresh after changing the source.

## Project structure

```text
src/
  index.html, styles.css   Page markup and styles
  main.js                  Viewer startup
  viewer/                  Rendering, camera, and menu controls
  scene/                   Building sections, components, layout, and night lighting
  core/                    Camera movement and rendering helpers
qa/                        Browser, geometry, and viewer checks
build.mjs                  Build script
```

## How the scene works

`src/scene/campus.js` assembles the building sections and shared components.
The front, right, service, and rear modules contain their respective geometry;
`components.js` provides common parts such as windows, doors, and AC units.
`night.js` creates the lights and glow effects.

The entrance faces +Z, the rear faces -Z, the window elevation faces +X, and
the service side faces -X. The front, right, tower, and rear groups use a +1.7
X offset; the service group uses world-aligned coordinates.

`layout.js` applies building-wide transforms after the sections are created.
It widens the front through X 0.1 to 1.95 and extends the building 20% along
-Z from Z 4. Openings and fittings keep their size. The layout step then aligns
the office windows and merges static meshes by material. Coordinates in the
building modules are the values before these transforms.

## Testing

Install Chromium, then build and run the browser checks:

```sh
npx playwright-core install chromium
npm run build
npm test
```

On Linux, `npx playwright-core install --with-deps chromium` also installs
required browser libraries. To use an existing browser, set
`CHROME_PATH=/absolute/path/to/chrome` when running `npm test`.

The checks cover the building geometry, viewer controls, desktop and phone
layouts, reduced motion, and local asset loading. Results are written to
`qa/report.json`.

## Deployment

`npm run build` creates `dist/index.html`, `dist/app.js`, `dist/styles.css`,
the favicon, and the social sharing image. The generated files are not committed.

GitHub Actions builds and tests pushes and pull requests. A successful build on
`main` publishes `dist/` to [GitHub Pages](https://rgdan.github.io/caal/).

## Notes and credits

Dimensions and concealed surfaces are estimated from reference photographs; the
model is not a measured architectural drawing.

The project uses Three.js, esbuild, and adapted Diorama helpers. The sign uses
the Gentilis typeface. Third-party notices are included in the generated HTML
and in the adapted core source files. The project has not selected a license for
its original code.
