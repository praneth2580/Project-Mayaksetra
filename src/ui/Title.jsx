import { useState } from 'react';
import SpriteImg from './SpriteImg.jsx';

export default function Title({ hasSave, onContinue, onNew }) {
  const [confirm, setConfirm] = useState(false);
  const [rules, setRules] = useState(false);

  return (
    <div className="screen title">
      <div className="title__art">
        <SpriteImg name="spire" scale={5} />
        <SpriteImg name="afg" scale={5} />
        <SpriteImg name="spire" scale={5} />
      </div>
      <h1 className="title__name">Māyākṣetra</h1>
      <p className="muted">Field of Illusion · Act 1: Crystal Flats</p>
      <div className="title__menu">
        {hasSave && (
          <button className="btn btn--primary" onClick={onContinue}>
            Continue
          </button>
        )}
        {confirm ? (
          <button className="btn btn--danger" onClick={onNew}>
            Erase save and start over?
          </button>
        ) : (
          <button className={`btn ${hasSave ? '' : 'btn--primary'}`} onClick={() => (hasSave ? setConfirm(true) : onNew())}>
            New campaign
          </button>
        )}
        <button className="btn" onClick={() => setRules(!rules)}>
          How to play
        </button>
      </div>
      {rules && (
        <div className="panel rules">
          <p>
            <b>The field.</b> The AFG projects stable ground 2 tiles around itself. Inside: no reality shifts, no spawns, and enemy distortion powers stop working. Move the AFG 1 tile per turn.
          </p>
          <p>
            <b>Read the board.</b> Red lines and tiles show where enemies will strike. Icons on fog tiles show next turn's shifts. Pink skulls are spawn points.
          </p>
          <p>
            <b>Your turn.</b> Each clone moves once and acts once, in any order. Tap a skill, tap a target to preview it, tap again to confirm. Moves can be undone.
          </p>
          <p>
            <b>Push things around.</b> Attacks are aimed by direction: push an enemy and its attack moves with it. Natives dodge shifts, unless they were hit or moved this turn.
          </p>
          <p>
            <b>Ore.</b> Mining feeds your squad and the Consortium quota, and wounds the planet. Fuel is time: when it runs out, the field collapses.
          </p>
        </div>
      )}
    </div>
  );
}
