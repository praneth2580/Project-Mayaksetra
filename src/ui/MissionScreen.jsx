import { useEffect, useMemo, useRef, useState } from 'react';
import { RESOLUTION_STEP_MS } from '../game/constants.js';
import { ENEMIES, OBJECTS } from '../game/data/enemies.js';
import { MUTATIONS } from '../game/data/mutations.js';
import { CLASSES, PEOPLE } from '../game/data/people.js';
import { TERRAIN } from '../game/data/terrain.js';
import { afgTargets, applyAction, moveTargets, previewAction, skillTargets } from '../game/engine/actions.js';
import { afgOf, inField, nameOf, unitAt } from '../game/engine/core.js';
import { intentEffect } from '../game/engine/intents.js';
import { SKILLS, skillsFor } from '../game/engine/skills.js';
import { endTurn, objectiveProgress } from '../game/engine/turn.js';
import BoardCanvas from './BoardCanvas.jsx';
import { ENEMY_GLYPHS, SHIFT, SKILL_GLYPHS, TERRAIN_GLYPHS, TIER_SHORT } from './glyphs.js';
import HoldButton from './HoldButton.jsx';
import { Glyphs, Icon, Pips } from './icons.jsx';
import SpriteImg, { PersonSprite } from './SpriteImg.jsx';

const SHIFT_TEXT = {
  collapse: 'Collapse: becomes a chasm. Whatever stands here falls.',
  upheaval: 'Upheaval: rock erupts and pushes the occupant 1 tile.',
  corrode: 'Corrode: becomes sludge, 1 damage to the occupant.',
  warp: 'Warp: swaps whatever stands on the two linked tiles.',
  mend: 'Mend: becomes plain ground.',
};
const TIER_TEXT = {
  low: 'Low tier: dodges shifts unless Disoriented this turn.',
  mid: 'Mid tier: always dodges shifts.',
  machine: 'Machine: never dodges shifts.',
  boss: 'Boss: always dodges shifts.',
};
const BOARD_INSET = { top: 44, bottom: 0 }; // room for the HUD strip

const samePos = (a, b) => a && b && a.col === b.col && a.row === b.row;
const isDone = (u) => u.moved && u.acted;
const CORRUPTION_STAGE = ['', 'Touched', 'Touched', 'Drifted: gained a fog power', 'Hollowed'];

// Full written details for the press-and-hold popover.
function cloneDetails(u, state) {
  const p = PEOPLE[u.person];
  const status = [u.moved ? 'has moved' : `can move ${u.move}`, u.acted ? 'has acted' : 'can act'];
  if (!inField(state, u)) status.push('in the fog');
  if (u.shielded) status.push('shielded');
  if (u.braced) status.push('braced');
  return {
    title: p.name,
    lines: [
      `${CLASSES[p.classId].label} · ${p.title}`,
      `Health ${u.hp} of ${u.maxHp} · ${status.join(' · ')}`,
      ...(u.corruption ? [`Corruption ${u.corruption}/4 · ${CORRUPTION_STAGE[u.corruption]}`] : []),
      ...skillsFor(u).filter((id) => !SKILLS[id].universal).map((id) => `${SKILLS[id].name}: ${SKILLS[id].text}`),
    ],
  };
}

