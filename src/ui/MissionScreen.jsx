import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { RESOLUTION_STEP_MS } from '../game/constants.js';
import { ENEMIES, OBJECTS } from '../game/data/enemies.js';
import { MUTATIONS } from '../game/data/mutations.js';
import { CLASSES, PEOPLE } from '../game/data/people.js';
import { TERRAIN } from '../game/data/terrain.js';
import { afgTargets, applyAction, canRepulse, moveTargets, previewAction, skillTargets } from '../game/engine/actions.js';
import { AFG_UPGRADES, has as hasUpgrade, SKILL_UPGRADES } from '../game/data/upgrades.js';
import { afgOf, inField, isRooted, nameOf, phaseHp, unitAt } from '../game/engine/core.js';
import { hidden } from '../render/board.js';
import { intentEffect } from '../game/engine/intents.js';
import { SKILLS, skillsFor } from '../game/engine/skills.js';
import { endTurn, objectiveProgress } from '../game/engine/turn.js';
import { setMusic } from '../audio/music.js';
import { cue, play, playForCaption, playForLog } from '../audio/sfx.js';
import { nextTip } from '../game/data/tips.js';
import { TRAINING_DONE } from '../game/data/tutorial.js';
import { getSettings, onSettingsChange } from '../settings.js';
import { markTipSeen, tipSeen } from '../tips.js';
import BoardCanvas from './BoardCanvas.jsx';
import SettingsSheet from './SettingsSheet.jsx';
import SoundToggle from './SoundToggle.jsx';
import { ENEMY_GLYPHS, SHIFT, SKILL_GLYPHS, SKILL_GLYPHS_II, TERRAIN_GLYPHS, TIER_SHORT } from './glyphs.js';
import HoldButton from './HoldButton.jsx';
import { Badge, Glyphs, Icon, Pips } from './icons.jsx';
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
const BOSS_BAR_H = 34; // the boss health bar, under the HUD

const samePos = (a, b) => a && b && a.col === b.col && a.row === b.row;
const isDone = (u) => u.moved && u.acted;
const OBJECTIVE_ICON = { mine: 'ore', rescue: 'heal', kill: 'sword', relocate: 'move', protect: 'shield', survive: 'turns' };
const OBJECTIVE_TONE = { mine: 'sev-resource', rescue: 'sev-good', kill: 'sev-critical', relocate: 'sev-resource', protect: 'sev-protect', survive: 'sev-neutral' };

// The objective in a few characters, for the top bar.
function objectiveShort(s) {
  const o = s.objective;
  if (o.type === 'mine') return `${Math.min(s.track.oreMined, o.amount)}/${o.amount}`;
  if (o.type === 'rescue') return `${s.track.rescued.length}/${o.count}`;
  if (o.type === 'kill') return `${o.targets.filter((id) => s.track.killed.includes(id)).length}/${o.targets.length}`;
  if (o.type === 'relocate') return 'Reach the beacon';
  if (o.type === 'protect') return `Protect · evac T${s.endTurn}`;
  return `Survive · evac T${s.endTurn}`;
}

const turnDetails = (s) => ({
  title: `Turn ${s.turn} of ${s.endTurn}`,
  lines: [s.turn >= s.endTurn ? 'Last turn: evac arrives when it ends.' : `Evac arrives at the end of turn ${s.endTurn} (${s.endTurn - s.turn} more after this one).`],
});
const fuelDetails = (s) => ({
  title: `Fuel: ${s.fuel}`,
  lines: [
    'The AFG burns 1 fuel at the end of every turn. When it runs out, the field collapses.',
    s.fuel < s.endTurn - s.turn + 1 ? `Warning: that is less than the ${s.endTurn - s.turn + 1} turn(s) left until evac.` : 'Enough to last until evac.',
  ],
});
const afgDetails = (s) => {
  const a = s.units.find((u) => u.side === 'afg');
  return {
    title: 'Anchor Field Generator',
    lines: [s.collapsed ? 'The field is DOWN. Rebuild the AFG (needs fuel) or push through to evac.' : `Health ${a?.hp ?? 0} of ${a?.maxHp ?? 0}.`, 'Inside the field: no shifts, no spawns, no distortion powers.'],
  };
};

const CORRUPTION_STAGE = ['', 'Touched', 'Touched', 'Drifted: gained a fog power', 'Hollowed'];

