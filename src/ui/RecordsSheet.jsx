import { useState } from 'react';
import { DIFFICULTIES, DIFFICULTY_ORDER } from '../game/difficulty.js';
import { FEAT_GROUPS, FEATS } from '../game/data/feats.js';
import { loadRecords } from '../records.js';
import { FeatBadge } from './CampaignSummary.jsx';

// Every feat, earned or not, by group.
export function FeatsList() {
  const { feats } = loadRecords();
  const earned = FEATS.filter((f) => feats[f.id]).length;
  return (
    <>
      <p className="muted">
        {earned} of {FEATS.length} earned. Feats last across every campaign and Endless run.
      </p>
      {FEAT_GROUPS.map((g) => (
        <section key={g} className="feats__group">
          <span className="label">{g}</span>
          <div className="feats">
            {FEATS.filter((f) => f.group === g).map((f) => (
              <FeatBadge key={f.id} feat={f} earned={Boolean(feats[f.id])} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// Finished campaigns and the best Endless waves.
function History() {
  const { campaigns, endlessBest, endlessUnlocked } = loadRecords();
  return (
    <>
      <span className="label">Finished campaigns</span>
      {campaigns.length ? (
        <div className="grid">
          {[...campaigns].reverse().map((c, i) => (
            <article key={i} className="panel">
              <b>{c.ending}</b>
              <span className="muted">
                {' '}
                · {DIFFICULTIES[c.difficulty]?.name ?? 'Normal'} · {day(c.at)}
              </span>
              <p className="muted">
                {c.missions} missions · {c.deaths} clone deaths · Planet Wound {c.wound}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">None yet. Every ending you reach is kept here.</p>
      )}
      <span className="label">Endless: best waves</span>
      {endlessUnlocked ? (
        <p>
          {DIFFICULTY_ORDER.map((d) => `${DIFFICULTIES[d].name}: ${endlessBest[d] ?? 0}`).join(' · ')}
        </p>
      ) : (
        <p className="muted">Endless unlocks when you finish Act 1.</p>
      )}
    </>
  );
}

// The title screen's Feats button: feats and history, outside any campaign.
export default function RecordsSheet({ onClose }) {
  const [tab, setTab] = useState('Feats');
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel sheet sheet--wide records" onClick={(e) => e.stopPropagation()}>
        <div className="records__head">
          <h2>Feats and records</h2>
          <span className="segmented">
            {['Feats', 'History'].map((t) => (
              <button key={t} className={`btn btn--small ${tab === t ? 'btn--primary' : ''}`} onClick={() => setTab(t)}>
                {t}
              </button>
            ))}
          </span>
        </div>
        <div className="records__body">{tab === 'Feats' ? <FeatsList /> : <History />}</div>
        <button className="btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}