// Landscape layout: squad rail on the left, the zoomable board in the middle,
// the selected clone's skills and the turn buttons on the right.
export default function MissionScreen({ mission, state, onChange, onFinish }) {
  const [selectedUid, setSelectedUid] = useState(() => state.units.find((u) => u.side === 'clone')?.uid ?? null);
  const [mode, setMode] = useState(null); // null | 'afg' | skill id
  const [pending, setPending] = useState(null);
  const [inspect, setInspect] = useState(null);
  const [hover, setHover] = useState(null);
  const [undo, setUndo] = useState([]);
  const [playback, setPlayback] = useState(null); // { frames, i }
  const [showLog, setShowLog] = useState(false);
  const [showThreats, setShowThreats] = useState(false);
  const [details, setDetails] = useState(null); // press-and-hold popover
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const shown = playback ? playback.frames[playback.i].state : state;
  const selected = shown.units.find((u) => u.uid === selectedUid && u.side === 'clone');
  const busy = Boolean(playback) || state.phase !== 'player';

  const moves = useMemo(() => (!busy && selected && !mode ? moveTargets(state, selected) : null), [state, selected, mode, busy]);
  const skillTiles = useMemo(() => (!busy && selected && mode && mode !== 'afg' ? skillTargets(state, selected, mode) : []), [state, selected, mode, busy]);
  const afgTiles = useMemo(() => (!busy && mode === 'afg' ? afgTargets(state) : []), [state, mode, busy]);
  const preview = useMemo(() => {
    if (!pending || !selected || !mode || mode === 'afg') return null;
    return previewAction(state, { type: 'skill', uid: selected.uid, skill: mode, target: pending });
  }, [pending, selected, mode, state]);

  const view = useMemo(
    () => ({
      moveTargets: moves,
      skillTargets: skillTiles,
      afgTargets: afgTiles,
      selectedPos: selected ? { col: selected.col, row: selected.row } : null,
      hover,
      inspect,
      pending,
      showThreats,
      preview,
      done: new Set(shown.units.filter((u) => u.side === 'clone' && isDone(u)).map((u) => u.uid)),
    }),
    [moves, skillTiles, afgTiles, selected, hover, inspect, pending, showThreats, preview, shown],
  );

  function commit(next, { undoable }) {
    if (!next) return;
    setUndo(undoable ? [...undo, state] : []);
    setPending(null);
    // When a clone has finished, move on to the next one that hasn't.
    const me = next.units.find((u) => u.uid === selectedUid && u.side === 'clone');
    if (!me || isDone(me)) {
      const nextClone = next.units.find((u) => u.side === 'clone' && !isDone(u));
      if (nextClone) setSelectedUid(nextClone.uid);
    }
    onChange(next);
  }

  function selectClone(uid) {
    setSelectedUid(uid);
    setMode(null);
    setPending(null);
  }

  function handleTap(tile) {
    if (busy) return;
    setInspect(tile);

    if (mode === 'afg') {
      if (afgTiles.some((t) => samePos(t, tile))) commit(applyAction(state, { type: 'afg', to: tile }), { undoable: true });
      setMode(null);
      return;
    }
    if (mode) {
      if (skillTiles.some((t) => samePos(t, tile))) {
        if (samePos(pending, tile)) confirmSkill();
        else setPending(tile);
        return;
      }
      setMode(null);
      setPending(null);
    }

    const unit = unitAt(state, tile);
    if (unit?.side === 'clone') {
      selectClone(unit.uid);
      return;
    }
    if (unit?.side === 'afg') {
      if (afgTargets(state).length) setMode('afg');
      return;
    }
    if (selected && moves?.has(tile.row * state.w + tile.col)) {
      commit(applyAction(state, { type: 'move', uid: selected.uid, to: tile }), { undoable: true });
    }
  }

  function confirmSkill() {
    if (!pending || !selected) return;
    commit(applyAction(state, { type: 'skill', uid: selected.uid, skill: mode, target: pending }), { undoable: false });
    setMode(null);
  }

  function chooseSkill(id) {
    if (mode === id) {
      setMode(null);
      setPending(null);
      return;
    }
    setMode(id);
    setPending(null);
    const targets = skillTargets(state, selected, id);
    // Self-targeted skills (Brace, Shockwave, Mine) jump straight to the preview.
    if (targets.length === 1 && samePos(targets[0], selected)) setPending(targets[0]);
  }

  function doUndo() {
    if (!undo.length) return;
    onChange(undo[undo.length - 1]);
    setUndo(undo.slice(0, -1));
    setMode(null);
    setPending(null);
  }

  function doEndTurn() {
    if (busy) return;
    setMode(null);
    setPending(null);
    setUndo([]);
    setInspect(null);
    const frames = endTurn(structuredClone(state));
    const play = (i) => {
      setPlayback({ frames, i });
      if (i < frames.length - 1) timer.current = setTimeout(() => play(i + 1), RESOLUTION_STEP_MS);
      else
        timer.current = setTimeout(() => {
          const final = frames[frames.length - 1].state;
          setPlayback(null);
          const first = final.units.find((u) => u.side === 'clone');
          if (first && !final.units.some((u) => u.uid === selectedUid && u.side === 'clone')) setSelectedUid(first.uid);
          onChange(final);
        }, RESOLUTION_STEP_MS);
    };
    play(0);
  }

  const targeted = new Set();
  for (const e of shown.units.filter((u) => u.side === 'enemy')) {
    for (const intent of e.intents ?? []) for (const h of intentEffect(shown, e, intent).hits) targeted.add(h.unit.uid);
  }
  const prog = objectiveProgress(shown);
  const afg = afgOf(shown);
  const clones = shown.units.filter((u) => u.side === 'clone');
  const idle = clones.filter((u) => !u.acted).length;
  const canMoveAFG = !busy && afgTargets(state).length > 0;
  const caption = playback?.frames[playback.i].caption;
  const hint =
    mode === 'afg'
      ? 'Tap a yellow-outlined tile next to the AFG to move it.'
      : mode && !pending
        ? `${SKILLS[mode].name}: tap a yellow-outlined tile to preview.`
        : pending
          ? 'Tap the target again, or Confirm.'
          : null;

  return (
    <div className="screen mission">
      <aside className="rail">
        {clones.map((u) => {
          const fog = !inField(shown, u);
          return (
            <HoldButton
              key={u.uid}
              className={`mcard ${u.uid === selectedUid ? 'mcard--on' : ''} ${isDone(u) ? 'mcard--done' : ''}`}
              onTap={() => selectClone(u.uid)}
              onHold={() => setDetails(cloneDetails(u, shown))}
              aria-label={PEOPLE[u.person].name}
            >
              <span className="mcard__body">
                <PersonSprite person={u.person} scale={1.25} />
                <Pips value={u.hp} max={u.maxHp} size="sm" vertical />
              </span>
              {/* Most important first: danger, then lasting statuses, then what's left this turn. */}
              <span className="mcard__row">
                {targeted.has(u.uid) && <Icon name="danger" size={10} className="sym-danger" title="An enemy is aiming at this mech" />}
                {u.corruption > 0 && (
                  <span className="tone-purple sym-num" title={`Corruption ${u.corruption}/4`}>
                    <Icon name="diamond" size={9} />
                    {u.corruption}
                  </span>
                )}
                {fog && <Icon name="fog" size={9} className="tone-purple" title="In the fog" />}
                {u.shielded && <Icon name="shield" size={9} className="tone-cyan" title="Shielded" />}
                {u.braced && <Icon name="shield" size={9} className="tone-plain" title="Braced" />}
                {isDone(u) ? (
                  <Icon name="check" size={10} className="on" title="Turn done" />
                ) : (
                  <>
                    <Icon name="boot" size={9} className={u.moved ? 'off' : 'on'} title={u.moved ? 'Moved' : 'Can move'} />
                    <Icon name="bolt" size={9} className={u.acted ? 'off' : 'on'} title={u.acted ? 'Acted' : 'Can act'} />
                  </>
                )}
              </span>
            </HoldButton>
          );
        })}
        <HoldButton
          className={`mcard mcard--afg ${mode === 'afg' ? 'mcard--gold' : ''}`}
          disabled={!canMoveAFG}
          onTap={() => setMode(mode === 'afg' ? null : 'afg')}
          onHold={() =>
            setDetails({
              title: 'Anchor Field Generator',
              lines: [
                `Health ${afg?.hp ?? 0} of ${afg?.maxHp ?? 0}${shown.collapsed ? ' · the field is DOWN' : ''}`,
                `Fuel: ${shown.fuel} turn(s) left. It burns 1 per turn; at 0 the field collapses.`,
                state.afgMoved ? 'Already moved this turn.' : 'Tap to move it 1 tile, or tap the AFG on the board.',
                'Inside the field: no shifts, no spawns, no distortion powers.',
              ],
            })
          }
          aria-label="Move the AFG"
        >
          <span className="mcard__body">
            <SpriteImg name="afg" scale={1} alt="AFG" />
            <Pips value={afg?.hp ?? 0} max={afg?.maxHp ?? 4} tone="var(--accent)" size="sm" vertical />
          </span>
          <span className="mcard__row">
            {afg && targeted.has(afg.uid) && <Icon name="danger" size={10} className="sym-danger" title="An enemy is aiming at the AFG" />}
            <span className={`sym-num ${shown.fuel <= 2 ? 'tone-red' : 'tone-gold'}`} title="Fuel">
              <Icon name="fuel" size={9} />
              {shown.fuel}
            </span>
            <Icon name="move" size={9} className={canMoveAFG ? 'on' : 'off'} title={state.afgMoved ? 'Moved' : 'Can move'} />
          </span>
        </HoldButton>
      </aside>

      <section className="stage">
        <header className="hud">
          <div className="hud__cell">
            <span className="label">Turn</span>
            <b>
              {shown.turn}/{shown.endTurn}
            </b>
          </div>
          <div className="hud__cell">
            <span className="label">Fuel</span>
            <b className={shown.fuel <= 2 ? 'warn' : ''}>{shown.fuel}</b>
          </div>
          <div className="hud__cell">
            <span className="label">AFG</span>
            <b className={shown.collapsed ? 'warn' : ''}>{shown.collapsed ? 'DOWN' : `♥${afg?.hp ?? 0}`}</b>
          </div>
          <div className="hud__cell hud__cell--grow">
            <span className="label">{mission.title}</span>
            <b className={prog.done ? 'ok' : ''}>{prog.text}</b>
          </div>
          {shown.mutations.map((m) => (
            <span key={m} className="chip chip--danger" title={MUTATIONS[m].text}>
              {MUTATIONS[m].name}
            </span>
          ))}
          <button className={`btn btn--small ${showThreats ? 'btn--on' : ''}`} onClick={() => setShowThreats(!showThreats)}>
            Threats
          </button>
          <button className="btn btn--small" onClick={() => setShowLog(true)}>
            Log
          </button>
        </header>

        <BoardCanvas state={shown} view={view} onTap={handleTap} onHover={setHover} inset={BOARD_INSET} />

        {caption ? (
          <div className="info info--caption">{caption}</div>
        ) : hint ? (
          <div className="info info--hint">{hint}</div>
        ) : (
          <Info state={shown} tile={inspect} onClose={() => setInspect(null)} onHold={setDetails} />
        )}
      </section>

      <aside className="side">
        {selected && !busy ? (
          <CloneCard unit={selected} state={state} mode={mode} onSkill={chooseSkill} onHold={setDetails} />
        ) : (
          <p className="muted side__empty">{busy ? 'Resolving...' : 'Tap a clone to command it.'}</p>
        )}
        <div className="side__actions">
          <button className="btn" disabled={busy || !undo.length} onClick={doUndo}>
            Undo
          </button>
          {pending && preview ? (
            <button className="btn btn--gold" onClick={confirmSkill}>
              Confirm
            </button>
          ) : (
            <button className="btn btn--primary" disabled={busy} onClick={doEndTurn}>
              End turn{idle ? ` (${idle} idle)` : ''}
            </button>
          )}
        </div>
      </aside>

      {state.over && !playback && (
        <div className="overlay">
          <div className="panel overlay__card">
            <h2>{state.over.reason === 'squadLost' ? 'Squad lost' : state.over.reason === 'complete' ? 'Objective complete' : 'Evac arrives'}</h2>
            <p className="muted">The pod lifts off. Time to see what it cost.</p>
            <button className="btn btn--primary" onClick={() => onFinish(state)}>
              Debrief
            </button>
          </div>
        </div>
      )}

      {details && (
        <div className="overlay overlay--details" onClick={() => setDetails(null)}>
          <div className="panel details">
            <h2>{details.title}</h2>
            {details.lines.map((l, k) => (
              <p key={k}>{l}</p>
            ))}
            <p className="muted details__close">Tap anywhere to close</p>
          </div>
        </div>
      )}

      {showLog && (
        <div className="overlay" onClick={() => setShowLog(false)}>
          <div className="panel sheet" onClick={(e) => e.stopPropagation()}>
            <h2>Mission log</h2>
            <ol className="log">
              {[...shown.log].reverse().map((l, i) => (
                <li key={i}>
                  <span className="muted">T{l.turn}</span> {l.text}
                </li>
              ))}
            </ol>
            <button className="btn" onClick={() => setShowLog(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CloneCard({ unit, state, mode, onSkill, onHold }) {
  const person = PEOPLE[unit.person];
  const usable = skillsFor(unit).filter((id) => !SKILLS[id].universal || SKILLS[id].targets(state, unit).length);
  return (
    <>
      <HoldButton as="div" className="clone-card__head" onHold={() => onHold(cloneDetails(unit, state))}>
        <b>{person.name}</b>
        <span className="muted">{CLASSES[person.classId].label}</span>
        <span className="clone-card__stats">
          <Pips value={unit.hp} max={unit.maxHp} />
          <span className={unit.moved ? 'off' : 'on'} title={unit.moved ? 'Moved' : 'Can move'}>
            <Icon name="boot" size={12} />
            {!unit.moved && unit.move}
          </span>
          <Icon name="bolt" size={12} className={unit.acted ? 'off' : 'on'} title={unit.acted ? 'Acted' : 'Can act'} />
          {!inField(state, unit) && <Icon name="fog" size={12} className="tone-purple" title="In the fog" />}
          {unit.corruption > 0 && (
            <span className="tone-purple" title={`Corruption ${unit.corruption}/4`}>
              {Array.from({ length: 4 }, (_, k) => (
                <Icon key={k} name="diamond" size={9} className={k < unit.corruption ? 'on' : 'off'} />
              ))}
            </span>
          )}
        </span>
      </HoldButton>
      <div className="skills">
        {usable.map((id) => {
          const sk = SKILLS[id];
          const count = unit.acted ? 0 : sk.targets(state, unit).length;
          return (
            <HoldButton
              key={id}
              className={`skill ${mode === id ? 'skill--active' : ''}`}
              disabled={!count}
              onTap={() => onSkill(id)}
              onHold={() => onHold({ title: sk.name, lines: [sk.text, ...(unit.acted ? ['This mech has already acted this turn.'] : !count ? ['No valid target right now.'] : [])] })}
            >
              <b>{sk.name}</b>
              <Glyphs items={SKILL_GLYPHS[id] ?? []} />
            </HoldButton>
          );
        })}
      </div>
    </>
  );
}

// What's on the tapped tile, mostly in symbols. Tap to close, press and hold for full text.
function Info({ state, tile, onClose, onHold }) {
  if (!tile) return null;

  const unit = unitAt(state, tile);
  const t = state.tiles[tile.row * state.w + tile.col];
  const terrain = TERRAIN[t.t];
  const forecast = state.forecasts.find((f) => samePos(f, tile) || samePos(f.link, tile));
  const spawn = state.spawnMarkers.find((m) => samePos(m, tile));
  const deposit = state.deposits.find((d) => samePos(d, tile));
  const stable = inField(state, tile);
  const rows = [];
  const text = [];

  if (unit?.side === 'enemy') {
    const def = ENEMIES[unit.kind];
    const g = ENEMY_GLYPHS[unit.kind] ?? { body: [] };
    rows.push(
      <span key="n" className="info__title">
        <b>{nameOf(unit)}</b>
        <Pips value={unit.hp} max={unit.maxHp} tone="var(--danger)" />
      </span>,
    );
    rows.push(
      <span key="g" className="info__row">
        <Glyphs items={g.body} />
        {g.power && (
          <span className="info__power">
            <Icon name="fog" size={11} />
            {g.power[0]}
            <Glyphs items={g.power[1]} />
          </span>
        )}
      </span>,
    );
    rows.push(
      <span key="t" className="info__row muted">
        <Icon name="dash" size={10} /> {TIER_SHORT[def.tier]}
        {unit.disoriented && <span className="tone-purple"> · dazed now</span>}
      </span>,
    );
    text.push(def.body, ...(def.power ? [def.power] : []), TIER_TEXT[def.tier]);
  } else if (unit?.side === 'neutral') {
    rows.push(
      <span key="n" className="info__title">
        <b>{unit.name}</b>
        <Pips value={unit.hp} max={unit.maxHp} tone="var(--gold)" />
      </span>,
    );
    text.push(OBJECTS[unit.kind]?.info ?? '');
  } else if (unit?.side === 'afg') {
    rows.push(
      <span key="n" className="info__title">
        <b>AFG</b>
        <Pips value={unit.hp} max={unit.maxHp} tone="var(--accent)" />
        <Icon name="fuel" size={11} className="tone-gold" /> {state.fuel}
      </span>,
    );
    text.push('Inside the field: no shifts, no spawns, no distortion powers. Burns 1 fuel per turn.');
  }

  const tileGlyphs = [...(TERRAIN_GLYPHS[t.t] ?? [])];
  if (t.t === 'ore') tileGlyphs.push(['ore', t.ore, 'gold']);
  if (deposit) tileGlyphs.push(deposit.kind === 'remains' ? ['heal', null, 'green'] : ['ore', `+${deposit.value}`, 'gold']);
  rows.push(
    <span key="tile" className="info__row">
      <span className="muted">{terrain.label}</span>
      <Glyphs items={tileGlyphs} />
      <span className={stable ? 'tone-cyan' : 'tone-purple'} title={stable ? 'Stable ground' : 'Fog'}>
        <Icon name={stable ? 'shield' : 'fog'} size={10} /> {stable ? 'stable' : 'fog'}
      </span>
    </span>,
  );
  text.push(`${terrain.label}${terrain.info ? `: ${terrain.info}` : ''}${t.t === 'ore' ? ` (${t.ore} left)` : ''}`);

  if (forecast) {
    const sh = SHIFT[forecast.type];
    rows.push(
      <span key="f" className={`info__row tone-${sh.tone}`}>
        <Icon name={forecast.type} size={11} /> {sh.name} next turn
      </span>,
    );
    text.push(`Next shift: ${SHIFT_TEXT[forecast.type]}`);
  }
  if (spawn) {
    rows.push(
      <span key="s" className="info__row tone-pink">
        <Icon name="spawn" size={11} /> {ENEMIES[spawn.enemy].name} spawns next turn
      </span>,
    );
    text.push('It will not appear if the ground is stabilised (inside the field or next to a pylon).');
  }
  if (deposit) {
    text.push(deposit.kind === 'remains' ? `${PEOPLE[deposit.person].name}'s remains: mine to recover the template.` : `Fallen clone: mine to recover ${deposit.value} ore.`);
  }

  const title = unit && unit.side !== 'clone' ? (unit.side === 'afg' ? 'AFG' : unit.name ?? nameOf(unit)) : terrain.label;
  return (
    <HoldButton as="div" className="info" onTap={onClose} onHold={() => onHold({ title, lines: text })}>
      {rows}
    </HoldButton>
  );
}