// Full written details for the press-and-hold popover.
function cloneDetails(u, state) {
  const p = PEOPLE[u.person];
  const status = [u.moved ? 'has moved' : `can move ${u.move}`, u.acted ? 'has acted' : 'can act'];
  if (!inField(state, u)) status.push('in the fog');
  if (u.shielded) status.push('shielded');
  if (u.braced) status.push('braced');
  if (isRooted(state, u)) status.push("Rooted: can't move this turn");
  if ((u.jammedUntil ?? 0) >= state.turn) status.push('Jammed: skills offline this turn');
  if (u.hp <= 0) status.push('Downed: revive by the end of next turn');
  if ((u.cloakUntil ?? 0) >= state.turn) status.push('Cloaked');
  if (u.poison > 0) status.push(`Poisoned: 1 damage a turn for ${u.poison} more turn${u.poison > 1 ? 's' : ''}`);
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
// coach: the training's steps (see data/tutorial.js); without it, one-time tips show instead.
export default function MissionScreen({ mission, state, onChange, onFinish, coach, onQuit, coachStart = 0, onCoachStep }) {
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
  const [showSettings, setShowSettings] = useState(false);
  const [step, setStep] = useState(coachStart); // training step
  const [tipsOn, setTipsOn] = useState(() => getSettings().tips);
  const [tipsDismissed, setTipsDismissed] = useState(0);
  const timer = useRef(null);

  useEffect(() => onSettingsChange((s) => setTipsOn(s.tips)), []);
  useEffect(() => onCoachStep?.(step), [step, onCoachStep]);

  // Keep the screen awake during a mission; browsers drop the lock when the page is hidden.
  useEffect(() => {
    let lock = null;
    const grab = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen');
      } catch {
        /* not supported, or refused: the screen just dims as usual */
      }
    };
    grab();
    document.addEventListener('visibilitychange', grab);
    return () => {
      document.removeEventListener('visibilitychange', grab);
      lock?.release().catch(() => {});
    };
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  // Sounds follow the mission log: every new line that has a sound plays it.
  const heardLog = useRef(state.log.length);
  const shownLogLength = (playback ? playback.frames[playback.i].state : state).log.length;
  useEffect(() => {
    const log = (playback ? playback.frames[playback.i].state : state).log;
    if (log.length > heardLog.current) playForLog(log.slice(heardLog.current));
    heardLog.current = log.length;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownLogLength]);
  useEffect(() => {
    if (playback) playForCaption(playback.frames[playback.i].caption);
  }, [playback]);

  const shown = playback ? playback.frames[playback.i].state : state;
  const selected = shown.units.find((u) => u.uid === selectedUid && u.side === 'clone');
  const busy = Boolean(playback) || state.phase !== 'player';

  // Each biome has its own mission theme. Boss fights: the boss theme (faster once it breaks),
  // a banner when it breaks into a new phase or falls, and the victory screen held back until
  // its death has played out.
  const boss = shown.units.find((u) => u.side === 'enemy' && ENEMIES[u.kind]?.boss);
  const bossPhase = boss?.phase ?? 0;
  useEffect(() => {
    setMusic(coach || !boss ? `biome:${state.biome}` : bossPhase > 0 ? 'bossRage' : 'boss');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(boss), bossPhase, coach, state.biome]);
  const [banner, setBanner] = useState(null); // { title, sub, tone }
  const [holdOver, setHoldOver] = useState(false);
  const holdTimer = useRef(null);
  useEffect(() => () => clearTimeout(holdTimer.current), []);
  const lastBoss = useRef(boss ? { uid: boss.uid, phase: bossPhase, kind: boss.kind } : null);
  useLayoutEffect(() => {
    const prev = lastBoss.current;
    lastBoss.current = boss ? { uid: boss.uid, phase: bossPhase, kind: boss.kind } : null;
    if (!prev) return;
    const def = ENEMIES[prev.kind];
    if (!boss || boss.uid !== prev.uid) {
      setBanner({ title: `${def.name} falls`, sub: def.epithet, tone: 'victory' });
      setHoldOver(true);
      holdTimer.current = setTimeout(() => setHoldOver(false), 2800);
    } else if (bossPhase > prev.phase) {
      const p = def.bossPhases[bossPhase - 1];
      setBanner({ title: p.name, sub: `${def.name} reels! ${p.text}`, tone: 'rage' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boss?.uid, bossPhase]);
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 2800);
    return () => clearTimeout(t);
  }, [banner]);
  useEffect(() => {
    if (state.over && !playback && !holdOver) cue(state.over.reason === 'squadLost' ? 'lose' : 'win');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.over, playback, holdOver]);
  const showIntro = Boolean(boss && !coach && !state.bossIntro && !state.over);
  useEffect(() => {
    if (showIntro) cue('bossIntro');
  }, [showIntro]);

  // Training: the current step, what it points at, and moving on once it's done.
  const coachStep = coach?.[step];
  const ui = { selected: selected?.person, inspect, mode };
  const focus = coachStep && !busy ? (typeof coachStep.focus === 'function' ? coachStep.focus(state, ui) : coachStep.focus) : null;
  const glow = (key) => (focus === key ? ' coach-glow' : '');
  const stepDone = Boolean(coachStep?.check && !busy && coachStep.check(state, ui));
  useEffect(() => {
    if (stepDone) setStep((k) => k + 1);
  }, [stepDone]);
  const wrong = coachStep?.wrong && !busy ? coachStep.wrong(state) : null;
  // While a step waits for something specific, ending the turn would skip past it.
  const endTurnLocked = Boolean(coachStep && !coachStep.free && focus !== 'endTurn');

  // Campaign: the first tip for something on the board the player hasn't seen explained.
  const tip = useMemo(
    () => (!coach && tipsOn && !busy && !state.over ? nextTip(state, tipSeen) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [coach, tipsOn, busy, state, tipsDismissed],
  );
  // The coach or tip card sits under the HUD; the board fits in the space below it.
  const [cardH, setCardH] = useState(0);
  const observer = useRef(null);
  const cardRef = useCallback((el) => {
    observer.current?.disconnect();
    if (!el) return setCardH(0);
    observer.current = new ResizeObserver(() => setCardH(el.offsetHeight));
    observer.current.observe(el);
  }, []);
  const barH = boss ? BOSS_BAR_H : 0;
  const inset = useMemo(() => ({ top: BOARD_INSET.top + barH + (cardH ? cardH + 4 : 0), bottom: BOARD_INSET.bottom }), [cardH, barH]);

  function dismissTip() {
    markTipSeen(tip.id);
    setTipsDismissed((n) => n + 1);
  }

  const moves = useMemo(() => (!busy && selected && !mode ? moveTargets(state, selected) : null), [state, selected, mode, busy]);
  const skillTiles = useMemo(() => (!busy && selected && mode && mode !== 'afg' && mode !== 'repulse' ? skillTargets(state, selected, mode) : []), [state, selected, mode, busy]);
  const afgTiles = useMemo(() => (!busy && mode === 'afg' ? afgTargets(state) : []), [state, mode, busy]);
  const preview = useMemo(() => {
    if (mode === 'repulse') return pending ? previewAction(state, { type: 'repulse' }) : null;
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
      coachTile: focus?.tile ? { col: focus.tile[0], row: focus.tile[1] } : null,
      done: new Set(shown.units.filter((u) => u.side === 'clone' && isDone(u)).map((u) => u.uid)),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [moves, skillTiles, afgTiles, selected, hover, inspect, pending, showThreats, preview, shown, focus?.tile?.[0], focus?.tile?.[1]],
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
      if (afgTiles.some((t) => samePos(t, tile))) {
        play('afgMove');
        commit(applyAction(state, { type: 'afg', to: tile }), { undoable: true });
      }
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
      play('select');
      selectClone(unit.uid);
      return;
    }
    if (unit?.side === 'afg') {
      if (afgTargets(state).length) setMode('afg');
      return;
    }
    if (selected && moves?.has(tile.row * state.w + tile.col)) {
      play('step');
      commit(applyAction(state, { type: 'move', uid: selected.uid, to: tile }), { undoable: true });
    }
  }

  function confirmSkill() {
    if (mode === 'repulse') {
      commit(applyAction(state, { type: 'repulse' }), { undoable: false });
      setMode(null);
      return;
    }
    if (!pending || !selected) return;
    play('skill');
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
    // Save the outcome now, not after the replay: reloading mid-replay can't undo the turn.
    onChange(frames[frames.length - 1].state);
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
  const lastTurn = shown.turn >= shown.endTurn;
  // Fuel is critical at 2 or less, or when it will run out before evac arrives.
  const turnsLeft = shown.endTurn - shown.turn + 1;
  const fuelTone = shown.fuel <= 2 || (!shown.collapsed && shown.fuel < turnsLeft) ? 'critical' : shown.fuel <= 3 ? 'severe' : 'resource';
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
          : shown.collapsed && !busy
            ? 'Field down: enemies strike without warning. Rebuild the AFG or reach evac.'
            : null;

  return (
    <div className="screen mission">
      <aside className="rail">
        {clones.map((u) => {
          const fog = !inField(shown, u);
          return (
            <HoldButton
              key={u.uid}
              className={`mcard ${u.uid === selectedUid ? 'mcard--on' : ''} ${isDone(u) ? 'mcard--done' : ''}${glow(`clone:${u.person}`)}`}
              onTap={() => selectClone(u.uid)}
              onHold={() => setDetails(cloneDetails(u, shown))}
              aria-label={PEOPLE[u.person].name}
            >
              <span className="mcard__body">
                <PersonSprite person={u.person} scale={1.25} />
                <Pips value={u.hp} max={u.maxHp} size="sm" vertical />
              </span>
              {/* Most important first: danger, then lasting statuses (as coloured badges),
                  then what's left this turn (as plain icons). */}
              <span className="mcard__row">
                {targeted.has(u.uid) && <Badge icon="danger" blink title="An enemy is aiming at this mech" />}
                {u.corruption > 0 && (
                  <Badge icon="diamond" tone={u.corruption >= 3 ? 'severe' : 'caution'} value={u.corruption} blink={u.corruption >= 3} title={`Corruption ${u.corruption}/4`} />
                )}
                {fog && <Badge icon="fog" title="In the fog" />}
                {u.poison > 0 && <Badge icon="poison" tone="severe" value={u.poison} title="Poisoned" />}
                {isRooted(shown, u) && <Badge icon="root" title="Rooted: can't move this turn" />}
                {u.hp <= 0 && <Badge icon="skull" blink title="Downed" />}
                {(u.jammedUntil ?? 0) >= shown.turn && <Badge icon="daze" tone="caution" title="Jammed" />}
                {(u.cloakUntil ?? 0) >= shown.turn && <Badge icon="eye" title="Cloaked" />}
                {u.shielded && <Badge icon="shield" title="Shielded" />}
                {u.braced && <Badge icon="brace" title="Braced" />}
                {isDone(u) ? (
                  <Icon name="check" size={12} className="sev-good" title="Turn done" />
                ) : (
                  <>
                    <Icon name="boot" size={12} className={u.moved ? 'sev-muted' : 'sev-good'} title={u.moved ? 'Moved' : 'Can move'} />
                    <Icon name="bolt" size={12} className={u.acted ? 'sev-muted' : 'sev-good'} title={u.acted ? 'Acted' : 'Can act'} />
                  </>
                )}
              </span>
            </HoldButton>
          );
        })}
        <HoldButton
          className={`mcard mcard--afg ${mode === 'afg' ? 'mcard--gold' : ''}${glow('afg')}`}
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
            <Pips value={afg?.hp ?? 0} max={afg?.maxHp ?? 4} tone="var(--sev-protect)" size="sm" vertical />
          </span>
          <span className="mcard__row">
            {afg && targeted.has(afg.uid) && <Badge icon="danger" blink title="An enemy is aiming at the AFG" />}
            {shown.fuel <= 3 ? (
              <Badge icon="fuel" tone={shown.fuel <= 2 ? 'critical' : 'severe'} value={shown.fuel} blink={shown.fuel <= 2} title="Fuel running low" />
            ) : (
              <span className="sym-num sev-resource" title="Fuel">
                <Icon name="fuel" size={12} />
                {shown.fuel}
              </span>
            )}
            <Icon name="move" size={12} className={canMoveAFG ? 'sev-good' : 'sev-muted'} title={state.afgMoved ? 'Moved' : 'Can move'} />
          </span>
        </HoldButton>
      </aside>

      <section className="stage">
        <header className="hud">
          <HoldButton as="div" className="hud__cell" onHold={() => setDetails(turnDetails(shown))}>
            <Icon name="turns" size={14} className={lastTurn ? 'sev-severe' : 'sev-neutral'} />
            <b className={lastTurn ? 'sev-severe' : ''}>
              {shown.turn}/{shown.endTurn}
            </b>
          </HoldButton>
          <HoldButton as="div" className="hud__cell" onHold={() => setDetails(fuelDetails(shown))}>
            {fuelTone === 'resource' ? (
              <>
                <Icon name="fuel" size={14} className="sev-resource" />
                <b>{shown.fuel}</b>
              </>
            ) : (
              <Badge icon="fuel" tone={fuelTone} value={shown.fuel} blink={fuelTone === 'critical'} size={12} />
            )}
          </HoldButton>
          <HoldButton as="div" className="hud__cell" onHold={() => setDetails(afgDetails(shown))}>
            <SpriteImg name="afg" scale={0.75} alt="AFG" />
            {shown.collapsed ? <Badge icon="danger" value="DOWN" blink size={11} /> : <Pips value={afg?.hp ?? 0} max={afg?.maxHp ?? 4} tone="var(--sev-protect)" />}
          </HoldButton>
          <HoldButton as="div" className="hud__cell hud__cell--grow" onHold={() => setDetails({ title: mission.title, lines: [prog.text, `Evac arrives at the end of turn ${shown.endTurn}.`] })}>
            {prog.done ? <Badge icon="check" size={12} /> : <Icon name={OBJECTIVE_ICON[shown.objective.type] ?? 'turns'} size={14} className={OBJECTIVE_TONE[shown.objective.type] ?? 'sev-neutral'} />}
            <span className="hud__objective">
              <span className="label">{mission.title}</span>
              <b className={prog.done ? 'sev-good' : ''}>{objectiveShort(shown)}</b>
            </span>
          </HoldButton>
          {shown.mutations.length > 0 && (
            <HoldButton
              as="div"
              className="hud__cell"
              onHold={() => setDetails({ title: "The planet has learned", lines: shown.mutations.map((m) => `${MUTATIONS[m].name}: ${MUTATIONS[m].text}`) })}
            >
              <Badge icon="eye" tone="caution" value={shown.mutations.length} size={12} title="Planet mutations: press and hold" />
            </HoldButton>
          )}
          <HoldButton
            className={`btn btn--small btn--icon ${showThreats ? 'btn--on' : ''}`}
            onTap={() => setShowThreats(!showThreats)}
            onHold={() => setDetails({ title: 'Threats', lines: ['Shows the path and damage of every enemy attack at once. Tap an enemy to see just its attack.'] })}
            aria-label="Show all threats"
          >
            <Icon name="danger" size={14} />
          </HoldButton>
          <SoundToggle />
          <button className="btn btn--small btn--icon" onClick={() => setShowSettings(true)} aria-label="Settings">
            <Icon name="gear" size={14} />
          </button>
          <HoldButton className="btn btn--small btn--icon" onTap={() => setShowLog(true)} onHold={() => setDetails({ title: 'Log', lines: ['Everything that has happened this mission, newest first.'] })} aria-label="Mission log">
            <Icon name="log" size={14} />
          </HoldButton>
        </header>

        {boss && <BossBar boss={boss} state={shown} onHold={setDetails} />}
        {banner && (
          <div key={banner.title} className={`boss-banner boss-banner--${banner.tone}`}>
            <b>{banner.title}</b>
            <span>{banner.sub}</span>
          </div>
        )}

        <BoardCanvas state={shown} view={view} onTap={handleTap} onHover={setHover} inset={inset} />

        {caption ? (
          <div className="info info--caption">{caption}</div>
        ) : hint ? (
          <div className="info info--hint">{hint}</div>
        ) : (
          <Info state={shown} tile={inspect} onClose={() => setInspect(null)} onHold={setDetails} />
        )}

        {coachStep && !state.over && (
          <div className="coach panel" ref={cardRef} style={{ top: BOARD_INSET.top + barH }}>
            <div className="coach__who">
              <b className="coach__speaker">VEDA</b>
              <span className="muted">
                {step + 1}/{coach.length}
              </span>
            </div>
            <div className="coach__body">
              <p>{coachStep.text}</p>
              {wrong && <p className="sev-caution">{wrong}</p>}
            </div>
            <div className="coach__actions">
              {!coachStep.free &&
                (coachStep.check ? (
                  <button className="btn btn--small" onClick={() => setStep(step + 1)}>
                    Skip
                  </button>
                ) : (
                  <button className="btn btn--small btn--primary" onClick={() => setStep(step + 1)}>
                    Next
                  </button>
                ))}
              <button className="btn btn--small" onClick={onQuit}>
                Leave
              </button>
            </div>
          </div>
        )}

        {tip && (
          <div className="coach coach--tip panel" ref={cardRef} style={{ top: BOARD_INSET.top + barH }}>
            <div className="coach__who">
              <Icon name="eye" size={14} className="sev-caution" />
              <b className="coach__speaker">{tip.title}</b>
            </div>
            <div className="coach__body">
              <p>{tip.text}</p>
            </div>
            <div className="coach__actions">
              <button className="btn btn--small btn--primary" onClick={dismissTip}>
                Got it
              </button>
            </div>
          </div>
        )}      </section>

      <aside className="side">
        {!busy && (mode === 'afg' || mode === 'repulse') ? (
          <AfgPanel
            state={state}
            mode={mode}
            onRepulse={() => {
              const afgNow = afgOf(state);
              setMode('repulse');
              setPending({ col: afgNow.col, row: afgNow.row });
            }}
            onHold={setDetails}
          />
        ) : selected && !busy ? (
          <CloneCard unit={selected} state={state} mode={mode} onSkill={chooseSkill} onHold={setDetails} glow={glow} />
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
            <button className={`btn btn--primary${glow('endTurn')}`} data-sfx="endTurn" disabled={busy || endTurnLocked} onClick={doEndTurn}>
              End turn{idle ? ` (${idle} idle)` : ''}
            </button>
          )}
        </div>
      </aside>

      {state.over && !playback && !holdOver && (
        <div className="overlay">
          <div className="panel overlay__card">
            <h2>{state.over.reason === 'squadLost' ? 'Squad lost' : state.over.reason === 'complete' ? 'Objective complete' : 'Evac arrives'}</h2>
            <p className="muted">
              {!coach
                ? 'The pod lifts off. Time to see what it cost.'
                : state.over.reason === 'squadLost'
                  ? TRAINING_DONE.lost
                  : objectiveProgress(state).done
                    ? TRAINING_DONE.win
                    : TRAINING_DONE.short}
            </p>
            <button className="btn btn--primary" onClick={() => onFinish(state)}>
              {coach ? 'Done' : 'Debrief'}
            </button>
          </div>
        </div>
      )}

      {showIntro && <BossIntro boss={boss} onStart={() => onChange({ ...state, bossIntro: true })} />}

      {showSettings && <SettingsSheet onClose={() => setShowSettings(false)} />}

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

// The boss's health across the top of the board: one segment per HP, a gold mark where
// each new phase begins, and whatever is protecting it right now. Hold for the details.
function BossBar({ boss, state, onHold }) {
  const def = ENEMIES[boss.kind];
  const phase = def.bossPhases?.[(boss.phase ?? 0) - 1];
  const guards = def.shieldedBy ? state.units.filter((u) => u.kind === def.shieldedBy) : [];
  const feeders = state.units.filter((u) => u.side === 'enemy' && ENEMIES[u.kind]?.feeds);
  const plural = (list) => `${list.length} ${ENEMIES[list[0].kind].name}${list.length > 1 ? 's' : ''}`;
  const status = guards.length
    ? `Shielded by ${plural(guards)}`
    : def.fieldArmor && !inField(state, boss)
      ? 'Armoured outside the field'
      : feeders.length
        ? `Regrowing while ${plural(feeders)} ${feeders.length > 1 ? 'beat' : 'beats'}`
        : null;
  const marks = (def.bossPhases ?? []).map((p) => phaseHp(boss, p));
  return (
    <HoldButton
      as="div"
      className={`boss-bar ${boss.phase ? 'boss-bar--rage' : ''}`}
      onHold={() =>
        onHold({
          title: def.name,
          lines: [def.epithet, def.body, def.power, ...(def.bossPhases ?? []).map((p, i) => `Phase ${i + 2}, at ${phaseHp(boss, p)} HP: ${p.name}. ${p.text}`)].filter(Boolean),
        })
      }
    >
      <span className="boss-bar__name">
        <b>{def.name}</b>
        <span>{phase ? phase.name : def.epithet}</span>
      </span>
      <span className="boss-bar__hp" aria-label={`${boss.hp} of ${boss.maxHp} health`}>
        {Array.from({ length: boss.maxHp }, (_, i) => (
          <i key={i} className={`${i < boss.hp ? 'on' : ''} ${marks.includes(i) ? 'mark' : ''}`} />
        ))}
      </span>
      {status && (
        <span className="boss-bar__status">
          <Icon name="shield" size={10} /> {status}
        </span>
      )}
    </HoldButton>
  );
}

// The title card before a boss fight: who it is and what it does. Tap to engage.
function BossIntro({ boss, onStart }) {
  const def = ENEMIES[boss.kind];
  return (
    <div className="overlay boss-intro" onClick={onStart}>
      <div className="boss-intro__card">
        <span className="boss-intro__warn">Warning: massive distortion signature</span>
        <SpriteImg name={boss.kind} scale={boss.kind === 'canopy' ? 0.9 : 2.5} alt={def.name} />
        <h2>{def.name}</h2>
        <p className="boss-intro__epithet">{def.epithet}</p>
        <p>{def.intro}</p>
        <button className="btn btn--danger">Engage</button>
      </div>
    </div>
  );
}

// Shown while the AFG is selected: its health, fuel, how to move it, and the Repulsor.
function AfgPanel({ state, mode, onRepulse, onHold }) {
  const afg = afgOf(state);
  const owned = (state.afgUpgrades ?? []).includes('repulsor');
  const ready = canRepulse(state);
  return (
    <>
      <div className="clone-card__head">
        <b>Anchor Field Generator</b>
        <span className="clone-card__stats">
          <Pips value={afg?.hp ?? 0} max={afg?.maxHp ?? 4} tone="var(--sev-protect)" />
          <span className="sev-resource">
            <Icon name="fuel" size={14} /> {state.fuel}
          </span>
        </span>
      </div>
      <p className="muted">{state.afgMoved ? 'Already moved this turn.' : `Tap a yellow-outlined tile to move it${(state.afgUpgrades ?? []).includes('treads') ? ' (up to 2 tiles)' : ''}.`}</p>
      {owned && (
        <div className="skills">
          <HoldButton
            className={`skill ${mode === 'repulse' ? 'skill--active' : ''}`}
            disabled={!ready}
            onTap={onRepulse}
            onHold={() => onHold({ title: AFG_UPGRADES.repulsor.name, lines: [AFG_UPGRADES.repulsor.text, ready ? 'Ready.' : 'Already used this mission.'] })}
          >
            <b>Repulsor Coil</b>
            <Glyphs items={[['area', 1], ['push', 1], ['turns', '1/mission', 'muted']]} />
          </HoldButton>
        </div>
      )}
    </>
  );
}

function CloneCard({ unit, state, mode, onSkill, onHold, glow }) {
  const person = PEOPLE[unit.person];
  const usable = skillsFor(unit).filter((id) => !SKILLS[id].universal || SKILLS[id].targets(state, unit).length);
  return (
    <>
      <HoldButton as="div" className="clone-card__head" onHold={() => onHold(cloneDetails(unit, state))}>
        <b>{person.name}</b>
        <span className="muted">{CLASSES[person.classId].label}</span>
        <span className="clone-card__stats">
          <Pips value={unit.hp} max={unit.maxHp} />
          <span className={unit.moved ? 'sev-muted' : 'sev-good'} title={unit.moved ? 'Moved' : 'Can move'}>
            <Icon name="boot" size={14} />
            {!unit.moved && unit.move}
          </span>
          <Icon name="bolt" size={14} className={unit.acted ? 'sev-muted' : 'sev-good'} title={unit.acted ? 'Acted' : 'Can act'} />
          {!inField(state, unit) && <Badge icon="fog" size={12} title="In the fog" />}
          {unit.corruption > 0 && <Badge icon="diamond" tone={unit.corruption >= 3 ? 'severe' : 'caution'} value={`${unit.corruption}/4`} size={12} title="Corruption" />}
          {unit.poison > 0 && <Badge icon="poison" tone="severe" value={unit.poison} size={12} title="Poisoned" />}
          {isRooted(state, unit) && <Badge icon="root" size={12} title="Rooted: can't move this turn" />}
        </span>
      </HoldButton>
      <div className="skills">
        {usable.map((id) => {
          const sk = SKILLS[id];
          const upgraded = hasUpgrade(unit, `${id}2`);
          const name = upgraded ? SKILL_UPGRADES[id].name : sk.name;
          const text = upgraded ? SKILL_UPGRADES[id].text : sk.text;
          const count = unit.acted ? 0 : sk.targets(state, unit).length;
          return (
            <HoldButton
              key={id}
              className={`skill ${mode === id ? 'skill--active' : ''} ${upgraded ? 'skill--upgraded' : ''}${glow(`skill:${id}`)}`}
              disabled={!count}
              onTap={() => onSkill(id)}
              onHold={() =>
                onHold({
                  title: name,
                  lines: [
                    text,
                    ...(unit.acted
                      ? ['This mech has already acted this turn.']
                      : !count
                        ? [sk.fogOnly && inField(state, unit) ? 'Only works in the fog: step outside the field first.' : 'No valid target right now.']
                        : []),
                  ],
                })
              }
            >
              <b>{name}</b>
              <Glyphs items={(upgraded ? SKILL_GLYPHS_II[id] : SKILL_GLYPHS[id]) ?? []} />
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

  const found = unitAt(state, tile);
  const unit = found && hidden(state, found) ? null : found;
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
        <Pips value={unit.hp} max={unit.maxHp} tone="var(--sev-critical)" />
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
        {unit.disoriented && <span className="sev-caution"> · dazed now</span>}
        {isRooted(state, unit) && <span className="sev-caution"> · rooted</span>}
        {unit.poison > 0 && <span className="sev-severe"> · poisoned</span>}
      </span>,
    );
    const phase = def.bossPhases?.[(unit.phase ?? 0) - 1];
    if (phase) {
      rows.push(
        <span key="ph" className="info__row sev-critical">
          <Icon name="danger" size={10} /> Phase {unit.phase + 1}: {phase.name}
        </span>,
      );
    }
    text.push(def.body, ...(def.power ? [def.power] : []), ...(phase ? [`${phase.name}: ${phase.text}`] : []), TIER_TEXT[def.tier]);
  } else if (unit?.side === 'neutral') {
    rows.push(
      <span key="n" className="info__title">
        <b>{unit.name}</b>
        <Pips value={unit.hp} max={unit.maxHp} tone="var(--sev-resource)" />
      </span>,
    );
    text.push(OBJECTS[unit.kind]?.info ?? '');
  } else if (unit?.side === 'afg') {
    rows.push(
      <span key="n" className="info__title">
        <b>AFG</b>
        <Pips value={unit.hp} max={unit.maxHp} tone="var(--sev-protect)" />
        <Icon name="fuel" size={11} className="sev-resource" /> {state.fuel}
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
      <span className={stable ? 'sev-protect' : 'sev-caution'} title={stable ? 'Stable ground' : 'Fog'}>
        <Icon name={stable ? 'shield' : 'fog'} size={10} /> {stable ? 'stable' : 'fog'}
      </span>
    </span>,
  );
  text.push(`${terrain.label}${terrain.info ? `: ${terrain.info}` : ''}${t.t === 'ore' ? ` (${t.ore} left)` : ''}`);
  if (t.t === 'door' && state.doorCycle) {
    const next = Math.ceil(state.turn / state.doorCycle) * state.doorCycle;
    rows.push(
      <span key="door" className="info__row muted">
        <Icon name="turns" size={10} /> {t.closed ? 'shut' : 'open'} · {t.closed ? 'opens' : 'shuts'} at end of turn {next}
      </span>,
    );
  }

  if (forecast) {
    const sh = SHIFT[forecast.type];
    rows.push(
      <span key="f" className={`info__row sev-${sh.tone}`}>
        <Icon name={forecast.type} size={11} /> {sh.name} next turn
      </span>,
    );
    text.push(`Next shift: ${SHIFT_TEXT[forecast.type]}`);
  }
  if (spawn) {
    rows.push(
      <span key="s" className="info__row sev-critical">
        <Icon name="spawn" size={11} /> {ENEMIES[spawn.enemy].name} spawns next turn
      </span>,
    );
    text.push('It will not appear if the ground is stabilised (inside the field or next to a pylon).');
  }
  if (deposit) {
    text.push(
      deposit.kind === 'remains'
        ? `${PEOPLE[deposit.person].name}'s remains: mine to recover the template.`
        : deposit.person
          ? `Fallen clone: mine to recover ${deposit.value} ore (a Harvester salvages ${deposit.full ?? deposit.value}).`
          : `Scrap: mine to recover ${deposit.value} ore.`,
    );
  }
  if (state.traps?.some((tr) => samePos(tr, tile))) {
    rows.push(
      <span key="trap" className="info__row sev-protect">
        <Icon name="root" size={11} /> Snare mine
      </span>,
    );
    text.push('Snare mine: the first enemy to step here is Rooted and Disoriented.');
  }

  const title = unit && unit.side !== 'clone' ? (unit.side === 'afg' ? 'AFG' : unit.name ?? nameOf(unit)) : terrain.label;
  return (
    <HoldButton as="div" className="info" onTap={onClose} onHold={() => onHold({ title, lines: text })}>
      {rows}
    </HoldButton>
  );
}
