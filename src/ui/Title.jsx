import { lazy, Suspense, useEffect, useState } from 'react';
import { canFullscreen, goFullscreen } from './fullscreen.js';
import { hasTrained } from '../tips.js';
import SettingsSheet from './SettingsSheet.jsx';
import InstallSheet from './InstallSheet.jsx';
import { useInstall } from './useInstall.js';
import DifficultySheet from './DifficultySheet.jsx';
import { loadRecords } from '../records.js';
import { hasEndlessRun } from '../save.js';

// Feats and past campaigns need the game's data, so they load only when opened.
const RecordsSheet = lazy(() => import('./RecordsSheet.jsx'));

const ASKED_KEY = 'mayaksetra.installAsked';
// Phones and tablets get the install popup once, on their first visit to the title screen.
function shouldOfferInstall() {
  try {
    return window.matchMedia('(pointer: coarse)').matches && !localStorage.getItem(ASKED_KEY);
  } catch {
    return false;
  }
}

export default function Title({ hasSave, onContinue, onNew, onReset, onTraining, onEndless }) {
  const [confirm, setConfirm] = useState(false);
  const [offerTraining, setOfferTraining] = useState(false);
  const [picking, setPicking] = useState(null); // 'campaign' | 'endless': choosing a difficulty
  const [difficulty, setDifficulty] = useState('normal');
  const [records, setRecords] = useState(false);
  const endless = loadRecords().endlessUnlocked;
  const [rules, setRules] = useState(false);
  const [settings, setSettings] = useState(false);
  const [installSheet, setInstallSheet] = useState(false);
  const { installed, installOrExplain } = useInstall();

  useEffect(() => {
    if (installed || !shouldOfferInstall()) return;
    const t = setTimeout(() => {
      setInstallSheet(true);
      try {
        localStorage.setItem(ASKED_KEY, '1');
      } catch {
        /* storage unavailable: it may ask again next visit */
      }
    }, 1500);
    return () => clearTimeout(t);
  }, [installed]);

  return (
    <div className="screen title">
      <div className="title__brand">
        <h1 className="title__name">
          <img className="title__logo pixel" src={`${import.meta.env.BASE_URL}logo.svg`} alt="Māyākṣetra" />
        </h1>
        <p className="muted">Field of Illusion · The full campaign: four acts and the finale{endless ? ', and Endless' : ''}</p>
      </div>
      <div className="title__menu">
        {hasSave && (
          <button className="btn btn--primary" onClick={onContinue}>
            Continue
          </button>
        )}
        {!hasSave && (
          <button className="btn btn--primary" onClick={() => setPicking('campaign')}>
            New campaign
          </button>
        )}
        {endless && (
          <button className="btn" onClick={() => (hasEndlessRun() ? onEndless({ resume: true }) : setPicking('endless'))}>
            {hasEndlessRun() ? 'Endless: continue run' : 'Endless'}
          </button>
        )}
        <button className="btn" onClick={() => onTraining('title')}>
          Training
        </button>
        <button className="btn" onClick={() => setRecords(true)}>
          Feats
        </button>
        <button className="btn" onClick={() => setRules(true)}>
          How to play
        </button>
        <button className="btn" onClick={() => setSettings(true)}>
          Settings
        </button>
        {canFullscreen() && (
          <button className="btn" onClick={goFullscreen}>
            Fullscreen
          </button>
        )}
        {!installed && (
          <button className="btn" onClick={() => installOrExplain(() => setInstallSheet(true))}>
            Install app
          </button>
        )}
        {hasSave &&
          (confirm ? (
            <button
              className="btn btn--danger"
              onClick={() => {
                setConfirm(false);
                onReset();
              }}
            >
              Erase all progress?
            </button>
          ) : (
            <button className="btn" onClick={() => setConfirm(true)}>
              Reset progress
            </button>
          ))}
      </div>
      {settings && <SettingsSheet onClose={() => setSettings(false)} />}
      {records && (
        <Suspense fallback={null}>
          <RecordsSheet onClose={() => setRecords(false)} />
        </Suspense>
      )}
      {picking && (
        <DifficultySheet
          title={picking === 'endless' ? 'Endless: choose a difficulty' : 'New campaign: choose a difficulty'}
          note={picking === 'endless' ? 'The planet keeps dreaming. Waves grow harder until your squad falls. Your best wave is kept for each difficulty.' : "You can change it later from the ship's menu."}
          value={difficulty}
          onClose={() => setPicking(null)}
          onPick={(d) => {
            const mode = picking;
            setDifficulty(d);
            setPicking(null);
            if (mode === 'endless') onEndless({ difficulty: d });
            else if (hasTrained()) onNew(d);
            else setOfferTraining(true);
          }}
        />
      )}
      {installSheet && !offerTraining && <InstallSheet onClose={() => setInstallSheet(false)} />}
      {offerTraining && (
        <div className="overlay" onClick={() => setOfferTraining(false)}>
          <div className="panel overlay__card" onClick={(e) => e.stopPropagation()}>
            <h2>First time here?</h2>
            <p className="muted">A short guided fight in the simulator teaches the basics: the field, reading enemy attacks, pushing, mining and fuel. About three minutes.</p>
            <div className="overlay__buttons">
              <button className="btn btn--primary" onClick={() => onTraining('campaign', difficulty)}>
                Training first
              </button>
              <button className="btn" onClick={() => onNew(difficulty)}>
                Skip to the campaign
              </button>
            </div>
          </div>
        </div>
      )}
      {rules && (
        <div className="overlay" onClick={() => setRules(false)}>
          <div className="panel sheet sheet--wide" onClick={(e) => e.stopPropagation()}>
            <h2>How to play</h2>
            <div className="rules">
              <p>
                <b>The field.</b> The AFG projects stable ground 2 tiles around itself. Inside: no reality shifts, no spawns, and enemy distortion powers stop working. Move the AFG 1 tile per turn: tap it, then a tile next to it.
              </p>
              <p>
                <b>Read the board.</b> A red chevron on an enemy's tile shows which way it will strike, and red corner brackets mark the tile it will hit. Tap an enemy, or turn on Threats, to see its full path and damage. Icons on fog tiles show next turn's shifts. Pink skulls are spawn points. Tap anything for a summary in symbols; press and hold any card, skill or summary for the full details.
              </p>
              <p>
                <b>Your turn.</b> Each clone moves once and acts once, in any order. Pick a skill on the right, tap a yellow-outlined tile to preview it, then Confirm. Moves can be undone.
              </p>
              <p>
                <b>Push things around.</b> Attacks are aimed by direction: push an enemy and its attack moves with it. Natives dodge shifts, unless they were hit or moved this turn.
              </p>
              <p>
                <b>The board.</b> Drag to pan, pinch or scroll to zoom, or use the + and − buttons.
              </p>
              <p>
                <b>Ore.</b> Mining feeds your squad and the Consortium quota, and wounds the planet. Fuel is time: when it runs out, the field collapses.
              </p>
            </div>
            <button className="btn" onClick={() => setRules(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
