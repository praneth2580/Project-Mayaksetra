import { useState } from 'react';
import { canFullscreen, goFullscreen } from './fullscreen.js';
import SettingsSheet from './SettingsSheet.jsx';
import { useInstall } from './useInstall.js';

export default function Title({ hasSave, onContinue, onNew, onReset }) {
  const [confirm, setConfirm] = useState(false);
  const [rules, setRules] = useState(false);
  const [settings, setSettings] = useState(false);
  const { canPrompt, install, showIOSHint } = useInstall();

  return (
    <div className="screen title">
      <div className="title__brand">
        <h1 className="title__name">
          <img className="title__logo pixel" src={`${import.meta.env.BASE_URL}logo.svg`} alt="Māyākṣetra" />
        </h1>
        <p className="muted">Field of Illusion · The full campaign: four acts and the finale</p>
        {showIOSHint && <p className="muted install-hint">To install: tap Share, then "Add to Home Screen".</p>}
      </div>
      <div className="title__menu">
        {hasSave && (
          <button className="btn btn--primary" onClick={onContinue}>
            Continue
          </button>
        )}
        {!hasSave && (
          <button className="btn btn--primary" onClick={onNew}>
            New campaign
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
        {canPrompt && (
          <button className="btn" onClick={install}>
            Install app
          </button>
        )}
      </div>
      {settings && <SettingsSheet onClose={() => setSettings(false)} />}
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
