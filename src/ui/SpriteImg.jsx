import { useMemo } from 'react';
import { PEOPLE } from '../game/data/people.js';
import { sprite } from '../render/sprites.js';

// A pixel sprite rendered as a crisp, scaled <img>.
export default function SpriteImg({ name, accent, hollow, scale = 3, className = '', alt = '' }) {
  const img = useMemo(() => {
    const canvas = sprite(name, { accent, hollow });
    return { src: canvas.toDataURL(), w: canvas.width, h: canvas.height };
  }, [name, accent, hollow]);
  return <img className={`pixel ${className}`} src={img.src} width={img.w * scale} height={img.h * scale} alt={alt} />;
}

export function PersonSprite({ person, scale = 3, hollow }) {
  const p = PEOPLE[person];
  return <SpriteImg name={p.classId} accent={p.accent} hollow={hollow} scale={scale} alt={p.name} />;
}
