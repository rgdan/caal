<div align="center">

# TEC CAAL

An interactive 3D model of the TEC CAAL building.

[View live](https://rgdan.github.io/caal/) · [Development guide](docs/README.md)

![Orbit around the TEC CAAL model](docs/images/orbit.gif)

[View a still image](docs/images/overview.png)

</div>

## Features

- Rotate, pan, and zoom around the building.
- Start an automatic orbit.
- Switch between day and night.
- Change the background color.
- Download a PNG with a colored or transparent background.
- Pause motion, reset the view, or use fullscreen.

Drag to rotate, hold Shift and drag to pan, and scroll or pinch to zoom. The menu contains the other options.

## Run locally

Requires Node.js 20 or newer.

```sh
npm ci
npm run build
npm start
```

Open [localhost:4180](http://127.0.0.1:4180/). Rebuild and refresh after changing the source.

For code structure, tests, and deployment, see the [development guide](docs/README.md).
