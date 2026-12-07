import { useEffect, useMemo, useRef, useState } from 'react';
import { setMusic } from './audio/music.js';
import { finishMission, fuelFor, readyPeople, reprintCost, startMission } from './game/campaign.js';
import { DIFFICULTIES } from './game/difficulty.js';
import { featById, featsFor } from './game/data/feats.js';
import { MUTATIONS } from './game/data/mutations.js';
import { afterWave, createRun, restRun, waveInfo, waveMission, WAVES_PER_BIOME } from './game/endless.js';
import { earnFeats, loadRecords, updateRecords } from './records.js';
import { loadEndless, loadEndlessSession, saveEndless, saveEndlessSession, setResumePoint } from './save.js';
import { FeatBadge } from './ui/CampaignSummary.jsx';
import Debrief from './ui/Debrief.jsx';
import DifficultySheet from './ui/DifficultySheet.jsx';
import Dialogue from './ui/Dialogue.jsx';
import { Icon } from './ui/icons.jsx';
import MissionScreen from './ui/MissionScreen.jsx';
import SettingsSheet from './ui/SettingsSheet.jsx';
import { Crew, Planet, ShipStatus, Upgrades } from './ui/Ship.jsx';
import SquadSelect from './ui/SquadSelect.jsx';

const ROOMS = [
  { id: 'Wave', icon: 'turns' },
  { id: 'Crew', icon: 'heart' },
  { id: 'Upgrades', icon: 'wrench' },
  { id: 'Planet', icon: 'eye' },
];

const bestFor = (difficulty) => loadRecords().endlessBest[difficulty] ?? 0;

