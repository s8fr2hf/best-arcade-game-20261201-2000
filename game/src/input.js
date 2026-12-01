// Keyboard and mouse, both first-class: arrows or WASD to fly, the mouse to glide the
// ship by pointer, Space or click to fire the surge lance, P to pause, M to mute.
export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false, down: false };
  let clicked = false;
  let pressed = new Set();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 960,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (!event.repeat) pressed.add(event.key.toLowerCase());
    keys.add(event.key.toLowerCase());
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const point = toLogical(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.active = true;
    mouse.down = true;
    clicked = true;
  });
  window.addEventListener('pointerup', () => {
    mouse.down = false;
  });

  return {
    keys,
    mouse,
    /** True once for each key pressed since the last frame; cleared by endFrame. */
    wasPressed(key) {
      return pressed.has(key.toLowerCase());
    },
    /** True once for each canvas click since the last frame; cleared by endFrame. */
    wasClicked() {
      return clicked;
    },
    isDown(key) {
      return keys.has(key.toLowerCase());
    },
    endFrame() {
      pressed = new Set();
      clicked = false;
    },
  };
}
