// Keyboard + pointer input. Actions are edge-triggered (consumed once by the loop),
// while direction is a live held state, so holding a key steers smoothly.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_RESTART = 8;
export const ACTION_MUTE = 16;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let pointerX = null;

  function onKeyDown(event) {
    const code = event.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(code);
    if (code === 'Space' || code === 'Enter') actions |= ACTION_CONFIRM;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') actions |= ACTION_JUMP;
    if (code === 'KeyP' || code === 'Escape') actions |= ACTION_PAUSE;
    if (code === 'KeyR') actions |= ACTION_RESTART;
    if (code === 'KeyM') actions |= ACTION_MUTE;
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    actions |= ACTION_CONFIRM | ACTION_JUMP;
  }

  function onPointerMove(event) {
    if (pointerX === null) return;
    const rect = canvas.getBoundingClientRect();
    pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  }

  function onPointerUp() {
    pointerX = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    // -1 left, 0 none, +1 right. Pointer drag steers toward the touch point.
    direction(turkeyX) {
      let dir = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dir -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dir += 1;
      if (pointerX !== null && dir === 0) {
        if (pointerX < turkeyX - 24) dir = -1;
        else if (pointerX > turkeyX + 24) dir = 1;
      }
      return dir;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
