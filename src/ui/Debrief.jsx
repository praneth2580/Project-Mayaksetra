import { useState } from 'react';
import { MISSIONS_PER_ACT } from '../game/constants.js';
import { PEOPLE } from '../game/data/people.js';
import { StatusBar } from './Ship.jsx';
import { PersonSprite } from './SpriteImg.jsx';

export default function Debrief({ campaign, report, onDeliver }) {
  const [amount, setAmount] = useState(0);
  const { outcome, bonuses, deaths, medbay, unlocked } = report;
  const expected = Math.ceil((campaign.quota.target * campaign.completed.length) / MISSIONS_PER_ACT);
  const after = campaign.quota.delivered + amount;

  return (
    <div className="screen">
      <header className="topbar">
        <div>
          <p className="muted">{report.mission.title} · Debrief</p>
          <h1>{outcome.title}</h1>
        </div>
        <div className="topbar__actions">
          <button className="btn btn--primary" onClick={() => onDeliver(amount)}>
            {amount ? `Deliver ${amount} ore and continue` : 'Keep all ore and continue'}
          </button>
        </div>
      </header>
      <main className="pane">
        <div className="grid">
          <article className="panel">
            {outcome.text.map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </article>

          <article className="panel">
            <b>Consortium quota</b>
            <StatusBar campaign={campaign} />
            <p className="muted">
              Deliver ore to stay on track ({expected} expected by now). Fall behind and your fuel supply is cut by 2 turns. Ore you keep pays for reprints.
            </p>
            <div className="stepper">
              <button className="btn" onClick={() => setAmount(Math.max(0, amount - 1))}>
                −
              </button>
              <b>{amount}</b>
              <button className="btn" onClick={() => setAmount(Math.min(campaign.ore, amount + 1))}>
                +
              </button>
              <span className={after >= expected ? 'ok' : 'warn'}>
                → {after}/{campaign.quota.target} {after >= expected ? 'on track' : 'behind'}
              </span>
            </div>
          </article>

          <article className="panel">
            <p>
              Ore gained: <b>{report.oreGained}</b> · Planet Wound:{' '}
              <b className={report.woundGained > 0 ? 'warn' : 'ok'}>{report.woundGained >= 0 ? `+${report.woundGained}` : report.woundGained}</b>
            </p>
            {bonuses.map((b, i) => (
              <p key={i} className={b.met ? 'ok' : 'muted'}>
                {b.met ? '★' : '☆'} {b.text}
              </p>
            ))}
          </article>

          {unlocked.length > 0 && (
            <article className="panel">
              <b className="ok">New templates</b>
              {unlocked.map((p) => (
                <div key={p} className="person">
                  <PersonSprite person={p} scale={2} />
                  <span>
                    {PEOPLE[p].name}, {PEOPLE[p].title}
                  </span>
                </div>
              ))}
            </article>
          )}

          {deaths.length > 0 && (
            <article className="panel">
              <b className="warn">Losses</b>
              {deaths.map((d, i) => (
                <div key={i} className="person">
                  <PersonSprite person={d.person} scale={2} hollow={d.hollowed} />
                  <span>
                    {PEOPLE[d.person].name} {d.hollowed ? 'turned Hollowed' : 'died'}. Reprinting costs {PEOPLE[d.person].reprint} ore.
                    {d.reaction && <em className="memory"> {d.reaction}</em>}
                  </span>
                </div>
              ))}
            </article>
          )}

          {medbay.length > 0 && (
            <article className="panel">
              <b className="warn">Med Bay</b>
              {medbay.map((m) => (
                <p key={m.person}>
                  {PEOPLE[m.person].name}: corrupted, out for {m.missions} mission(s).
                </p>
              ))}
            </article>
          )}
        </div>
      </main>
    </div>
  );
}
