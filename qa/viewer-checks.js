import assert from "node:assert/strict";
import { checkScreenshotDownloads } from "./screenshot-checks.js";

export async function checkViewer(page, metrics) {
  const first = await page.screenshot();
  await page.evaluate(() => window.__diorama.freeze(4));
  await page.evaluate(() => window.__diorama.freeze(0));
  assert(
    first.equals(await page.screenshot()),
    "Freeze reproduces exact frame",
  );
  await page.evaluate(() => {
    const d = window.__diorama,
      offset = d.camera.position.clone().sub(d.orbit.heroTarget);
    offset.x = -Math.abs(offset.x);
    d.view(
      offset.add(d.orbit.heroTarget).toArray(),
      d.orbit.heroTarget.toArray(),
    );
  });
  const motionStart = await page.screenshot();
  await page.evaluate(() => window.__diorama.freeze(4));
  const motion = await page.screenshot();
  assert(
    !motionStart.equals(motion),
    "Visible service-side fan motion changes frame",
  );
  await page.evaluate(() => {
    window.__diorama.freeze(0);
    window.__diorama.orbit.reset();
  });
  await page.evaluate(() => {
    const d = window.__diorama,
      p = d.camera.position.clone().sub(d.orbit.controls.target);
    p.applyAxisAngle(new d.THREE.Vector3(0, 1, 0), 0.2);
    d.view(
      p.add(d.orbit.controls.target).toArray(),
      d.orbit.controls.target.toArray(),
    );
  });
  assert.equal(
    await page.locator("header,footer").count(),
    0,
    "Scene has no title or instruction text",
  );
  assert.equal(
    await page.locator("#settings").isVisible(),
    false,
    "Settings start closed",
  );
  await page.getByRole("button", { name: "Open settings" }).focus();
  await page.keyboard.press("Enter");
  assert.equal(
    await page.locator("#settings").isVisible(),
    true,
    "Keyboard opens settings",
  );
  await page.keyboard.press("Escape");
  await page.waitForFunction(
    () =>
      document.querySelector("#menu-toggle").getAttribute("aria-expanded") ===
      "false",
  );
  assert.equal(
    await page.locator("#menu-toggle").getAttribute("aria-expanded"),
    "false",
    "Escape closes settings",
  );
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "menu-toggle",
    "Closing settings restores focus",
  );
  await page.getByRole("button", { name: "Open settings" }).click();
  await page.getByRole("button", { name: "About orbit" }).click();
  assert.equal(
    await page.locator("#tip-orbit").isVisible(),
    true,
    "Help opens on click",
  );
  await page.getByRole("button", { name: "About night mode" }).click();
  assert.equal(
    await page.locator("#tip-night").isVisible(),
    true,
    "Another help message opens",
  );
  assert.equal(
    await page.locator("#tip-orbit").isVisible(),
    false,
    "Opening another help message closes the previous one",
  );
  await page.getByRole("button", { name: "Reset view" }).click();
  assert.deepEqual(
    await page.evaluate(() => window.__diorama.camera.position.toArray()),
    metrics.camera,
    "Reset restores hero",
  );
  await page.getByRole("button", { name: "Pause motion" }).click();
  assert.equal(await page.evaluate(() => window.__diorama.playing), false);
  await page.getByRole("button", { name: "Play motion" }).click();
  assert.equal(await page.evaluate(() => window.__diorama.playing), true);
  await page.evaluate(() => window.__diorama.freeze(0));
  const background = page.locator("#background-color");
  await background.evaluate((input) => {
    input.value = "#dce6e4";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  assert.equal(
    await page
      .locator("main")
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(220, 230, 228)",
    "Color picker changes the whole scene background",
  );
  await checkScreenshotDownloads(page);
  await page.getByRole("button", { name: "Night mode", exact: true }).click();
  assert(
    await page.evaluate(() => {
      const d = window.__diorama;
      return (
        d.night &&
        d.nightLighting.effects.visible &&
        d.nightLighting.lights.length === 17 &&
        d.nightLighting.lights.every((l) => l.intensity > 0 && !l.castShadow) &&
        d.nightLighting.beams.length === 17 &&
        d.nightLighting.beams.every(
          (b, i) =>
            b.position
              .clone()
              .add(new d.THREE.Vector3(0, 0.775, 0))
              .distanceTo(d.nightLighting.lights[i].position) < 0.12,
        ) &&
        d.nightLighting.glows
          .slice(-16)
          .every(
            (g) =>
              new d.THREE.Vector3(0, 0, 1).transformDirection(g.matrixWorld).y <
              -0.2,
          ) &&
        d.nightLighting.signLight.color.getHex() === 0xffffff &&
        d.nightLighting.signGlow.material.map.isCanvasTexture &&
        d.landmarks.frontDoorGlass.every(
          (g) => g.material.emissiveIntensity > 0,
        ) &&
        d.landmarks.leftDoorGlass.material.emissiveIntensity > 0
      );
    }),
    "Night lights illuminate walls and glass doors emit interior light",
  );
  assert.equal(
    await background.inputValue(),
    "#111c2a",
    "Night uses its own background color",
  );
  await background.evaluate((input) => {
    input.value = "#1b2133";
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.getByRole("button", { name: "Night mode", exact: true }).click();
  assert.equal(
    await background.inputValue(),
    "#dce6e4",
    "Returning to day restores the chosen color",
  );
  assert(
    await page.evaluate(
      () =>
        !window.__diorama.nightLighting.effects.visible &&
        window.__diorama.landmarks.frontDoorGlass.every(
          (g) => g.material.emissiveIntensity === 0,
        ),
    ),
    "Day mode switches off glow and fixture lights",
  );
  await page.getByRole("button", { name: "Night mode", exact: true }).click();
  assert.equal(
    await background.inputValue(),
    "#1b2133",
    "Custom night color survives mode switches",
  );
  await page.getByRole("button", { name: "Night mode", exact: true }).click();
  if (await page.evaluate(() => document.fullscreenEnabled)) {
    await page.getByRole("button", { name: "Fullscreen", exact: true }).click();
    await page.waitForFunction(() => document.fullscreenElement !== null);
    await page.waitForFunction(
      () =>
        document.querySelector("#fullscreen").getAttribute("aria-pressed") ===
        "true",
    );
    assert.equal(
      await page.locator("#menu-toggle").isVisible(),
      false,
      "Fullscreen hides controls",
    );
    assert.equal(
      await page.locator("#settings").isVisible(),
      false,
      "Fullscreen closes the drawer",
    );
    assert.equal(
      await page.locator("canvas").evaluate((el) => getComputedStyle(el).cursor),
      "none",
      "Fullscreen hides the pointer over the scene",
    );
    await page.evaluate(() => document.exitFullscreen());
    await page.waitForFunction(() => document.fullscreenElement === null);
    assert.equal(
      await page.locator("#menu-toggle").isVisible(),
      true,
      "Exiting fullscreen restores the menu button",
    );
    assert.notEqual(
      await page.locator("canvas").evaluate((el) => getComputedStyle(el).cursor),
      "none",
      "Exiting fullscreen restores the pointer",
    );
    await page.waitForFunction(
      () => window.__diorama.camera.aspect === innerWidth / innerHeight,
    );
  }
  if (!(await page.locator("#settings").isVisible()))
    await page.getByRole("button", { name: "Open settings" }).click();
  const autoButton = page.locator("#auto-orbit");
  const beforeOrbit = await page.evaluate(() => ({
    distance: window.__diorama.camera.position.distanceTo(
      window.__diorama.orbit.controls.target,
    ),
    zoom: window.__diorama.camera.zoom,
  }));
  await autoButton.click();
  assert.equal(await autoButton.getAttribute("aria-pressed"), "true");
  const afterOrbit = await page.evaluate(() => ({
    distance: window.__diorama.camera.position.distanceTo(
      window.__diorama.orbit.controls.target,
    ),
    zoom: window.__diorama.camera.zoom,
  }));
  assert(
    Math.abs(beforeOrbit.distance - afterOrbit.distance) < 1e-7 &&
      beforeOrbit.zoom === afterOrbit.zoom,
    "Starting auto orbit preserves current zoom",
  );
  await page.evaluate(() => {
    const d = window.__diorama,
      distance = d.camera.position.distanceTo(d.orbit.controls.target),
      zoom = d.camera.zoom;
    for (let i = 0; i < 16; i++) {
      d.orbit.controls.autoRotate = true;
      d.orbit.controls.update(6.25);
      d.orbit.controls.autoRotate = false;
      if (
        Math.abs(
          d.camera.position.distanceTo(d.orbit.controls.target) - distance,
        ) > 1e-7 ||
        d.camera.zoom !== zoom
      )
        throw new Error("Auto orbit must preserve camera distance and zoom");
    }
  });
  const autoStart = await page.evaluate(() =>
    window.__diorama.camera.position.toArray(),
  );
  await page.waitForFunction(
    (start) =>
      window.__diorama.camera.position.distanceTo(
        new window.__diorama.THREE.Vector3(...start),
      ) > 0.15,
    autoStart,
  );
  await page.getByRole("button", { name: "Pause motion" }).click();
  const pausedCamera = await page.evaluate(() =>
    window.__diorama.camera.position.toArray(),
  );
  await page.waitForTimeout(150);
  assert.deepEqual(
    await page.evaluate(() => window.__diorama.camera.position.toArray()),
    pausedCamera,
    "Pause stops camera orbit",
  );
  await page.getByRole("button", { name: "Play motion" }).click();
  await page.getByRole("button", { name: "Reset view" }).click();
  assert.equal(
    await autoButton.getAttribute("aria-pressed"),
    "false",
    "Reset stops auto orbit",
  );
  assert.deepEqual(
    await page.evaluate(() => window.__diorama.camera.position.toArray()),
    metrics.camera,
    "Reset restores hero after orbit",
  );
  await autoButton.click();
  await page.getByRole("button", { name: "Close settings" }).click();
  await page
    .locator("canvas")
    .dispatchEvent("pointerdown", {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: 150,
      clientY: 200,
    });
  assert.equal(
    await autoButton.getAttribute("aria-pressed"),
    "false",
    "Pointer takes over auto orbit",
  );
  await page
    .locator("canvas")
    .dispatchEvent("pointerup", {
      pointerId: 1,
      pointerType: "mouse",
      button: 0,
      clientX: 150,
      clientY: 200,
    });
  await page.evaluate(() => window.__diorama.orbit.reset());
  const cameraState = () => {
    const d = window.__diorama;
    return {
      position: d.camera.position.toArray(),
      target: d.orbit.controls.target.toArray(),
      offset: d.camera.position.clone().sub(d.orbit.controls.target).toArray(),
      zoom: d.camera.zoom,
    };
  };
  const beforePan = await page.evaluate(cameraState),
    canvasBounds = await page.locator("canvas").boundingBox(),
    dragX = canvasBounds.x + canvasBounds.width * 0.6,
    dragY = canvasBounds.y + canvasBounds.height * 0.55;
  await page.keyboard.down("Shift");
  try {
    await page.mouse.move(dragX, dragY);
    await page.mouse.down();
    await page.mouse.move(dragX + 40, dragY + 30, { steps: 3 });
    await page.mouse.up();
  } finally {
    await page.keyboard.up("Shift");
  }
  const afterPan = await page.evaluate(cameraState);
  assert(
    afterPan.target.some((value, i) => Math.abs(value - beforePan.target[i]) > 0.1) &&
      afterPan.offset.every((value, i) => Math.abs(value - beforePan.offset[i]) < 1e-7) &&
      afterPan.zoom === beforePan.zoom,
    "Shift-drag translates the camera and target together without rotating or zooming",
  );
  await page.mouse.move(dragX, dragY);
  await page.mouse.down();
  await page.mouse.move(dragX + 30, dragY - 20, { steps: 3 });
  await page.mouse.up();
  const afterRotate = await page.evaluate(cameraState);
  assert(
    afterRotate.target.every((value, i) => Math.abs(value - afterPan.target[i]) < 1e-7),
    "Regular drag preserves the panned target",
  );
  assert(
    afterRotate.offset.some((value, i) => Math.abs(value - afterPan.offset[i]) > 0.1),
    "Regular drag still rotates after panning",
  );
  await page.evaluate(() => window.__diorama.orbit.reset());
  const afterReset = await page.evaluate(cameraState);
  assert(
    afterReset.position.every((value, i) => Math.abs(value - beforePan.position[i]) < 1e-7) &&
      afterReset.target.every((value, i) => Math.abs(value - beforePan.target[i]) < 1e-7) &&
      afterReset.zoom === beforePan.zoom,
    "Reset restores camera and target after panning",
  );

}
