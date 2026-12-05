import { useEffect, useRef, useState } from 'react';
import { boardSize, drawBoard, tileAtPixel } from '../render/board.js';

const TICK_MS = 450;

// Draws the board at native pixel size and scales it to fit its container.
export default function BoardCanvas({ state, view, onTap, onHover }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [scale, setScale] = useState(2);
  const [tick, setTick] = useState(0);
  const size = boardSize(state);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), TICK_MS);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const fit = Math.min(width / size.width, height / size.height);
      // Whole pixels look crispest; on small screens fill the space instead.
      setScale(fit >= 3 ? Math.floor(fit) : Math.max(1, fit));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [size.width, size.height]);

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    drawBoard(ctx, state, view, tick);
  }, [state, view, tick]);

  function toTile(event) {
    const rect = canvasRef.current.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * size.width;
    const py = ((event.clientY - rect.top) / rect.height) * size.height;
    return tileAtPixel(state, px, py);
  }

  return (
    <div className="board-wrap" ref={wrapRef}>
      <canvas
        ref={canvasRef}
        className="board-canvas pixel"
        width={size.width}
        height={size.height}
        style={{ width: size.width * scale, height: size.height * scale }}
        onClick={(e) => {
          const t = toTile(e);
          if (t) onTap(t);
        }}
        onPointerMove={(e) => e.pointerType === 'mouse' && onHover?.(toTile(e))}
        onPointerLeave={() => onHover?.(null)}
      />
    </div>
  );
}
