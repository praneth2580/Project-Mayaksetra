import { useEffect, useState } from 'react';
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
  quotaExpected,
  quotaOnTrack,
  missionsInAct,
  readyPeople,
  reprint,
  reprintCost,
  setDifficulty,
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
import InstallSheet from './InstallSheet.jsx';
import SettingsSheet from './SettingsSheet.jsx';
import DifficultySheet from './DifficultySheet.jsx';
import { FeatsList } from './RecordsSheet.jsx';
import { DIFFICULTIES } from '../game/difficulty.js';
import { useInstall } from './useInstall.js';
import StoryPages from './StoryPages.jsx';
import { storyFor } from '../game/data/story.js';
import SpriteImg, { PersonSprite } from './SpriteImg.jsx';

// Five rooms, so the whole menu fits a landscape phone without scrolling.
// Upgrades and Records each hold a few pages, picked with a row of buttons at the top.
const ROOMS = [
  { id: 'Bridge', icon: 'turns' },
  { id: 'Crew', icon: 'heart' },
  { id: 'Upgrades', icon: 'wrench' },
  { id: 'Comms', icon: 'log' },
  { id: 'Records', icon: 'eye' },
];

const isLost = (c, id) => c.lostTemplates.includes(id);
const canReprintSomeone = (c) => Object.entries(c.roster).some(([id, r]) => r.status === 'dead' && !isLost(c, id) && c.ore >= reprintCost(c, id));

// What the Records room has that the player hasn't looked at yet.
function freshRecords(c) {
  const seen = c.recordsSeen ?? { mutations: 0, codex: 0 };
  return { mutations: Math.max(0, c.mutations.length - seen.mutations), codex: Math.max(0, (c.seenEnemies ?? []).length - seen.codex) };
}

// Rooms with something waiting for the player get a dot.
function needsAttention(c, room) {
  if (room === 'Crew') return needsEmergencyPrint(c) || canReprintSomeone(c);
  if (room === 'Comms') return availableConversations(c).length > 0;
  if (room === 'Records') {
    const f = freshRecords(c);
    return f.mutations + f.codex > 0;
  }
  return false;
}

// A row of buttons that switches between the pages of one room.
export function Pages({ pages, value, onPick, dots = {} }) {
  return (
    <div className="pages segmented">
      {pages.map((p) => (
        <button key={p} className={`btn btn--small ${value === p ? 'btn--primary' : ''}`} onClick={() => onPick(p)}>
          {p}
          {dots[p] && <span className="tab__new">●</span>}
        </button>
      ))}
    </div>
  );
}

// Ore, the Planet Wound and the quota, with a bar showing delivery against what's expected by now.
export function ShipStatus({ campaign }) {
  const { delivered, target } = campaign.quota;
  const strikes = campaign.strikes ?? 0;
  const tone = strikes >= 3 ? 'warn' : strikes > 0 || !quotaOnTrack(campaign) ? 'sev-severe' : 'ok';
  const pct = (n) => `${Math.min(100, (n / target) * 100)}%`;
  return (
    <div className="ship-status">
      <span className="ship-status__row" title="Ore">
        <Icon name="ore" size={12} className="sev-resource" />
        <span className="label">Ore</span>
        <b>{campaign.ore}</b>
      </span>
      <span className="ship-status__row" title="Planet Wound">
        <Icon name="diamond" size={12} className={campaign.wound >= 6 ? 'warn' : 'muted'} />
        <span className="label">Planet Wound</span>
        <b className={campaign.wound >= 6 ? 'warn' : ''}>{campaign.wound}</b>
      </span>
      {target > 0 && (
        <span className="ship-status__quota">
          <span className="ship-status__row" title="Consortium quota">
            <Icon name="check" size={12} className={tone} />
            <span className="label">Quota</span>
            <b className={tone}>
              {delivered}/{target}
            </b>
          </span>
          <span className="bar" title={`About ${quotaExpected(campaign)} expected by now`}>
            <span className={`bar__fill bar__fill--${tone}`} style={{ width: pct(delivered) }} />
            <i className="bar__mark" style={{ left: pct(quotaExpected(campaign)) }} />
          </span>
        </span>
      )}
    </div>
  );
}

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

