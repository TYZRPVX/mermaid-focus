import type { Scope } from 'obsidian';

export function attachPanZoom(
  stage: HTMLElement,
  layer: HTMLElement,
  reset: HTMLButtonElement,
  scope: Scope,
  width: number,
  height: number,
): ResizeObserver {
  // Offsets are relative to the viewport center, including during resize.
  let scale = 1,
    x = 0,
    y = 0,
    automatic = true;
  let drag: { id: number; dx: number; dy: number } | null = null;
  const fitScale = () =>
    Math.min(
      Math.max(1, stage.clientWidth - 48) / width,
      Math.max(1, stage.clientHeight - 48) / height,
    );
  function draw() {
    if (automatic) {
      scale = fitScale();
      x = y = 0;
    }
    layer.style.transform = `translate(${x - (width * scale) / 2}px,${y - (height * scale) / 2}px) scale(${scale})`;
    reset.hidden = automatic;
  }
  function fit() {
    automatic = true;
    draw();
  }
  function zoom(next: number, px = 0, py = 0) {
    const base = fitScale();
    next = Math.min(
      Math.max(8, base * 8),
      Math.max(Math.min(1, base) / 8, next),
    );
    x = px + ((x - px) * next) / scale;
    y = py + ((y - py) * next) / scale;
    scale = next;
    automatic = false;
    draw();
  }
  reset.onclick = fit;
  stage.onwheel = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const rect = stage.getBoundingClientRect();
    const delta =
      event.deltaY *
      (event.deltaMode ? 16 : 1) *
      (event.ctrlKey ? 0.01 : 0.002);
    zoom(
      scale * Math.exp(-delta),
      event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2,
    );
  };
  stage.onpointerdown = (event) => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault();
    stage.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      dx: event.clientX - x,
      dy: event.clientY - y,
    };
  };
  stage.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return;
    const nx = event.clientX - drag.dx,
      ny = event.clientY - drag.dy;
    if (nx === x && ny === y) return;
    x = nx;
    y = ny;
    automatic = false;
    draw();
  };
  stage.onlostpointercapture = () => {
    drag = null;
  };
  for (const [key, action] of Object.entries({
    '0': fit,
    '1': () => zoom(1),
    '=': () => zoom(scale * 1.2),
    '+': () => zoom(scale * 1.2),
    '-': () => zoom(scale / 1.2),
  }))
    scope.register([], key, () => {
      action();
      return false;
    });
  scope.register(['Shift'], '+', () => {
    zoom(scale * 1.2);
    return false;
  });
  const resize = new ResizeObserver(draw);
  resize.observe(stage);
  draw();
  return resize;
}
