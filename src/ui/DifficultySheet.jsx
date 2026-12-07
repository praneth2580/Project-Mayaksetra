import { DIFFICULTIES, DIFFICULTY_ORDER } from '../game/difficulty.js';

// Pick a difficulty: when a campaign or an Endless run starts, or later from the ship's menu.
export default function DifficultySheet({ title = 'Choose a difficulty', note, value = 'normal', onPick, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel sheet difficulty" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        {note && <p className="muted">{note}</p>}
        <div className="difficulty__list">
          {DIFFICULTY_ORDER.map((id) => {
            const d = DIFFICULTIES[id];
            return (
              <button key={id} className={`panel difficulty__option ${value === id ? 'difficulty__option--on' : ''}`} onClick={() => onPick(id)}>
                <b>
                  {d.name}
                  {id === 'normal' && <span className="chip">Recommended</span>}
                  {value === id && <span className="ok"> ✓</span>}
                </b>
                <span className="muted">{d.text}</span>
              </button>
            );
          })}
        </div>
        <button className="btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}
