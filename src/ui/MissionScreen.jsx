import { useEffect, useMemo, useRef, useState } from 'react';
import { RESOLUTION_STEP_MS } from '../game/constants.js';
import { ENEMIES, OBJECTS } from '../game/data/enemies.js';
import { MUTATIONS } from '../game/data/mutations.js';
import { CLASSES, PEOPLE } from '../game/data/people.js';
import { TERRAIN } from '../game/data/terrain.js';
import { afgTargets, applyAction, moveTargets, previewAction, skillTargets } from '../game/engine/actions.js';
import { afgOf, inField, nameOf, unitAt } from '../game/engine/core.js';
import { SKILLS, skillsFor } from '../game/engine/skills.js';
import { endTurn, objectiveProgress } from '../game/engine/turn.js';
import BoardCanvas from './BoardCanvas.jsx';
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
        {clones.map((u) => (
          <button
            key={u.uid}
            className={`rail__btn ${u.uid === selectedUid ? 'rail__btn--on' : ''} ${isDone(u) ? 'rail__btn--done' : ''}`}
            onClick={() => selectClone(u.uid)}
          >
            <PersonSprite person={u.person} scale={1.5} />
            <span>
              ♥{u.hp}
              {u.corruption > 0 && <span className="power"> ●{u.corruption}</span>}
            </span>
          </button>
        ))}
        <button className={`rail__btn rail__btn--afg ${mode === 'afg' ? 'rail__btn--gold' : ''}`} disabled={!canMoveAFG} onClick={() => setMode(mode === 'afg' ? null : 'afg')}>
          <SpriteImg name="afg" scale={1.5} alt="AFG" />
          <span>{state.afgMoved ? 'Moved' : 'Move'}</span>
        </button>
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
          <Info state={shown} tile={inspect} onClose={() => setInspect(null)} />
        )}
      </section>

      <aside className="side">
        {selected && !busy ? (
          <CloneCard unit={selected} state={state} mode={mode} onSkill={chooseSkill} />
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

function CloneCard({ unit, state, mode, onSkill }) {
  const person = PEOPLE[unit.person];
  const usable = skillsFor(unit).filter((id) => !SKILLS[id].universal || SKILLS[id].targets(state, unit).length);
  return (
    <>
      <div className="clone-card__head">
        <b>{person.name}</b>
        <span className="muted">
          {CLASSES[person.classId].label} · ♥{unit.hp}/{unit.maxHp}
          {unit.corruption ? ` · Corruption ${unit.corruption}` : ''}
        </span>
        <span>
          <span className={unit.moved ? 'muted' : 'ok'}>{unit.moved ? 'Moved' : `Move ${unit.move}`}</span>
          {' · '}
          <span className={unit.acted ? 'muted' : 'ok'}>{unit.acted ? 'Acted' : 'Can act'}</span>
          {!inField(state, unit) && <span className="warn"> · In the fog</span>}
        </span>
      </div>
      <div className="skills">
        {usable.map((id) => {
          const sk = SKILLS[id];
          const count = unit.acted ? 0 : sk.targets(state, unit).length;
          return (
            <button key={id} className={`skill ${mode === id ? 'skill--active' : ''}`} disabled={!count} onClick={() => onSkill(id)}>
              <b>{sk.name}</b>
              <span>{sk.text}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Info({ state, tile, onClose }) {
  if (!tile) return null;

  const unit = unitAt(state, tile);
  const t = state.tiles[tile.row * state.w + tile.col];
  const terrain = TERRAIN[t.t];
  const forecast = state.forecasts.find((f) => samePos(f, tile) || samePos(f.link, tile));
  const spawn = state.spawnMarkers.find((m) => samePos(m, tile));
  const lines = [];

  if (unit?.side === 'enemy') {
    const def = ENEMIES[unit.kind];
    lines.push(<b key="n">{nameOf(unit)} · ♥{unit.hp}/{unit.maxHp}</b>);
    lines.push(<span key="b">{def.body}</span>);
    if (def.power) lines.push(<span key="p" className="power">{def.power}</span>);
    lines.push(<span key="t" className="muted">{TIER_TEXT[def.tier]}{unit.disoriented ? ' Disoriented now.' : ''}</span>);
  } else if (unit?.side === 'neutral') {
    lines.push(<b key="n">{unit.name} · ♥{unit.hp}/{unit.maxHp}</b>);
    lines.push(<span key="i">{OBJECTS[unit.kind]?.info}</span>);
  } else if (unit?.side === 'afg') {
    lines.push(<b key="n">Anchor Field Generator · ♥{unit.hp}/{unit.maxHp}</b>);
    lines.push(<span key="i">Inside the field: no shifts, no spawns, no distortion powers. Burns 1 fuel per turn.</span>);
  }
  if (!unit || unit.side !== 'clone' || forecast || spawn || t.t !== 'ground') {
    lines.push(
      <span key="terrain" className="muted">
        {terrain.label}
        {terrain.info ? `: ${terrain.info}` : ''}
        {t.t === 'ore' ? ` (${t.ore} left)` : ''}
        {inField(state, tile) ? ' · Stable' : ' · Fog'}
      </span>,
    );
  }
  if (forecast) lines.push(<span key="f" className="warn">Next shift: {SHIFT_TEXT[forecast.type]}</span>);
  if (spawn) lines.push(<span key="s" className="warn">A {ENEMIES[spawn.enemy].name} will emerge here unless the ground is stabilised.</span>);
  const deposit = state.deposits.find((d) => samePos(d, tile));
  if (deposit) lines.push(<span key="d">{deposit.kind === 'remains' ? `${PEOPLE[deposit.person].name}'s remains: mine to recover the template.` : `Fallen clone: mine to recover ${deposit.value} ore.`}</span>);
  if (!lines.length) return null;

  return (
    <div className="info" onClick={onClose}>
      {lines}
    </div>
  );
}
