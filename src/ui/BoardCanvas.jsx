import { useCallback, useEffect, useRef, useState } from 'react';
import { BG, boardSize, drawBoard, tileAtPixel } from '../render/board.js';
import { createVfx } from '../render/vfx.js';

const TICK_MS = 450;
const TAP_SLOP = 8; // px a pointer may wander before a tap becomes a drag
const MIN_ZOOM = 0.8; // relative to the fit-to-screen zoom
const MAX_ZOOM = 3;
const EDGE = 48; // how far the board may be dragged past the viewport edge

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// The board, drawn at native pixel size and moved by a camera:
// drag to pan, pinch or mouse wheel to zoom, tap to act.
// `inset` reserves space for overlays (the HUD) when fitting the board.
export default function BoardCanvas({ state, view, onTap, onHover, inset }) {
  const panRef = useRef(null);
  const canvasRef = useRef(null);
  const cam = useRef({ x: 0, y: 0, k: 1 });
  const fitK = useRef(1);
  const userMoved = useRef(false);
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const dragged = useRef(false);
  const [tick, setTick] = useState(0);
  const vfx = useRef(null);
  const prevState = useRef(null);
  const raf = useRef(0);
  const latest = useRef({ state, view, tick });
  latest.current = { state, view, tick };
  if (!vfx.current) vfx.current = createVfx();
  const { width, height } = boardSize(state);
  const insetTop = inset?.top ?? 0;
  const insetBottom = inset?.bottom ?? 0;

  const apply = useCallback((c) => {
    cam.current = c;
    if (canvasRef.current) canvasRef.current.style.transform = `translate(${Math.round(c.x)}px, ${Math.round(c.y)}px) scale(${c.k})`;
  }, []);

  const clamp = useCallback(
    (c) => {
      const el = panRef.current;
      const k = Math.min(Math.max(c.k, fitK.current * MIN_ZOOM), fitK.current * MAX_ZOOM);
      const axis = (v, viewSize, size, lo) => {
        const scaled = size * k;
        if (scaled <= viewSize) return lo + (viewSize - scaled) / 2;
        return Math.min(lo + EDGE, Math.max(lo + viewSize - scaled - EDGE, v));
      };
      return {
        k,
        x: axis(c.x, el.clientWidth, width, 0),
        y: axis(c.y, el.clientHeight - insetTop - insetBottom, height, insetTop),
      };
    },
    [width, height, insetTop, insetBottom],
  );

  const measureFit = useCallback(() => {
    const el = panRef.current;
    fitK.current = Math.max(1, Math.min(el.clientWidth / width, (el.clientHeight - insetTop - insetBottom) / height));
  }, [width, height, insetTop, insetBottom]);

  const fit = useCallback(() => {
    measureFit();
    userMoved.current = false;
    apply(clamp({ k: fitK.current, x: 0, y: 0 }));
  }, [measureFit, apply, clamp]);

  const zoomAt = useCallback(
    (px, py, factor) => {
      const c = cam.current;
      const k = Math.min(Math.max(c.k * factor, fitK.current * MIN_ZOOM), fitK.current * MAX_ZOOM);
      const bx = (px - c.x) / c.k;
      const by = (py - c.y) / c.k;
      userMoved.current = true;
      apply(clamp({ k, x: px - bx * k, y: py - by * k }));
    },
    [apply, clamp],
  );

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), TICK_MS);
    return () => clearInterval(id);
  }, []);

  // Keep the board fitted until the player pans or zooms; after that just keep it on screen.
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (userMoved.current) {
        measureFit();
        apply(clamp(cam.current));
      } else {
        fit();
      }
    });
    observer.observe(panRef.current);
    return () => observer.disconnect();
  }, [fit, measureFit, apply, clamp]);

  // The wheel listener must be non-passive so the page itself never scrolls or zooms.
  useEffect(() => {
    const el = panRef.current;
    function onWheel(event) {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(event.clientX - rect.left, event.clientY - rect.top, Math.exp(-event.deltaY * 0.0015));
    }
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  // Draw the board, with the effects layer on top (sliding units, particles, shakes).
  const render = useCallback((now) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { state: st, view: v, tick: tk } = latest.current;
    const fx = vfx.current;
    const shake = fx.shakeOffset(now);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(1, 0, 0, 1, shake.x, shake.y);
    drawBoard(ctx, st, { ...v, anim: fx.anim(now) }, tk);
    fx.draw(ctx, now);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }, []);

  const loop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const frame = (now) => {
      render(now);
      if (vfx.current.active(now)) raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, [render]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // A new state: start effects for whatever changed, then animate until they finish.
  useEffect(() => {
    vfx.current.diff(prevState.current, state, performance.now());
    prevState.current = state;
    loop();
  }, [state, loop]);

  useEffect(() => {
    render(performance.now());
  }, [view, tick, render]);

  function local(event) {
    const rect = panRef.current.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function toTile(event) {
    const rect = canvasRef.current.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * width;
    const py = ((event.clientY - rect.top) / rect.height) * height;
    return tileAtPixel(state, px, py);
  }

  function startPan(point) {
    gesture.current = { type: 'pan', start: point, cam: { ...cam.current } };
  }

  function onPointerDown(event) {
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* capture is a nicety: without it a drag just ends at the board's edge */
    }
    const point = local(event);
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 1) {
      dragged.current = false;
      startPan(point);
    } else if (pointers.current.size === 2) {
      dragged.current = true;
      const [a, b] = [...pointers.current.values()];
      gesture.current = { type: 'pinch', startDist: dist(a, b), startMid: mid(a, b), cam: { ...cam.current } };
    }
  }

  function onPointerMove(event) {
    if (!pointers.current.has(event.pointerId)) {
      if (event.pointerType === 'mouse') onHover?.(toTile(event));
      return;
    }
    const point = local(event);
    pointers.current.set(event.pointerId, point);
    const g = gesture.current;
    if (!g) return;

    if (g.type === 'pan') {
      const dx = point.x - g.start.x;
      const dy = point.y - g.start.y;
      if (!dragged.current && Math.hypot(dx, dy) < TAP_SLOP) return;
      dragged.current = true;
      userMoved.current = true;
      apply(clamp({ ...g.cam, x: g.cam.x + dx, y: g.cam.y + dy }));
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const m = mid(a, b);
      const k = Math.min(Math.max((g.cam.k * dist(a, b)) / g.startDist, fitK.current * MIN_ZOOM), fitK.current * MAX_ZOOM);
      // Keep the board point that was under the fingers' midpoint under it.
      const bx = (g.startMid.x - g.cam.x) / g.cam.k;
      const by = (g.startMid.y - g.cam.y) / g.cam.k;
      userMoved.current = true;
      apply(clamp({ k, x: m.x - bx * k, y: m.y - by * k }));
    }
  }

  function onPointerUp(event) {
    if (!pointers.current.has(event.pointerId)) return;
    const wasSingle = pointers.current.size === 1;
    pointers.current.delete(event.pointerId);
    if (wasSingle && !dragged.current && event.type === 'pointerup') {
      const tile = toTile(event);
      if (tile) onTap(tile);
    }
    if (pointers.current.size === 1) startPan([...pointers.current.values()][0]);
    else if (pointers.current.size === 0) gesture.current = null;
  }

  function zoomButton(factor) {
    const el = panRef.current;
    zoomAt(el.clientWidth / 2, el.clientHeight / 2, factor);
  }

  return (
    <div className="board-wrap">
      <div
        className="board-pan"
        ref={panRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => onHover?.(null)}
      >
        <canvas ref={canvasRef} className="board-canvas pixel" width={width} height={height} style={{ width, height }} />
      </div>
      <div className="zoom">
        <button className="btn" onClick={() => zoomButton(1.4)} aria-label="Zoom in">
          +
        </button>
        <button className="btn" onClick={() => zoomButton(1 / 1.4)} aria-label="Zoom out">
          −
        </button>
        <button className="btn" onClick={fit} aria-label="Fit board to screen">
          ⤢
        </button>
      </div>
    </div>
  );
}