// Endless mode (src/game/endless.js): a run of waves between the camp, the squad
// screen, the mission and its debrief, until the squad falls. Saved apart from the campaign.
export default function Endless({ start, onTitle }) {
  const [run, setRun] = useState(() => (start.resume ? loadEndless() : null));
  const [screen, setScreen] = useState('boot');
  const [state, setState] = useState(null);
  const [report, setReport] = useState(null);
  const [room, setRoom] = useState('Wave');
  const [menu, setMenu] = useState(false);
  const [picking, setPicking] = useState(false);
  // A wave's mission is rebuilt from the run's seed and wave number (it holds functions, so it isn't saved).
  const mission = useMemo(() => (run && !run.over ? waveMission(run) : null), [run?.seed, run?.wave, run?.over]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (run) saveEndless(run);
  }, [run]);

  useEffect(() => {
    if (screen !== 'mission') setMusic('ship');
    if (screen !== 'boot') setResumePoint('endless');
  }, [screen]);

  // Pick up where the run left off, or start a new one.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const session = start.resume ? loadEndlessSession() : null;
    if (!run) return newRun(start.difficulty ?? 'normal');
    if (session?.screen === 'mission' && session.state) {
      setState(session.state);
      setScreen('mission');
    } else if (session?.screen === 'debrief' && session.report) {
      setReport(session.report);
      setScreen('debrief');
    } else {
      setScreen(run.over ? 'over' : 'camp');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The browser's Back button steps back inside the run instead of leaving the page.
  const back = useRef(null);
  back.current = () => {
    if (screen === 'squad') setScreen('briefing');
    else if (screen === 'briefing') setScreen('camp');
  };
  useEffect(() => {
    const guard = () => window.history.pushState({ mayaksetra: true }, '');
    guard();
    const onPop = () => {
      guard();
      back.current?.();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function newRun(difficulty) {
    const r = createRun(loadRecords().templates, difficulty);
    saveEndlessSession(null);
    setRun(r);
    setRoom('Wave');
    setScreen('camp');
  }

  function leave() {
    saveEndless(null);
    saveEndlessSession(null);
    onTitle();
  }

  function launch(squad) {
    const s = startMission(run, mission.id, squad, mission);
    setState(s);
    saveEndlessSession({ screen: 'mission', state: s });
    setScreen('mission');
  }

  function updateMission(s) {
    setState(s);
    saveEndlessSession({ screen: 'mission', state: s });
  }

  // The wave is over: the campaign's rules settle the roster and ore, then the run moves on.
  function finish(s) {
    const res = finishMission(run, mission.id, s, mission);
    const lost = res.report.result.squadLost;
    const { run: next, learned } = afterWave(res.campaign, lost);
    const feats = earnFeats([...featsFor({ event: 'mission', c: next, report: res.report, s }), ...(lost ? [] : featsFor({ event: 'wave', c: next, wave: next.cleared }))]);
    const difficulty = next.difficulty ?? 'normal';
    if (next.cleared > bestFor(difficulty)) updateRecords((r) => ({ ...r, endlessBest: { ...r.endlessBest, [difficulty]: next.cleared } }));
    const text = [...res.report.outcome.text];
    if (learned) text.push(`VEDA: "Planet's Memory updated. ${MUTATIONS[learned].name}: ${MUTATIONS[learned].text}"`);
    const rep = { ...res.report, outcome: { ...res.report.outcome, text }, feats, wave: run.wave };
    setRun(next);
    setReport(rep);
    saveEndlessSession({ screen: 'debrief', report: rep });
    setScreen('debrief');
  }

  function afterDebrief() {
    saveEndlessSession(null);
    setRoom('Wave');
    setScreen(run.over ? 'over' : 'camp');
  }

  if (screen === 'boot' || !run) return null;
  if (screen === 'mission') {
    return <MissionScreen key={`wave-${run.wave}`} mission={mission} state={state} onChange={updateMission} onFinish={finish} />;
  }
  if (screen === 'debrief') {
    return <Debrief campaign={run} report={report} onDeliver={afterDebrief} endless continueLabel={run.over ? 'See how far you got' : 'Back to camp'} />;
  }
  if (screen === 'briefing') {
    return <Dialogue key={run.wave} title={mission.title} subtitle={`Wave ${run.wave} · ${mission.location} · ${mission.type}`} lines={mission.briefing} onDone={() => setScreen('squad')} doneLabel="Choose squad" />;
  }
  if (screen === 'squad') {
    return <SquadSelect campaign={run} mission={mission} onLaunch={launch} onBack={() => setScreen('camp')} />;
  }
  if (screen === 'over') {
    return (
      <>
        <RunOver run={run} onNew={() => setPicking(true)} onTitle={leave} />
        {picking && <DifficultySheet title="New run: choose a difficulty" value={run.difficulty} onClose={() => setPicking(false)} onPick={(d) => (setPicking(false), newRun(d))} />}
      </>
    );
  }

  return (
    <div className="screen ship">
      <aside className="ship__nav">
        <div className="ship__head">
          <h1>The Dreaming</h1>
          <button className="btn btn--small btn--icon" onClick={() => setMenu(true)} aria-label="Menu: settings, main menu, end run">
            <Icon name="gear" size={14} />
          </button>
        </div>
        <ShipStatus campaign={run} />
        <nav className="tabs">
          {ROOMS.map((r) => (
            <button key={r.id} className={`tab ${room === r.id ? 'tab--active' : ''}`} onClick={() => setRoom(r.id)}>
              <Icon name={r.icon} size={14} />
              {r.id}
            </button>
          ))}
        </nav>
      </aside>
      {menu && <RunMenu onClose={() => setMenu(false)} onTitle={onTitle} onEnd={() => (setMenu(false), setRun({ ...run, over: true, quit: true }), setScreen('over'))} />}
      <main className="pane" key={room}>
        {room === 'Wave' && <Wave run={run} mission={mission} onChange={setRun} onBrief={() => setScreen('briefing')} onEnd={() => (setRun({ ...run, over: true, quit: true }), setScreen('over'))} />}
        {room === 'Crew' && <Crew campaign={run} onChange={setRun} />}
        {room === 'Upgrades' && <Upgrades campaign={run} onChange={setRun} />}
        {room === 'Planet' && <Planet campaign={run} />}
      </main>
    </div>
  );
}

// The next wave, and what to do when nobody can go.
function Wave({ run, mission, onChange, onBrief, onEnd }) {
  const info = waveInfo(run.wave);
  const ready = readyPeople(run).length;
  const resting = Object.values(run.roster).some((r) => r.status === 'medbay');
  const canReprint = Object.entries(run.roster).some(([id, r]) => r.status === 'dead' && run.ore >= reprintCost(run, id));
  const toBoss = WAVES_PER_BIOME - 1 - ((run.wave - 1) % WAVES_PER_BIOME);
  const d = DIFFICULTIES[run.difficulty] ?? DIFFICULTIES.normal;
  return (
    <>
      <p className="muted">
        Endless · {d.name} · Wave {run.wave} · {info.biomeName}
        {info.lap > 0 ? ` · Dream depth ${info.lap + 1}` : ''}
      </p>
      <div className="bridge">
        <div className="bridge__missions">
          <article className="panel mission-card">
            <div>
              <span className="chip">{mission.type}</span>
              {info.boss && <span className="chip chip--danger">Boss</span>}
              {mission.echoOf && <span className="chip chip--crew">Echo</span>}
            </div>
            <h2>{mission.title}</h2>
            <p className="muted">{mission.location}</p>
            <p>{mission.pitch}</p>
            <p className="muted">
              Fuel supplied: {fuelFor(run, mission.id, mission)} turns · Evac on turn {mission.endTurn}
            </p>
            {ready ? (
              <button className="btn btn--primary" onClick={onBrief}>
                Briefing ▸
              </button>
            ) : resting ? (
              <button className="btn btn--primary" onClick={() => onChange(restRun(run))}>
                Nobody ready: rest the squad a wave
              </button>
            ) : canReprint ? (
              <p className="warn">Nobody ready: reprint someone in Crew.</p>
            ) : (
              <button className="btn btn--danger" onClick={onEnd}>
                Nobody left to send: end the run
              </button>
            )}
          </article>
        </div>
        <aside className="panel report">
          <div className="report__row">
            <span className="label">This run</span>
            <span>
              {run.cleared} wave{run.cleared === 1 ? '' : 's'} cleared · best on {d.name}: {Math.max(bestFor(run.difficulty), run.cleared)}
            </span>
          </div>
          <div className="report__row">
            <span className="label">Ahead</span>
            <span>{info.boss ? 'This wave is a boss.' : `The ${info.biomeName} boss comes in ${toBoss} wave${toBoss === 1 ? '' : 's'}.`} Every lap of the four biomes, everything gets tougher.</span>
          </div>
          <div className="report__row">
            <span className="label">Planet</span>
            <span>
              {run.mutations.length} trick{run.mutations.length === 1 ? '' : 's'} learned. It learns another every 3 waves.
            </span>
          </div>
          <p className="muted">The run ends when a squad is lost. Clones who die can be reprinted with ore, as on the Dhruva.</p>
        </aside>
      </div>
    </>
  );
}

function RunMenu({ onClose, onTitle, onEnd }) {
  const [settings, setSettings] = useState(false);
  const [confirm, setConfirm] = useState(false);
  if (settings) return <SettingsSheet onClose={onClose} />;
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel overlay__card" onClick={(e) => e.stopPropagation()}>
        <h2>Menu</h2>
        <button className="btn" onClick={() => setSettings(true)}>
          Settings
        </button>
        <button className="btn" onClick={onTitle}>
          Main menu (the run is saved)
        </button>
        {confirm ? (
          <button className="btn btn--danger" onClick={onEnd}>
            End this run now?
          </button>
        ) : (
          <button className="btn" onClick={() => setConfirm(true)}>
            End run
          </button>
        )}
        <button className="btn btn--primary" onClick={onClose}>
          Back to camp
        </button>
      </div>
    </div>
  );
}

// The run is over: how far it got.
function RunOver({ run, onNew, onTitle }) {
  const d = DIFFICULTIES[run.difficulty] ?? DIFFICULTIES.normal;
  const best = bestFor(run.difficulty);
  const deaths = Object.values(run.roster).reduce((n, r) => n + (r.deaths ?? 0), 0);
  const feats = Object.entries(loadRecords().feats)
    .filter(([id]) => id.startsWith('wave'))
    .map(([id]) => featById[id])
    .filter(Boolean);
  return (
    <div className="screen">
      <header className="topbar">
        <div>
          <p className="muted">Endless · {d.name}</p>
          <h1>{run.quit ? `You wake before wave ${run.wave}` : `The dream ends at wave ${run.wave}`}</h1>
        </div>
        <div className="topbar__actions">
          <button className="btn" onClick={onTitle}>
            Main menu
          </button>
          <button className="btn btn--primary" onClick={onNew}>
            New run
          </button>
        </div>
      </header>
      <main className="pane">
        <div className="grid">
          <article className="panel summary__head">
            <p className="muted">Waves cleared</p>
            <h2>{run.cleared}</h2>
            <p className={run.cleared >= best ? 'ok' : 'muted'}>{run.cleared >= best && run.cleared > 0 ? `A new best on ${d.name}.` : `Best on ${d.name}: ${best}.`}</p>
          </article>
          <article className="panel">
            <b>The run in numbers</b>
            <div className="summary__stats">
              {[
                ['Turns played', run.stats.turns ?? 0],
                ['Enemies destroyed', run.stats.kills ?? 0],
                ['Bosses brought down', run.stats.bossKills?.length ?? 0],
                ['Ore mined', run.stats.oreMined ?? 0],
                ['Clone deaths', deaths],
                ['Tricks it learned', run.mutations.length],
              ].map(([label, v]) => (
                <span key={label} className="summary__stat">
                  <b>{v}</b>
                  <span className="muted">{label}</span>
                </span>
              ))}
            </div>
          </article>
          {feats.length > 0 && (
            <article className="panel">
              <b>Endless feats</b>
              <div className="feats feats--small">
                {feats.map((f) => (
                  <FeatBadge key={f.id} feat={f} earned />
                ))}
              </div>
            </article>
          )}
        </div>
      </main>
    </div>
  );
}