// Landscape layout: ship name, status and rooms down the left, the room on the right.
export default function Ship({ campaign, onChange, onPickMission, onActEnd, onTitle, onReset }) {
  const [view, setView] = useState({ room: 'Bridge', page: null });
  const [menu, setMenu] = useState(false);
  const go = (room, page = null) => setView({ room, page });
  const { room, page } = view;
  return (
    <div className="screen ship">
      <aside className="ship__nav">
        <div className="ship__head">
          <h1>MCV Dhruva</h1>
          <button className="btn btn--small btn--icon" onClick={() => setMenu(true)} aria-label="Menu: settings, main menu, reset">
            <Icon name="gear" size={14} />
          </button>
        </div>
        <ShipStatus campaign={campaign} />
        <nav className="tabs">
          {ROOMS.map((r) => (
            <button key={r.id} className={`tab ${room === r.id ? 'tab--active' : ''}`} onClick={() => go(r.id)}>
              <Icon name={r.icon} size={14} />
              {r.id}
              {needsAttention(campaign, r.id) && <span className="tab__new">●</span>}
            </button>
          ))}
        </nav>
      </aside>
      {menu && <ShipMenu campaign={campaign} onChange={onChange} onClose={() => setMenu(false)} onTitle={onTitle} onReset={onReset} />}
      <main className="pane" key={`${room}-${page}`}>
        {room === 'Bridge' && <Bridge campaign={campaign} onChange={onChange} onPick={onPickMission} onActEnd={onActEnd} go={go} />}
        {room === 'Crew' && <Crew campaign={campaign} onChange={onChange} />}
        {room === 'Upgrades' && <Upgrades campaign={campaign} onChange={onChange} page={page} />}
        {room === 'Comms' && <Comms campaign={campaign} onChange={onChange} />}
        {room === 'Records' && <Records campaign={campaign} onChange={onChange} page={page} />}
      </main>
    </div>
  );
}

// Settings, the main menu and resetting, kept behind one button.
function ShipMenu({ campaign, onChange, onClose, onTitle, onReset }) {
  const [settings, setSettings] = useState(false);
  const [difficulty, setDifficultySheet] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const { installed, installOrExplain } = useInstall();
  if (settings) return <SettingsSheet onClose={onClose} />;
  if (installing) return <InstallSheet onClose={onClose} />;
  if (difficulty) {
    return (
      <DifficultySheet
        title="Difficulty"
        note="Takes effect from the next mission. This act's quota is recalculated."
        value={campaign.difficulty ?? 'normal'}
        onClose={onClose}
        onPick={(d) => {
          onChange(setDifficulty(campaign, d));
          onClose();
        }}
      />
    );
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel overlay__card" onClick={(e) => e.stopPropagation()}>
        <h2>Menu</h2>
        <button className="btn" onClick={() => setSettings(true)}>
          Settings
        </button>
        {campaign && (
          <button className="btn" onClick={() => setDifficultySheet(true)}>
            Difficulty: {(DIFFICULTIES[campaign.difficulty] ?? DIFFICULTIES.normal).name}
          </button>
        )}
        {!installed && (
          <button className="btn" onClick={async () => (await installOrExplain(() => setInstalling(true))) && onClose()}>
            Install app
          </button>
        )}
        <button className="btn" onClick={onTitle}>
          Main menu
        </button>
        {confirmReset ? (
          <button className="btn btn--danger" onClick={onReset}>
            Erase all progress? This can't be undone.
          </button>
        ) : (
          <button className="btn" onClick={() => setConfirmReset(true)}>
            Reset progress
          </button>
        )}
        <button className="btn btn--primary" onClick={onClose}>
          Back to the ship
        </button>
      </div>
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

function Bridge({ campaign, onChange, onPick, onActEnd, go }) {
  const ready = readyPeople(campaign).length;
  const waiting = availableConversations(campaign);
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
      {needsEmergencyPrint(campaign) && (
        <p className="note note--warn">
          No clones and no ore. The Consortium will print one on credit, adding the cost to your quota.{' '}
          <button className="btn btn--small" onClick={() => onChange(emergencyPrint(campaign))}>
            Accept
          </button>
        </p>
      )}
      {standingText(campaign.strikes) && <p className={`note ${fuelCut(campaign.strikes) ? 'note--warn' : 'note--severe'}`}>{standingText(campaign.strikes)}</p>}
      <div className="bridge">
        <div className="bridge__missions">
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
                  {ready ? 'Briefing ▸' : 'No clones ready: reprint in Crew'}
                </button>
              </article>
            );
          })}
        </div>
        <ShipReport campaign={campaign} waiting={waiting} go={go} />
      </div>
    </>
  );
}

