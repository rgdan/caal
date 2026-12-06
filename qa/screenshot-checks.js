import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

export async function checkScreenshotDownloads(page) {
  const readView = () => {
    const d = window.__diorama, canvas = document.querySelector("canvas");
    return {
      camera: d.camera.position.toArray(),
      target: d.orbit.controls.target.toArray(),
      time: d.time,
      background: d.background,
      transparent: d.transparentBackground,
      width: canvas.width,
      height: canvas.height,
    };
  };
  const before = await page.evaluate(readView),
    background = before.background.slice(1).match(/../g).map((v) => parseInt(v, 16));
  await page.locator("#background-settings > summary").click();
  for (const transparent of [false, true]) {
    await page.getByLabel("Transparent background", { exact: true }).setChecked(transparent);
    const viewBeforeScreenshot = await page.evaluate(readView);
    assert.equal(viewBeforeScreenshot.transparent, transparent, "Background control selects transparency for the scene and PNG");
    assert.equal(
      await page.locator("main").evaluate((el) => getComputedStyle(el).backgroundImage !== "none"),
      transparent,
      "Transparent scene uses a checkerboard preview",
    );
    const ready = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download screenshot", exact: true }).click();
    const download = await ready;
    assert.equal(await download.failure(), null, "PNG download succeeds");
    assert.equal(download.suggestedFilename(), transparent ? "tec-caal-transparent.png" : "tec-caal.png");
    const png = await readFile(await download.path());
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "Download is a PNG");
    const image = await page.evaluate(async ({ base64, transparent, background }) => {
      const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
        bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" })),
        canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let clearPixels = 0, modelPixels = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i + 3] === 0) clearPixels++;
        if (pixels[i + 3] > 0 && (transparent ||
          background.some((value, channel) => pixels[i + channel] !== value))) modelPixels++;
      }
      return {
        width: canvas.width, height: canvas.height, clearPixels, modelPixels,
        corner: Array.from(pixels.subarray(0, 4)),
        menuPixel: Array.from(context.getImageData(24, 24, 1, 1).data),
      };
    }, { base64: png.toString("base64"), transparent, background });
    assert.equal(image.width, before.width, "PNG uses the current rendering width");
    assert.equal(image.height, before.height, "PNG uses the current rendering height");
    assert(image.modelPixels > before.width * before.height * 0.05, "PNG contains the model");
    if (transparent) {
      assert.equal(image.corner[3], 0, "Transparent PNG has zero background alpha");
      assert.equal(image.menuPixel[3], 0, "Transparent PNG excludes the menu");
      assert(image.clearPixels > before.width * before.height * 0.1, "PNG retains transparent space around the model");
    } else {
      assert.deepEqual(image.corner, [...background, 255], "PNG uses the selected background color");
      assert.deepEqual(image.menuPixel, [...background, 255], "Colored PNG excludes the menu");
      assert.equal(image.clearPixels, 0, "Colored PNG is fully opaque");
    }
    assert.deepEqual(await page.evaluate(readView), viewBeforeScreenshot, "Screenshot preserves the view and scene state");
    assert.equal(await page.locator("#screenshot-status").textContent(), "", "Successful screenshots do not show a status message");
  }
  await page.evaluate(() => {
    const d = window.__diorama;
    window.__savedScreenshot = d.captureScreenshot;
    d.captureScreenshot = () => Promise.reject(new Error("Simulated export failure"));
  });
  try {
    await page.getByRole("button", { name: "Download screenshot", exact: true }).click();
    await page.waitForFunction(() => document.querySelector("#screenshot-status").textContent.includes("Try again"));
    assert.equal(await page.locator("#screenshot").isDisabled(), false, "Failed downloads allow retrying");
  } finally {
    await page.evaluate(() => {
      window.__diorama.captureScreenshot = window.__savedScreenshot;
      delete window.__savedScreenshot;
    });
  }
  await page.locator("#background-color").dispatchEvent("input");
  assert.equal(await page.getByLabel("Transparent background", { exact: true }).isChecked(), false,
    "Choosing a color restores the colored background");
  assert.equal((await page.evaluate(readView)).transparent, false);
  await page.locator("#background-settings > summary").click();

}
