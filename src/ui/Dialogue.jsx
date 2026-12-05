import { useState } from 'react';
import { PEOPLE } from '../game/data/people.js';
import SpriteImg, { PersonSprite } from './SpriteImg.jsx';

const SPEAKER_TO_PERSON = Object.fromEntries(Object.entries(PEOPLE).map(([id, p]) => [p.name.split(' ')[0], id]));

function Portrait({ speaker }) {
  const person = SPEAKER_TO_PERSON[speaker];
  if (person) return <PersonSprite person={person} scale={3} />;
  if (speaker === 'VEDA') return <SpriteImg name="afg" scale={2} alt="VEDA" />;
  return <SpriteImg name="terminal" scale={3} alt={speaker} />;
}

// Lines of [speaker, text], advanced by tapping.
// choices: optional [{ label }] shown after the last line; onChoose(index) returns reply lines.
export default function Dialogue({ title, subtitle, lines, onDone, doneLabel = 'Continue', choices, onChoose }) {
  const [i, setI] = useState(0);
  const [reply, setReply] = useState(null);
  const shown = reply ?? lines;
  const [speaker, text] = shown[i];
  const last = i === shown.length - 1;
  const choosing = last && choices && !reply;

  function pick(k) {
    const r = onChoose(k);
    if (r?.length) {
      setReply(r);
      setI(0);
    } else {
      onDone();
    }
  }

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
          {i + 1}/{shown.length}
        </span>
        {choosing ? (
          <span className="choices">
            {choices.map((ch, k) => (
              <button key={k} className="btn btn--primary" onClick={() => pick(k)}>
                {ch.label}
              </button>
            ))}
          </span>
        ) : last ? (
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
