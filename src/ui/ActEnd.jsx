import { act1Epilogue } from '../game/data/missions/act1.js';
import { StatusBar } from './Ship.jsx';

export default function ActEnd({ campaign, onShip, onNew }) {
  return (
    <div className="screen debrief">
      <header>
        <p className="muted">End of Act 1</p>
        <h1>Crystal Flats</h1>
      </header>
      <main className="stack">
        <article className="panel">
          {act1Epilogue(campaign).map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </article>
        <article className="panel">
          <StatusBar campaign={campaign} />
          <p className="muted">
            Missions: {campaign.completed.map((c) => c.outcome).join(' → ')}
          </p>
        </article>
      </main>
      <footer className="dock dock__actions">
        <button className="btn" onClick={onShip}>
          Back to the ship
        </button>
        <button className="btn btn--primary" onClick={onNew}>
          New campaign
        </button>
      </footer>
    </div>
  );
}
