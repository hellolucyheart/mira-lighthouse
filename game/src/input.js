// input.js — mouse and keyboard, edge-triggered. One job: turn raw events into
// the intents the world reads — where the pointer is, what was clicked, which
// hotspot Tab picked, which inventory key was pressed. It owns no game rules.

export function createInput(canvas) {
  const state = {
    mouseX: 0,
    mouseY: 0,
    mouseInside: false,
    // Clicks queue up: on a slow device two mousedowns can land before one
    // frame runs, and the second must never swallow the first.
    clicks: [],
    hoveredHotspotId: null,
    tabPressed: false,
    activatePressed: false,
    dismissPressed: false,
    restartPressed: false,
    mutePressed: false,
    inventoryKey: null,
    anyGesture: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    state.mouseX = point.x;
    state.mouseY = point.y;
    state.mouseInside = true;
  });

  canvas.addEventListener('mouseleave', () => {
    state.mouseInside = false;
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return;
    const point = canvasPoint(event);
    state.clicks.push({ x: point.x, y: point.y });
    state.mouseX = point.x;
    state.mouseY = point.y;
    state.anyGesture = true;
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    state.anyGesture = true;
    const key = event.key;
    if (key === 'Tab') {
      state.tabPressed = true;
      event.preventDefault();
    } else if (key === 'Enter' || key === ' ') {
      state.activatePressed = true;
      event.preventDefault();
    } else if (key === 'Escape') {
      state.dismissPressed = true;
    } else if (key === 'r' || key === 'R') {
      state.restartPressed = true;
    } else if (key === 'm' || key === 'M') {
      state.mutePressed = true;
    } else if (key >= '1' && key <= '4') {
      state.inventoryKey = Number(key) - 1;
    }
  });

  // The world calls this once per frame and takes the intents that fired since
  // the last frame; reading clears them, so nothing fires twice.
  function consume() {
    const frame = {
      mouseX: state.mouseX,
      mouseY: state.mouseY,
      mouseInside: state.mouseInside,
      clicks: state.clicks,
      tabPressed: state.tabPressed,
      activatePressed: state.activatePressed,
      dismissPressed: state.dismissPressed,
      restartPressed: state.restartPressed,
      mutePressed: state.mutePressed,
      inventoryKey: state.inventoryKey,
      anyGesture: state.anyGesture,
    };
    state.clicks = [];
    state.tabPressed = false;
    state.activatePressed = false;
    state.dismissPressed = false;
    state.restartPressed = false;
    state.mutePressed = false;
    state.inventoryKey = null;
    state.anyGesture = false;
    return frame;
  }

  return { state, consume };
}
