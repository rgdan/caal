import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { writeFile, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { context } from "esbuild";
import { measureGeometry, assertGeometry } from "./geometry-checks.js";
import { checkViewer } from "./viewer-checks.js";

const server = await context({});
const { port } = await server.serve({
  host: "127.0.0.1",
  port: 0,
  servedir: "dist",
});
const baseURL = `http://127.0.0.1:${port}/`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || chromium.executablePath(),
  headless: true,
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
const report = {
  buildHash: createHash("sha256")
    .update(await readFile("dist/index.html"))
    .update(await readFile("dist/app.js"))
    .digest("hex"),
  viewports: [],
  checks: [],
  limits: [
    "Proportions estimated from photographic references; no measured plans supplied.",
    "Sampled presence and framing checks do not certify continuous collision freedom.",
    "Browser uses software rendering; real phone hardware performance unverified.",
  ],
};
try {
  for (const [name, width, height] of [
    ["desktop", 1440, 1000],
    ["phone", 390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    const errors = [],
      requests = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("request", (r) => requests.push(r.url()));
    await page.goto(baseURL);
    await page.waitForFunction(() => window.__dioramaReady === true);
    await page.evaluate(() => window.__diorama.freeze(0));
    const metrics = await page.evaluate(measureGeometry);
    assertGeometry(metrics);
    await checkViewer(page, metrics);
    assert.deepEqual(errors, [], "No console/page errors");
    assert(
      requests.every((u) => u.startsWith(baseURL) || u.startsWith("data:")),
      "Viewer has no external network dependencies",
    );
    report.viewports.push({ name, width, height, ...metrics, errors });
    console.log(
      `${name}: PASS — stepped footprint, clear recessed entrance, plain base, negative injections, geometry, framing, controls, local assets; ${metrics.calls} calls, ${metrics.triangles} triangles`,
    );
    await page.close();
  }
  const reduced = await browser.newPage({ reducedMotion: "reduce" });
  await reduced.goto(baseURL);
  await reduced.waitForFunction(() => window.__dioramaReady);
  assert.equal(await reduced.evaluate(() => window.__diorama.playing), false);
  assert.equal(await reduced.evaluate(() => window.__diorama.autoOrbit), false);
  await reduced.close();
  report.checks = [
    "small roof overhang at both front walls with connected wall infill, stepped rear plan and long wall before door, equal side piers",
    "left front at least 4.1 wide and two unobstructed glass entrance leaves",
    "filled right stairwell connection across width and height",
    "rear upper bay above clear doorway and separate projecting lower pier",
    "left pillar meets roof, removed projecting connector + restored-connector rejection, aligned left lights and flush door wall",
    "glazed side door is first actual raycast hit",
    "left window inventory and five shallow shade panels + sloped-shade rejection",
    "continuous roof extends to marked front edge + shortened-roof rejection",
    "two outward-tilted awning windows + closed-window rejection",
    "measured TEC/divider/subtitle gaps + overlap rejection",
    "stepped front from actual mesh bounds + flattened-front rejection",
    "recessed entrance raycast + blocking-wall rejection",
    "plain base without trees or road; rear concrete balcony with metal railings",
    "front sign/tower, left service, right windows, rear volumes + wrong-facade injection",
    "assembly coverage + missing-tower injection",
    "finite geometry",
    "desktop/phone fit + overflow",
    "exact deterministic freeze",
    "visible fan motion",
    "keyboard-accessible menu + reset + fullscreen toggle",
    "pause/play and opt-in auto orbit with manual takeover and reset",
    "hosted viewer without remote dependencies",
    "reduced motion starts paused",
  ];
  report.status = "PASS";
  await writeFile("qa/report.json", JSON.stringify(report, null, 2) + "\n");
} finally {
  await browser.close();
  await server.dispose();
}
