import { useState } from 'react';
import { QUOTA_GRACE_MISSIONS } from '../game/constants.js';
import { fuelCut, inGracePeriod, quotaExpected, quotaOnTrack, reprintCost, standingText, strikesAfter } from '../game/campaign.js';
import { featById } from '../game/data/feats.js';
import { PEOPLE } from '../game/data/people.js';
import { FeatBadge } from './CampaignSummary.jsx';
import { StatusBar } from './Ship.jsx';
import { PersonSprite } from './SpriteImg.jsx';

// endless: an Endless wave's debrief, with no quota to deliver (continueLabel names the button).
export default function Debrief({ campaign, report, onDeliver, endless = false, continueLabel = 'Continue' }) {
  const [amount, setAmount] = useState(0);
  const { outcome, bonuses, deaths, medbay, unlocked } = report;
  const expected = quotaExpected(campaign);
  const after = campaign.quota.delivered + amount;
  const onTrack = quotaOnTrack(campaign, after);
  const next = strikesAfter(campaign, after);
  const grace = inGracePeriod(campaign); // this debrief's delivery is not judged
  const outlook = grace
    ? `Grace period: the Consortium first judges your deliveries at the end of mission ${QUOTA_GRACE_MISSIONS}.`
    : next === 0
      ? 'The Consortium is satisfied.'
      : standingText(next);

  return (
    <div className="screen">
      <header className="topbar">
        <div>
          <p className="muted">{report.mission.title} · Debrief</p>
          <h1>{outcome.title}</h1>
        </div>
        <div className="topbar__actions">
          <button className="btn btn--primary" onClick={() => onDeliver(amount)}>
            {endless ? continueLabel : amount ? `Deliver ${amount} ore and continue` : 'Keep all ore and continue'}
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

          {(report.feats ?? []).length > 0 && (
            <article className="panel">
              <b className="ok">Feat{report.feats.length > 1 ? 's' : ''} earned</b>
              <div className="feats feats--small">
                {report.feats.map((id) => featById[id] && <FeatBadge key={id} feat={featById[id]} earned />)}
              </div>
            </article>
          )}

          {!endless && (
            <article className="panel">
              <b>Consortium quota</b>
              <StatusBar campaign={campaign} />
              <p className="muted">
                About {expected} expected by now. Falling behind earns a warning, then a final warning, then fuel cuts that grow a turn at a time. Catching up undoes them. Ore you keep pays for reprints.
              </p>
              <div className="stepper">
                <button className="btn" onClick={() => setAmount(Math.max(0, amount - 1))}>
                  −
                </button>
                <b>{amount}</b>
                <button className="btn" onClick={() => setAmount(Math.min(campaign.ore, amount + 1))}>
                  +
                </button>
                <span className={onTrack ? 'ok' : 'warn'}>
                  → {after}/{campaign.quota.target} {onTrack ? 'on track' : 'behind'}
                </span>
              </div>
              <p className={next >= 3 && !grace ? 'warn' : next > 0 && !grace ? 'sev-severe' : 'ok'}>
                {outlook}
                {!grace && fuelCut(next) > 0 ? ` Next mission: ${fuelCut(next)} less fuel.` : ''}
              </p>
            </article>
          )}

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
                    {PEOPLE[d.person].name} {d.hollowed ? 'turned Hollowed' : 'died'}. Reprinting costs {reprintCost(campaign, d.person)} ore.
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
