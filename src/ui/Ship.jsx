import { useState } from 'react';
import { emergencyPrint, fuelFor, needsEmergencyPrint, quotaOnTrack, readyPeople, reprint } from '../game/campaign.js';
import { MISSIONS } from '../game/data/missions/act1.js';
import { MUTATIONS } from '../game/data/mutations.js';
import { CLASSES, PEOPLE } from '../game/data/people.js';
import { SKILLS } from '../game/engine/skills.js';
import { PersonSprite } from './SpriteImg.jsx';

const TABS = ['Bridge', 'Clones', 'Med Bay', 'Comms', 'Planet'];

export function StatusBar({ campaign }) {
  const onTrack = quotaOnTrack(campaign);
  return (
    <div className="status">
      <span>
        <span className="label">Ore</span> <b>{campaign.ore}</b>
      </span>
      <span>
        <span className="label">Planet Wound</span> <b className={campaign.wound >= 6 ? 'warn' : ''}>{campaign.wound}</b>
      </span>
      <span>
        <span className="label">Quota</span>{' '}
        <b className={onTrack ? 'ok' : 'warn'}>
          {campaign.quota.delivered}/{campaign.quota.target}
        </b>
      </span>
    </div>
  );
}

export default function Ship({ campaign, onChange, onPickMission, onActEnd }) {
  const [tab, setTab] = useState('Bridge');
  return (
    <div className="screen ship">
      <header className="ship__head">
        <h1>MCV Dhruva</h1>
        <StatusBar campaign={campaign} />
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t} className={`tab ${tab === t ? 'tab--active' : ''}`} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </nav>
      </header>
      <main className="ship__body">
        {tab === 'Bridge' && <Bridge campaign={campaign} onChange={onChange} onPick={onPickMission} onActEnd={onActEnd} />}
        {tab === 'Clones' && <Clones campaign={campaign} onChange={onChange} />}
        {tab === 'Med Bay' && <MedBay campaign={campaign} />}
        {tab === 'Comms' && <Comms campaign={campaign} />}
        {tab === 'Planet' && <Planet campaign={campaign} />}
      </main>
    </div>
  );
}

function Bridge({ campaign, onChange, onPick, onActEnd }) {
  const onTrack = quotaOnTrack(campaign);
  const ready = readyPeople(campaign).length;
  if (campaign.actComplete) {
    return (
      <section className="stack">
        <p>Act 1 is complete. The Overgrowth awaits in Act 2, coming soon.</p>
        <button className="btn btn--primary" onClick={onActEnd}>
          Read the Act 1 ending
        </button>
      </section>
    );
  }
  return (
    <section className="stack">
      <p className="muted">
        Act 1 · Crystal Flats · Mission {campaign.completed.length + 1} of 10
        {campaign.available.length > 1 ? ' · Choose one. The other path closes.' : ''}
      </p>
      {campaign.planetNotes.length > 0 && <p className="note">VEDA: "Local fauna behaviour is changing. Unusual." (See Planet.)</p>}
      {needsEmergencyPrint(campaign) && (
        <p className="note note--warn">
          No clones and no ore. The Consortium will print one on credit, adding the cost to your quota.{' '}
          <button className="btn btn--small" onClick={() => onChange(emergencyPrint(campaign))}>
            Accept
          </button>
        </p>
      )}
      {!onTrack && <p className="note note--warn">Behind on quota: the Consortium has cut your fuel supply.</p>}
      {campaign.available.map((id) => {
        const m = MISSIONS[id];
        return (
          <article key={id} className="panel mission-card">
            <div className="mission-card__top">
              <span className="chip">{m.type}</span>
              {m.choice && <span className={`chip ${m.choice === 'Company order' ? 'chip--company' : 'chip--crew'}`}>{m.choice}</span>}
            </div>
            <h2>{m.title}</h2>
            <p className="muted">{m.location}</p>
            <p>{m.pitch}</p>
            <p className="muted">
              Fuel supplied: {fuelFor(campaign, id)} turns · Evac on turn {m.endTurn}
            </p>
            <button className="btn btn--primary" disabled={!ready} onClick={() => onPick(id)}>
              {ready ? 'Briefing ▸' : 'No clones ready: reprint in Clones'}
            </button>
          </article>
        );
      })}
    </section>
  );
}