// The bridge's side panel: who can deploy, how the quota stands, what the planet is doing,
// and who wants a word. Each line leads to the room that deals with it.
function ShipReport({ campaign, waiting, go }) {
  const roster = Object.entries(campaign.roster);
  const ready = roster.filter(([, r]) => r.status === 'ready').map(([id]) => id);
  const resting = roster.filter(([, r]) => r.status === 'medbay').length;
  const dead = roster.filter(([id, r]) => r.status === 'dead' && !isLost(campaign, id)).length;
  const { delivered, target } = campaign.quota;
  const fresh = freshRecords(campaign);
  return (
    <aside className="panel report">
      <button className="report__row" onClick={() => go('Crew')}>
        <span className="label">Squad</span>
        <span className="report__squad">
          {ready.slice(0, 8).map((id) => (
            <PersonSprite key={id} person={id} scale={1} />
          ))}
          {ready.length > 8 && <span className="muted">+{ready.length - 8}</span>}
        </span>
        <span className="muted">
          {ready.length} ready{resting ? ` · ${resting} resting` : ''}
          {dead ? <span className={canReprintSomeone(campaign) ? 'warn' : ''}> · {dead} to reprint</span> : null}
        </span>
      </button>
      {target > 0 && (
        <div className="report__row">
          <span className="label">Consortium</span>
          <span>
            Delivered {delivered} of {target} ore{quotaExpected(campaign) > 0 ? `, about ${quotaExpected(campaign)} expected by now.` : '. Nothing is expected yet.'}
          </span>
        </div>
      )}
      <button className="report__row" onClick={() => go('Records', fresh.mutations || !fresh.codex ? 'Planet' : 'Codex')}>
        <span className="label">Planet</span>
        <span>
          Wound {campaign.wound} · {campaign.mutations.length} trick{campaign.mutations.length === 1 ? '' : 's'} learned
          {fresh.mutations + fresh.codex > 0 && <span className="tab__new"> ● new</span>}
        </span>
        {campaign.planetNotes.length > 0 && <span className="note">VEDA: "{planetLine(campaign)}"</span>}
      </button>
      {waiting.length > 0 && (
        <button className="report__row report__row--call" onClick={() => go('Comms')}>
          <span className="label">Comms</span>
          <span>
            <span className="tab__new">●</span> {waiting.map((cv) => cv.lines[0][0]).join(', ')} {waiting.length > 1 ? 'want' : 'wants'} a word ▸
          </span>
        </button>
      )}
    </aside>
  );
}

// Order on the Crew deck: who can deploy, who is resting, who can be reprinted, who is gone for good.
const crewOrder = (c, id) => {
  const r = c.roster[id];
  return r.status === 'ready' ? 0 : r.status === 'medbay' ? 1 : isLost(c, id) ? 3 : 2;
};

