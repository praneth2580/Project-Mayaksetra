import { useRef } from 'react';
import { play } from '../audio/sfx.js';

const HOLD_MS = 450;
const SLOP = 10; // px a finger may drift before the press is cancelled

// A button that does one thing on tap and another on press-and-hold.
// "Disabled" buttons still answer press-and-hold, so their details can be read.
export default function HoldButton({ onTap, onHold, disabled, className = '', children, as: Tag = 'button', ...rest }) {
  const timer = useRef(null);
  const start = useRef(null);
  const held = useRef(false);

  const clear = () => {
    clearTimeout(timer.current);
    timer.current = null;
  };

  return (
    <Tag
      {...rest}
      className={`${className} ${disabled ? 'is-disabled' : ''}`}
      aria-disabled={disabled || undefined}
      onPointerDown={(e) => {
        const el = e.currentTarget;
        held.current = false;
        el.dataset.held = '';
        start.current = { x: e.clientX, y: e.clientY };
        clear();
        timer.current = setTimeout(() => {
          held.current = true;
          el.dataset.held = '1'; // tells the global tap sound to skip the click that follows
          play('hold');
          onHold?.();
        }, HOLD_MS);
      }}
      onPointerMove={(e) => {
        if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > SLOP) {
          clear();
          start.current = null;
        }
      }}
      onPointerUp={() => {
        const wasPress = Boolean(start.current) && timer.current !== null;
        clear();
        start.current = null;
        if (wasPress && !held.current && !disabled) onTap?.();
      }}
      onPointerLeave={() => {
        clear();
        start.current = null;
      }}
      onPointerCancel={() => {
        clear();
        start.current = null;
      }}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault();
          onTap?.();
        }
      }}
    >
      {children}
    </Tag>
  );
}
