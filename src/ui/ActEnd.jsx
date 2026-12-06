import { ACTS } from '../game/data/acts.js';
import { StatusBar } from './Ship.jsx';

export default function ActEnd({ campaign, onShip, onNew, onNextAct }) {
  const act = ACTS[campaign.act];
  const next = ACTS[campaign.act + 1];
  const played = campaign.completed.slice(campaign.actStart ?? 0);
  return (
    <div className="screen">
      <header className="topbar">
        <div>
          <p className="muted">{act.final ? 'The end' : `End of Act ${campaign.act}`}</p>
          <h1>{act.final ? 'Kṣetra-4' : act.title}</h1>
        </div>
        <div className="topbar__actions">
          <button className="btn" onClick={onShip}>
            Back to the ship
          </button>
          {next ? (
            <button className="btn btn--primary" onClick={onNextAct}>
              {next.final ? `Continue to the finale: ${next.title}` : `Continue to Act ${campaign.act + 1}: ${next.title}`}
            </button>
          ) : (
            <button className="btn btn--primary" onClick={onNew}>
              New campaign
            </button>
          )}
        </div>
      </header>
      <main className="pane">
        <div className="grid">
          <article className="panel">
            {act.epilogue(campaign).map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </article>
          <article className="panel">
            <StatusBar campaign={campaign} />
            {played.length > 0 && <p className="muted">Missions: {played.map((c) => c.outcome).join(' → ')}</p>}
          </article>
        </div>
      </main>
    </div>
  );
}
