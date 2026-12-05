import { useState } from 'react';
import { readyPeople } from '../game/campaign.js';
import { CLASSES, PEOPLE } from '../game/data/people.js';
import { SKILLS } from '../game/engine/skills.js';
import { PersonSprite } from './SpriteImg.jsx';

const SQUAD_SIZE = 4;

export default function SquadSelect({ campaign, mission, onLaunch, onBack }) {
  const ready = readyPeople(campaign);
  const [squad, setSquad] = useState(ready.slice(0, SQUAD_SIZE));

  function toggle(id) {
    if (squad.includes(id)) setSquad(squad.filter((p) => p !== id));
    else if (squad.length < SQUAD_SIZE) setSquad([...squad, id]);
  }

  return (
    <div className="screen">
      <header className="topbar">
        <div>
          <h1>Choose your squad</h1>
          <p className="muted">
            {mission.title} · Up to {SQUAD_SIZE} clones, no person twice.
          </p>
        </div>
        <div className="topbar__actions">
          <button className="btn" onClick={onBack}>
            Back
          </button>
          <button className="btn btn--primary" disabled={!squad.length} onClick={() => onLaunch(squad)}>
            Launch ({squad.length}/{SQUAD_SIZE})
          </button>
        </div>
      </header>
      <main className="pane">
        <div className="grid">
          {ready.map((id) => {
            const p = PEOPLE[id];
            const on = squad.includes(id);
            return (
              <button key={id} className={`panel person person--pick ${on ? 'person--on' : ''}`} onClick={() => toggle(id)}>
                <PersonSprite person={id} scale={2} />
                <div className="person__body">
                  <b>
                    {p.name} {on && <span className="ok">✓ #{squad.indexOf(id) + 1}</span>}
                  </b>
                  <span className="muted">
                    {CLASSES[p.classId].label} · ♥{p.hp} · Move {p.move}
                  </span>
                  {p.skills.map((s) => (
                    <span key={s} className="muted">
                      <b>{SKILLS[s].name}:</b> {SKILLS[s].text}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