export function Crew({ campaign, onChange }) {
  const ids = Object.keys(campaign.roster).sort((a, b) => crewOrder(campaign, a) - crewOrder(campaign, b));
  const count = (n) => ids.filter((id) => crewOrder(campaign, id) === n).length;
  return (
    <>
      <h2>Crew</h2>
      <p className="muted">
        {count(0)} ready · {count(1)} in the Med Bay · {count(2)} to reprint{count(3) ? ` · ${count(3)} template${count(3) === 1 ? '' : 's'} lost` : ''}. Clones who end a mission corrupted rest in the Med Bay before they can deploy again.
      </p>
      <div className="grid">
        {ids.map((id) => {
          const rec = campaign.roster[id];
          const p = PEOPLE[id];
          const lost = isLost(campaign, id);
          const cost = reprintCost(campaign, id);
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
                  {rec.status === 'medbay' && (
                    <span className="warn">
                      Med Bay: {rec.medbay} more mission{rec.medbay === 1 ? '' : 's'}
                    </span>
                  )}
                  {rec.status === 'dead' && <span className="warn">{lost ? 'Template lost' : 'Dead'}</span>}
                  {rec.deaths > 0 && <span className="muted"> · Died {rec.deaths}×</span>}
                </span>
                {rec.upgrades.length > 0 && (
                  <span className="lab__slots">
                    {rec.upgrades.map((u) => (
                      <span key={u} className="slot slot--full">
                        <Icon name={upgradeIcon(u)} size={11} /> {upgradeInfo(u).name}
                      </span>
                    ))}
                  </span>
                )}
                {rec.memories.length > 0 && <span className="memory">"{rec.memories[rec.memories.length - 1]}"</span>}
                {rec.status === 'dead' && !lost && (
                  <BuyButton cost={cost} disabled={campaign.ore < cost} label="Reprint" onBuy={() => onChange(reprint(campaign, id))} />
                )}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

export function Upgrades({ campaign, onChange, page }) {
  const [tab, setTab] = useState(page ?? 'Clones');
  return (
    <>
      <Pages pages={['Clones', 'AFG']} value={tab} onPick={setTab} />
      {tab === 'Clones' ? <GeneLab campaign={campaign} onChange={onChange} /> : <Workshop campaign={campaign} onChange={onChange} />}
    </>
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

// Pick a clone along the top, then shop for that clone below.
function GeneLab({ campaign, onChange }) {
  const people = Object.entries(campaign.roster).filter(([, r]) => r.status !== 'dead');
  const [pick, setPick] = useState(people[0]?.[0]);
  const chosen = people.filter(([id]) => id === pick);
  return (
    <>
      <p className="muted">
        Each clone has {CLONE_SLOTS} upgrade slots: the first costs 3 ore, the second 4. Upgrades belong to that clone and are lost if it dies; its wreck refunds half of what you spent.
      </p>
      <div className="picker">
        {people.map(([id, rec]) => (
          <button key={id} className={`picker__item ${id === pick ? 'picker__item--on' : ''}`} onClick={() => setPick(id)}>
            <PersonSprite person={id} scale={1} />
            <span>{PEOPLE[id].name.split(' ')[0]}</span>
            <span className="picker__slots">
              {Array.from({ length: CLONE_SLOTS }, (_, k) => (
                <i key={k} className={rec.upgrades[k] ? 'on' : ''} />
              ))}
            </span>
          </button>
        ))}
      </div>
      <div className="grid grid--one">
        {chosen.map(([id, rec]) => {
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
      <p className="muted">AFG upgrades are permanent for the whole {campaign.mode === 'endless' ? 'run' : 'campaign'}.</p>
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

// Codex, Planet and Memorial. Opening the room marks its new entries as seen;
// they stay marked "New" until the player leaves.
function Records({ campaign, onChange, page }) {
  const [fresh] = useState(() => freshRecords(campaign));
  const [tab, setTab] = useState(page ?? (fresh.mutations ? 'Planet' : 'Codex'));
  useEffect(() => {
    if (fresh.mutations + fresh.codex > 0) onChange({ ...campaign, recordsSeen: { mutations: campaign.mutations.length, codex: (campaign.seenEnemies ?? []).length } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <Pages pages={['Codex', 'Planet', 'Memorial', 'Story', 'Feats']} value={tab} onPick={setTab} dots={{ Codex: fresh.codex > 0, Planet: fresh.mutations > 0 }} />
      {tab === 'Codex' && <Codex campaign={campaign} fresh={fresh.codex} />}
      {tab === 'Planet' && <Planet campaign={campaign} fresh={fresh.mutations} />}
      {tab === 'Memorial' && <Memorial campaign={campaign} />}
      {tab === 'Story' && <StoryArchive campaign={campaign} />}
      {tab === 'Feats' && (
        <>
          <h2>Feats</h2>
          <FeatsList />
        </>
      )}
    </>
  );
}

const NewChip = () => <span className="chip chip--new">New</span>;

// The Codex only counts enemies from acts the squad has reached.
function Codex({ campaign, fresh = 0 }) {
  const seen = campaign.seenEnemies ?? [];
  const unknown = Object.keys(ENEMIES).filter((k) => (ENEMIES[k].act ?? 1) <= campaign.act && !seen.includes(k)).length;
  return (
    <>
      <h2>Codex: what lives here</h2>
      <p className="muted">Everything your squads have met on Kṣetra-4, newest first.{unknown ? ` ${unknown} more still unknown.` : ''}</p>
      {seen.length ? (
        <div className="grid">
          {[...seen].reverse().map((k, i) => {
            const def = ENEMIES[k];
            const g = ENEMY_GLYPHS[k] ?? { body: [] };
            return (
              <article key={k} className="panel person">
                <SpriteImg name={k === 'hollowed' ? 'scout' : k} hollow={k === 'hollowed'} scale={def.boss ? (k === 'canopy' ? 0.6 : 1.5) : 2} alt={def.name} />
                <div className="person__body">
                  <b>
                    {def.name} {i < fresh && <NewChip />}
                  </b>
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

// Every story scene seen so far, to watch again.
function StoryArchive({ campaign }) {
  const [playing, setPlaying] = useState(null);
  const scenes = (campaign.storySeen ?? []).map((key) => [key, storyFor(key, campaign)]).filter(([key, s]) => s && !key.startsWith('log:'));
  return (
    <>
      <h2>Story so far</h2>
      <p className="muted">Every scene you have seen, in order. Tap one to watch it again.</p>
      {scenes.length ? (
        <div className="grid">
          {scenes.map(([key, s], i) => (
            <button key={key} className="panel story-entry" onClick={() => setPlaying(key)}>
              <span className="muted">{i + 1}</span>
              <b>{s.title}</b>
              <span className="muted">{s.panels.length} panels ▸</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="muted">Nothing yet.</p>
      )}
      {playing && (
        <div className="story-overlay">
          <StoryPages story={storyFor(playing, campaign)} onDone={() => setPlaying(null)} />
        </div>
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

export function Planet({ campaign, fresh = 0 }) {
  const list = campaign.mutations;
  return (
    <>
      <h2>Planet's Memory</h2>
      <p className="muted">How the local life has changed in response to your squad. Newest first.</p>
      {campaign.planetNotes.length > 0 && <p className="note">VEDA: "{planetLine(campaign)}"</p>}
      {list.length ? (
        <div className="grid">
          {[...list].reverse().map((m, i) => (
            <article key={m} className="panel">
              <b className="warn">
                {MUTATIONS[m].name} {i < fresh && <NewChip />}
              </b>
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