function Clones({ campaign, onChange }) {
  return (
    <section className="stack">
      {Object.entries(campaign.roster).map(([id, rec]) => {
        const p = PEOPLE[id];
        const lost = campaign.lostTemplates.includes(id);
        return (
          <article key={id} className={`panel person ${rec.status !== 'ready' ? 'person--out' : ''}`}>
            <PersonSprite person={id} scale={3} />
            <div className="person__body">
              <b>{p.name}</b>
              <span className="muted">
                {CLASSES[p.classId].label} · {p.title}
              </span>
              <span className="muted">
                HP {p.hp} · Move {p.move} · {p.skills.map((s) => SKILLS[s].name).join(', ')}
              </span>
              <span>
                {rec.status === 'ready' && <span className="ok">Ready</span>}
                {rec.status === 'medbay' && <span className="warn">Med Bay: {rec.medbay} mission(s)</span>}
                {rec.status === 'dead' && <span className="warn">{lost ? 'Template lost' : 'Dead'}</span>}
                {rec.deaths > 0 && <span className="muted"> · Died {rec.deaths}×</span>}
              </span>
              {rec.memories.length > 0 && <span className="memory">"{rec.memories[rec.memories.length - 1]}"</span>}
            </div>
            {rec.status === 'dead' && !lost && (
              <button className="btn" disabled={campaign.ore < p.reprint} onClick={() => onChange(reprint(campaign, id))}>
                Reprint ({p.reprint} ore)
              </button>
            )}
          </article>
        );
      })}
    </section>
  );
}

function MedBay({ campaign }) {
  const patients = Object.entries(campaign.roster).filter(([, r]) => r.status === 'medbay');
  if (!patients.length) return <p className="muted">The Med Bay is empty. Clones who end a mission corrupted rest here before they can deploy again.</p>;
  return (
    <section className="stack">
      {patients.map(([id, r]) => (
        <article key={id} className="panel person">
          <PersonSprite person={id} scale={3} />
          <div className="person__body">
            <b>{PEOPLE[id].name}</b>
            <span className="warn">Recovering: {r.medbay} mission(s)</span>
          </div>
        </article>
      ))}
    </section>
  );
}

function Comms({ campaign }) {
  const memories = Object.entries(campaign.roster).flatMap(([id, r]) => r.memories.map((m) => ({ id, m })));
  return (
    <section className="stack">
      <h2>Recovered fragments</h2>
      {campaign.fragments.length ? (
        campaign.fragments.map((f, i) => (
          <article key={i} className="panel">
            <b>{f.title}</b>
            <p>{f.text}</p>
          </article>
        ))
      ) : (
        <p className="muted">Nothing recovered yet.</p>
      )}
      <h2>Clone memories</h2>
      {memories.length ? (
        memories.map(({ id, m }, i) => (
          <p key={i} className="memory">
            <b>{PEOPLE[id].name}:</b> "{m}"
          </p>
        ))
      ) : (
        <p className="muted">No clone has died yet. They will remember when they do.</p>
      )}
    </section>
  );
}

function Planet({ campaign }) {
  return (
    <section className="stack">
      <h2>Planet's Memory</h2>
      <p className="muted">How the local life has changed in response to your squad.</p>
      {campaign.mutations.length ? (
        campaign.mutations.map((m) => (
          <article key={m} className="panel">
            <b className="warn">{MUTATIONS[m].name}</b>
            <p>{MUTATIONS[m].text}</p>
          </article>
        ))
      ) : (
        <p className="muted">Nothing unusual. Yet.</p>
      )}
    </section>
  );
}
