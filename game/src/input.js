// Keyboard and mouse: WASD/arrows to walk, Shift to sprint, click-to-walk,
// and one-shot action keys queued for the main loop to consume.

export function createInput(canvas, hooks) {
  const keys = new Set();
  const input = { x: 0, y: 0, sprint: false, clickTarget: null, lookX: 0, lookY: 0 };

  const refresh = () => {
    input.x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
      (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    input.y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) -
      (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    input.sprint = keys.has('shift');
    if (input.x !== 0 || input.y !== 0) input.clickTarget = null;
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key); refresh();
    if (key === 'e' || key === ' ') hooks.onInteract?.();
    else if (key === 'f') hooks.onMount?.();
    else if (key === 'm' || key === 'tab') { event.preventDefault(); hooks.onMap?.(); }
    else if (key === 'escape') hooks.onEscape?.();
    else if (key === 'n') hooks.onSkipTime?.();
    else if (key === 'p') hooks.onPause?.();
    else if (key === 'r') hooks.onRestart?.();
    else if (key === 'enter') hooks.onConfirm?.();
  });
  window.addEventListener('keyup', (event) => { keys.delete(event.key.toLowerCase()); refresh(); });
  window.addEventListener('blur', () => { keys.clear(); refresh(); });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.lookX = (event.clientX - rect.left) / rect.width - 0.5;
    input.lookY = (event.clientY - rect.top) / rect.height - 0.5;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    hooks.onPointer?.(event.clientX - rect.left, event.clientY - rect.top);
  });
  return input;
}
