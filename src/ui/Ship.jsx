import { useState } from 'react';
import {
  afgUpgradeBlock,
  availableConversations,
  chooseInConversation,
  buyAfgUpgrade,
  buyCloneUpgrade,
  cloneUpgradeOptions,
  emergencyPrint,
  fuelCut,
  fuelFor,
  needsEmergencyPrint,
  nextSlotCost,
  quotaOnTrack,
  missionsInAct,
  readyPeople,
  reprint,
  reprintCost,
  standingText,
  upgradeInfo,
} from '../game/campaign.js';
import { AFG_UPGRADES, CLONE_SLOTS, GENERAL_UPGRADES } from '../game/data/upgrades.js';
import { CONVERSATIONS } from '../game/data/conversations/index.js';
import { ACTS } from '../game/data/acts.js';
import { ENEMIES } from '../game/data/enemies.js';
import Dialogue from './Dialogue.jsx';
import { ENEMY_GLYPHS, TIER_SHORT } from './glyphs.js';
import { Glyphs } from './icons.jsx';
import { MISSIONS } from '../game/data/missions/index.js';
import { MUTATIONS } from '../game/data/mutations.js';
import { CLASSES, PEOPLE } from '../game/data/people.js';
import { SKILLS } from '../game/engine/skills.js';
import { Icon } from './icons.jsx';
import SettingsSheet from './SettingsSheet.jsx';
import SpriteImg, { PersonSprite } from './SpriteImg.jsx';

const TABS = ['Bridge', 'Clones', 'Gene Lab', 'AFG Workshop', 'Med Bay', 'Comms', 'Codex', 'Memorial', 'Planet'];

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
  const [showSettings, setShowSettings] = useState(false);
  return (
    <div className="screen ship">
      <aside className="ship__nav">
        <h1>MCV Dhruva</h1>
        <StatusBar campaign={campaign} />
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t} className={`tab ${tab === t ? 'tab--active' : ''}`} onClick={() => setTab(t)}>
              {t}
              {t === 'Comms' && availableConversations(campaign).length > 0 && <span className="tab__new">●</span>}
            </button>
          ))}
        </nav>
        <div className="ship__menu">
          <button className="btn btn--small" onClick={() => setShowSettings(true)}>
            Settings
          </button>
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
      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}
      <main className="pane">
        {tab === 'Bridge' && <Bridge campaign={campaign} onChange={onChange} onPick={onPickMission} onActEnd={onActEnd} />}
        {tab === 'Clones' && <Clones campaign={campaign} onChange={onChange} />}
        {tab === 'Gene Lab' && <GeneLab campaign={campaign} onChange={onChange} />}
        {tab === 'AFG Workshop' && <Workshop campaign={campaign} onChange={onChange} />}
        {tab === 'Med Bay' && <MedBay campaign={campaign} />}
        {tab === 'Comms' && <Comms campaign={campaign} onChange={onChange} />}
        {tab === 'Codex' && <Codex campaign={campaign} />}
        {tab === 'Memorial' && <Memorial campaign={campaign} />}
        {tab === 'Planet' && <Planet campaign={campaign} />}
      </main>
    </div>
  );
}

// VEDA's read on the planet grows with the story: a curiosity, then a pattern, then a mind.
function planetLine(c) {
  const n = c.mutations.length;
  if (c.act <= 1) return 'Local fauna behaviour is changing. Unusual.';
  if (c.act === 2) return 'The changes follow your tactics. It is learning from you.';
  if (ACTS[c.act].final) return 'Everything it ever learned is waiting below.';
  return `It has learned ${n} of your tricks. None of this is random.`;
}

