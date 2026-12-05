import { useState } from 'react';
import { PEOPLE } from '../game/data/people.js';
import SpriteImg, { PersonSprite } from './SpriteImg.jsx';

const SPEAKER_TO_PERSON = Object.fromEntries(Object.entries(PEOPLE).map(([id, p]) => [p.name.split(' ')[0], id]));

function Portrait({ speaker }) {
  const person = SPEAKER_TO_PERSON[speaker];
  if (person) return <PersonSprite person={person} scale={4} />;
  if (speaker === 'VEDA') return <SpriteImg name="afg" scale={4} alt="VEDA" />;
  return <SpriteImg name="terminal" scale={4} alt={speaker} />;
}

// Lines of [speaker, text], advanced by tapping.
export default function Dialogue({ title, subtitle, lines, onDone, doneLabel = 'Continue' }) {
  const [i, setI] = useState(0);
  const [speaker, text] = lines[i];
  const last = i === lines.length - 1;

  return (
    <div className="screen dialogue" onClick={() => (last ? null : setI(i + 1))}>
      {title && (
        <header className="dialogue__head">
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
        </header>
      )}
      <div className="dialogue__box panel">
        <div className="dialogue__portrait">
          <Portrait speaker={speaker} />
        </div>
        <div>
          <div className="dialogue__speaker">{speaker}</div>
          <p className="dialogue__text">{text}</p>
        </div>
      </div>
      <div className="dialogue__actions">
        <span className="muted">
          {i + 1}/{lines.length}
        </span>
        {last ? (
          <button className="btn btn--primary" onClick={onDone}>
            {doneLabel}
          </button>
        ) : (
          <button className="btn" onClick={(e) => (e.stopPropagation(), setI(i + 1))}>
            Next ▸
          </button>
        )}
      </div>
    </div>
  );
}
