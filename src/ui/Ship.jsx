import { useState } from 'react';
import { emergencyPrint, fuelCut, fuelFor, needsEmergencyPrint, quotaOnTrack, readyPeople, reprint, standingText } from '../game/campaign.js';
import { MISSIONS } from '../game/data/missions/act1.js';
import { MUTATIONS } from '../game/data/mutations.js';
import { CLASSES, PEOPLE } from '../game/data/people.js';
import { SKILLS } from '../game/engine/skills.js';
import { PersonSprite } from './SpriteImg.jsx';

const TABS = ['Bridge', 'Clones', 'Med Bay', 'Comms', 'Planet'];

export function StatusBar({ campaign }) {
  const strikes = campaign.strikes ?? 0;
  const quotaClass = strikes >= 3 ? 'warn' : strikes > 0 || !quotaOnTrack(campaign) ? 'sev-severe' : 'ok';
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
        <b className={quotaClass}>
          {campaign.quota.delivered}/{campaign.quota.target}
        </b>
      </span>
    </div>
  );
}

// Landscape layout: ship name, status and room tabs down the left, the room on the right.
export default function Ship({ campaign, onChange, onPickMission, onActEnd, onTitle, onReset }) {
  const [tab, setTab] = useState('Bridge');
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <div className="screen ship">
      <aside className="ship__nav">
        <h1>MCV Dhruva</h1>
        <StatusBar campaign={campaign} />
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t} className={`tab ${tab === t ? 'tab--active' : ''}`} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </nav>
        <div className="ship__menu">
          <button className="btn btn--small" onClick={onTitle}>
            Main menu
          </button>
          {confirmReset ? (
            <button className="btn btn--small btn--danger" onClick={onReset}>
              Erase all progress?
            </button>
          ) : (
            <button className="btn btn--small" onClick={() => setConfirmReset(true)}>
              Reset progress
            </button>
          )}
        </div>
      </aside>
      <main className="pane">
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
  const ready = readyPeople(campaign).length;
  if (campaign.actComplete) {
    return (
      <>
        <p>Act 1 is complete. The Overgrowth awaits in Act 2, coming soon.</p>
        <button className="btn btn--primary" onClick={onActEnd}>
          Read the Act 1 ending
        </button>
      </>
    );
  }
  return (
    <>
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
      {standingText(campaign.strikes) && <p className={`note ${fuelCut(campaign.strikes) ? 'note--warn' : 'note--severe'}`}>{standingText(campaign.strikes)}</p>}
      <div className="grid">
        {campaign.available.map((id) => {
          const m = MISSIONS[id];
          return (
            <article key={id} className="panel mission-card">
              <div>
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
      </div>
    </>
  );
}

function Clones({ campaign, onChange }) {
  return (
    <div className="grid">
      {Object.entries(campaign.roster).map(([id, rec]) => {
        const p = PEOPLE[id];
        const lost = campaign.lostTemplates.includes(id);
        return (
          <article key={id} className={`panel person ${rec.status !== 'ready' ? 'person--out' : ''}`}>
            <PersonSprite person={id} scale={2} />
            <div className="person__body">
              <b>{p.name}</b>
              <span className="muted">
                {CLASSES[p.classId].label} · {p.title}
              </span>
              <span className="muted">
                ♥{p.hp} · Move {p.move} · {p.skills.map((s) => SKILLS[s].name).join(', ')}
              </span>
              <span>
                {rec.status === 'ready' && <span className="ok">Ready</span>}
                {rec.status === 'medbay' && <span className="warn">Med Bay: {rec.medbay} mission(s)</span>}
                {rec.status === 'dead' && <span className="warn">{lost ? 'Template lost' : 'Dead'}</span>}
                {rec.deaths > 0 && <span className="muted"> · Died {rec.deaths}×</span>}
              </span>
              {rec.memories.length > 0 && <span className="memory">"{rec.memories[rec.memories.length - 1]}"</span>}
              {rec.status === 'dead' && !lost && (
                <button className="btn btn--small" disabled={campaign.ore < p.reprint} onClick={() => onChange(reprint(campaign, id))}>
                  Reprint ({p.reprint} ore)
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function MedBay({ campaign }) {
  const patients = Object.entries(campaign.roster).filter(([, r]) => r.status === 'medbay');
  if (!patients.length) return <p className="muted">The Med Bay is empty. Clones who end a mission corrupted rest here before they can deploy again.</p>;
  return (
    <div className="grid">
      {patients.map(([id, r]) => (
        <article key={id} className="panel person">
          <PersonSprite person={id} scale={2} />
          <div className="person__body">
            <b>{PEOPLE[id].name}</b>
            <span className="warn">Recovering: {r.medbay} mission(s)</span>
          </div>
        </article>
      ))}
    </div>
  );
}

function Comms({ campaign }) {
  const memories = Object.entries(campaign.roster).flatMap(([id, r]) => r.memories.map((m) => ({ id, m })));
  return (
    <>
      <h2>Recovered fragments</h2>
      {campaign.fragments.length ? (
        <div className="grid">
          {campaign.fragments.map((f, i) => (
            <article key={i} className="panel">
              <b>{f.title}</b>
              <p>{f.text}</p>
            </article>
          ))}
        </div>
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
    </>
  );
}

function Planet({ campaign }) {
  return (
    <>
      <h2>Planet's Memory</h2>
      <p className="muted">How the local life has changed in response to your squad.</p>
      {campaign.mutations.length ? (
        <div className="grid">
          {campaign.mutations.map((m) => (
            <article key={m} className="panel">
              <b className="warn">{MUTATIONS[m].name}</b>
              <p>{MUTATIONS[m].text}</p>
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">Nothing unusual. Yet.</p>
      )}
    </>
  );
}
