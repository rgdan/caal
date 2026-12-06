export function connectMenu(viewer) {
  const backgroundInput = document.querySelector("#background-color");
  const transparentBackground = document.querySelector("#background-transparent");
  const nightButton = document.querySelector("#night");
  const pauseButton = document.querySelector("#pause");
  const autoOrbitButton = document.querySelector("#auto-orbit");
  const menuButton = document.querySelector("#menu-toggle");
  const settings = document.querySelector("#settings");
  const helpButtons = [...settings.querySelectorAll(".help")];
  const fullscreenButton = document.querySelector("#fullscreen");

  function syncControls() {
    document.documentElement.style.setProperty(
      "--scene-background",
      viewer.background,
    );
    document.querySelector("meta[name=theme-color]").content =
      viewer.background;
    backgroundInput.value = viewer.background;
    transparentBackground.checked = viewer.transparentBackground;
    document.documentElement.toggleAttribute("data-transparent", viewer.transparentBackground);
    document.documentElement.toggleAttribute("data-night", viewer.night);
    nightButton.setAttribute("aria-pressed", String(viewer.night));
    pauseButton.setAttribute(
      "aria-label",
      viewer.playing ? "Pause motion" : "Play motion",
    );
    pauseButton.setAttribute("aria-pressed", String(viewer.playing));
    autoOrbitButton.setAttribute(
      "aria-label",
      viewer.autoOrbit ? "Stop orbit" : "Auto orbit",
    );
    autoOrbitButton.setAttribute("aria-pressed", String(viewer.autoOrbit));
  }
  viewer.subscribe(syncControls);
  syncControls();
  backgroundInput.addEventListener("input", () =>
    viewer.setBackground(backgroundInput.value),
  );
  transparentBackground.addEventListener("change", () =>
    viewer.setTransparentBackground(transparentBackground.checked),
  );
  nightButton.addEventListener("click", () => viewer.setNight(!viewer.night));
  pauseButton.addEventListener("click", () => viewer.toggleMotion());
  autoOrbitButton.addEventListener("click", () => viewer.toggleAutoOrbit());
  document
    .querySelector("#reset")
    .addEventListener("click", () => viewer.reset());

  const screenshotButton = document.querySelector("#screenshot"),
    screenshotStatus = document.querySelector("#screenshot-status");
  screenshotButton.addEventListener("click", async () => {
    screenshotButton.disabled = true;
    screenshotStatus.textContent = "";
    try {
      const transparent = viewer.transparentBackground,
        blob = await viewer.captureScreenshot(),
        url = URL.createObjectURL(blob),
        link = document.createElement("a");
      link.href = url;
      link.download = `tec-caal${transparent ? "-transparent" : ""}.png`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      screenshotStatus.textContent = "Could not save the screenshot. Try again.";
    } finally {
      screenshotButton.disabled = false;
    }
  });

  function closeTips() {
    for (const button of helpButtons) {
      button.setAttribute("aria-expanded", "false");
      document.getElementById(button.getAttribute("aria-describedby")).hidden =
        true;
    }
  }
  for (const button of helpButtons) {
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      closeTips();
      button.setAttribute("aria-expanded", String(open));
      document.getElementById(button.getAttribute("aria-describedby")).hidden =
        !open;
    });
  }
  settings.addEventListener("click", (event) => {
    if (!event.target.closest(".help")) closeTips();
  });
  function closeSettings(instant = false) {
    settings.classList.toggle("instant", instant);
    settings.close();
  }
  menuButton.addEventListener("click", (event) => {
    settings.classList.toggle("instant", event.detail === 0);
    settings.showModal();
    menuButton.setAttribute("aria-expanded", "true");
  });
  document
    .querySelector("#menu-close")
    .addEventListener("click", (event) => closeSettings(event.detail === 0));
  settings.addEventListener("cancel", () => settings.classList.add("instant"));
  settings.addEventListener("close", () => {
    closeTips();
    menuButton.setAttribute("aria-expanded", "false");
  });
  settings.addEventListener("click", (event) => {
    const bounds = settings.getBoundingClientRect();
    if (
      event.target === settings &&
      (event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom)
    ) {
      closeSettings();
    }
  });
  fullscreenButton.parentElement.hidden = !document.fullscreenEnabled;
  fullscreenButton.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.querySelector("main").requestFullscreen();
    } catch {
      fullscreenButton.textContent = "Fullscreen unavailable";
    }
  });
  document.addEventListener("fullscreenchange", () => {
    const active = Boolean(document.fullscreenElement);
    fullscreenButton.setAttribute("aria-pressed", String(active));
    if (active) closeSettings(true);
  });
}