function Bridge({ campaign, onChange, onPick, onActEnd }) {
  const ready = readyPeople(campaign).length;
  if (campaign.actComplete) {
    return (
      <>
        <p>{campaign.campaignComplete ? 'The campaign is over.' : `Act ${campaign.act} is complete.`}</p>
        <button className="btn btn--primary" onClick={onActEnd}>
          {campaign.campaignComplete ? 'Read the ending' : `Read the Act ${campaign.act} ending`}
        </button>
      </>
    );
  }
  return (
    <>
      <p className="muted">
        {ACTS[campaign.act].final ? 'Finale' : `Act ${campaign.act}`} · {ACTS[campaign.act].title} · Mission {missionsInAct(campaign) + 1} of {ACTS[campaign.act].missions ?? 10}
        {campaign.available.length > 1 ? ' · Choose one. The other path closes.' : ''}
      </p>
      {campaign.planetNotes.length > 0 && <p className="note">VEDA: "{planetLine(campaign)}" (See Planet.)</p>}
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
                <button className="btn btn--small" disabled={campaign.ore < reprintCost(campaign, id)} onClick={() => onChange(reprint(campaign, id))}>
                  Reprint ({reprintCost(campaign, id)} ore)
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

// A buy button that asks once before spending ore.
function BuyButton({ cost, disabled, onBuy, label = 'Buy' }) {
  const [sure, setSure] = useState(false);
  if (sure) {
    return (
      <span className="buy">
        <button className="btn btn--small btn--primary" data-sfx="buy" onClick={() => (setSure(false), onBuy())}>
          Spend {cost} ore?
        </button>
        <button className="btn btn--small" onClick={() => setSure(false)}>
          No
        </button>
      </span>
    );
  }
  return (
    <button className="btn btn--small" disabled={disabled} onClick={() => setSure(true)}>
      {label} · {cost} ore
    </button>
  );
}

const upgradeIcon = (id) => GENERAL_UPGRADES[id]?.icon ?? 'bolt';

function GeneLab({ campaign, onChange }) {
  const people = Object.entries(campaign.roster).filter(([, r]) => r.status !== 'dead');
  return (
    <>
      <p className="muted">
        Each clone has {CLONE_SLOTS} upgrade slots: the first costs 3 ore, the second 4. Upgrades belong to that clone and are lost if it dies; its wreck refunds half of what you spent.
      </p>
      <div className="grid">
        {people.map(([id, rec]) => {
          const p = PEOPLE[id];
          const cost = nextSlotCost(campaign, id);
          const options = cloneUpgradeOptions(id).filter((u) => !rec.upgrades.includes(u));
          return (
            <article key={id} className="panel lab">
              <div className="person">
                <PersonSprite person={id} scale={2} />
                <div className="person__body">
                  <b>{p.name}</b>
                  <span className="muted">{CLASSES[p.classId].label}</span>
                  <span className="lab__slots">
                    {Array.from({ length: CLONE_SLOTS }, (_, k) => {
                      const owned = rec.upgrades[k];
                      return (
                        <span key={k} className={`slot ${owned ? 'slot--full' : ''}`} title={owned ? upgradeInfo(owned).text : 'Empty slot'}>
                          {owned ? (
                            <>
                              <Icon name={upgradeIcon(owned)} size={11} /> {upgradeInfo(owned).name}
                            </>
                          ) : (
                            'Empty'
                          )}
                        </span>
                      );
                    })}
                  </span>
                </div>
              </div>
              {cost !== null && (
                <ul className="lab__options">
                  {options.map((u) => (
                    <li key={u}>
                      <span>
                        <b>
                          <Icon name={upgradeIcon(u)} size={11} /> {upgradeInfo(u).name}
                        </b>
                        <span className="muted"> {upgradeInfo(u).text}</span>
                      </span>
                      <BuyButton cost={cost} disabled={campaign.ore < cost} onBuy={() => onChange(buyCloneUpgrade(campaign, id, u))} />
                    </li>
                  ))}
                </ul>
              )}
              {cost === null && <p className="ok">Both slots used.</p>}
            </article>
          );
        })}
      </div>
    </>
  );
}

function Workshop({ campaign, onChange }) {
  return (
    <>
      <p className="muted">AFG upgrades are permanent for the whole campaign.</p>
      <div className="grid">
        {Object.entries(AFG_UPGRADES).map(([id, u]) => {
          const block = afgUpgradeBlock(campaign, id);
          const owned = block === 'Owned';
          const locked = !owned && u.storyFlag && !campaign.flags[u.storyFlag];
          return (
            <article key={id} className={`panel workshop ${locked ? 'person--out' : ''}`}>
              <b>
                <Icon name={u.icon} size={12} className={owned ? 'sev-good' : locked ? 'sev-muted' : 'sev-protect'} /> {u.name}
              </b>
              <p>{u.text}</p>
              {owned ? (
                <p className="ok">
                  <Icon name="check" size={11} /> Installed
                </p>
              ) : locked ? (
                <p className="muted">{u.lockedText}</p>
              ) : (
                <span>
                  <BuyButton cost={u.cost} disabled={Boolean(block)} onBuy={() => onChange(buyAfgUpgrade(campaign, id))} />
                  {block && <span className="muted"> {block}</span>}
                </span>
              )}
            </article>
          );
        })}
      </div>
    </>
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

function Comms({ campaign, onChange }) {
  const [talking, setTalking] = useState(null);
  const memories = Object.entries(campaign.roster).flatMap(([id, r]) => r.memories.map((m) => ({ id, m })));
  const waiting = availableConversations(campaign);
  const heard = CONVERSATIONS.filter((cv) => (campaign.conversationsRead ?? []).includes(cv.id));
  return (
    <>
      <h2>Crew</h2>
      {waiting.length ? (
        <div className="grid">
          {waiting.map((cv) => (
            <article key={cv.id} className="panel">
              <b>
                <span className="tab__new">●</span> {cv.title}
              </b>
              <p className="muted">{cv.lines[0][0]} wants a word.</p>
              <button className="btn btn--primary" onClick={() => setTalking(cv)}>
                Talk ▸
              </button>
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">Nobody needs you right now.</p>
      )}
      {heard.length > 0 && <p className="muted">Already talked: {heard.map((cv) => cv.title).join(' · ')}</p>}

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

      {talking && (
        <div className="conversation">
          <Dialogue
            title={talking.title}
            lines={talking.lines}
            choices={talking.choices}
            onChoose={(k) => {
              onChange(chooseInConversation(campaign, talking.id, k));
              return talking.choices[k].reply;
            }}
            onDone={() => setTalking(null)}
            doneLabel="Back to the Comms deck"
          />
        </div>
      )}
    </>
  );
}

// The Codex only counts enemies from acts the squad has reached.
function Codex({ campaign }) {
  const seen = campaign.seenEnemies ?? [];
  const unknown = Object.keys(ENEMIES).filter((k) => (ENEMIES[k].act ?? 1) <= campaign.act && !seen.includes(k)).length;
  return (
    <>
      <h2>Codex: what lives here</h2>
      <p className="muted">Everything your squads have met on Kṣetra-4.{unknown ? ` ${unknown} more still unknown.` : ''}</p>
      {seen.length ? (
        <div className="grid">
          {seen.map((k) => {
            const def = ENEMIES[k];
            const g = ENEMY_GLYPHS[k] ?? { body: [] };
            return (
              <article key={k} className="panel person">
                <SpriteImg name={k === 'hollowed' ? 'scout' : k} hollow={k === 'hollowed'} scale={def.boss ? (k === 'canopy' ? 0.6 : 1.5) : 2} alt={def.name} />
                <div className="person__body">
                  <b>{def.name}</b>
                  <span className="muted">{TIER_SHORT[def.tier]}</span>
                  <Glyphs items={g.body} />
                  <span>{def.body}</span>
                  {def.power && <span className="power">{def.power}</span>}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="muted">Nothing met yet.</p>
      )}
    </>
  );
}

function Memorial({ campaign }) {
  const entries = [...(campaign.memorial ?? [])].reverse();
  return (
    <>
      <h2>Memorial</h2>
      <p className="muted">Every clone who didn't come back. They are printed again, and they remember.</p>
      {entries.length ? (
        <div className="grid">
          {entries.map((e, i) => (
            <article key={i} className="panel person">
              <PersonSprite person={e.person} scale={2} hollow={e.hollowed} />
              <div className="person__body">
                <b>{PEOPLE[e.person].name}</b>
                <span className="muted">
                  Mission {e.missionNumber} · {e.mission}
                </span>
                <span className={e.hollowed ? 'power' : 'warn'}>{e.hollowed ? 'Lost to the fog, turned Hollowed' : `Died: ${e.cause}`}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">No one yet.</p>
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
