import { favouriteClone } from '../game/campaign.js';
import { ACTS } from '../game/data/acts.js';
import { DIFFICULTIES } from '../game/difficulty.js';
import { endingOf, featById } from '../game/data/feats.js';
import { MISSIONS } from '../game/data/missions/index.js';
import { PEOPLE } from '../game/data/people.js';
import { PersonSprite } from './SpriteImg.jsx';

// Every delivery the campaign made, act by act.
const delivered = (c) => (c.actHistory ?? []).reduce((n, a) => n + a.delivered, 0) + c.quota.delivered;

// The end-of-campaign summary, under the ending: how it went, in numbers, and the road there.
export default function CampaignSummary({ campaign: c }) {
  const st = c.stats;
  const deaths = Object.values(c.roster).reduce((n, r) => n + (r.deaths ?? 0), 0);
  const hollowed = (c.memorial ?? []).filter((m) => m.hollowed).length;
  const fav = favouriteClone(c);
  const [mostDied, mostDeaths] = Object.entries(c.roster).reduce((best, [id, r]) => ((r.deaths ?? 0) > best[1] ? [id, r.deaths] : best), [null, 0]);
  const diff = DIFFICULTIES[c.difficulty] ?? DIFFICULTIES.normal;
  const lowered = c.lowestDifficulty && c.lowestDifficulty !== c.difficulty;

  const numbers = [
    ['Missions', c.completed.length],
    ['Turns played', st.turns],
    ['Enemies destroyed', st.kills],
    ['Bosses brought down', st.bossKills?.length],
    ['Pushes and pulls', (st.pushes ?? 0) + (st.pulls ?? 0)],
    ['Killed by the planet', (st.shiftKills ?? 0) + (st.chasmKills ?? 0)],
    ['Ore mined', st.oreMined],
    ['Ore delivered', delivered(c)],
    ['Clone deaths', deaths],
    ['Turned Hollowed', hollowed],
    ['Templates', Object.keys(c.roster).length],
    ['Planet Wound', c.wound],
    ['Tricks it learned', c.mutations.length],
  ].filter(([, v]) => v !== undefined);

  // The road through the campaign, grouped by act.
  const byAct = {};
  for (const m of c.completed) {
    const act = MISSIONS[m.id]?.act ?? 1;
    (byAct[act] ??= []).push(m);
  }

  return (
    <>
      <article className="panel summary__head">
        <p className="muted">Ending</p>
        <h2>{endingOf(c).name}</h2>
        <p className="muted">
          Played on {diff.name}
          {lowered ? `, turned down to ${DIFFICULTIES[c.lowestDifficulty].name} at one point` : ''}.
        </p>
      </article>

      <article className="panel">
        <b>The campaign in numbers</b>
        <div className="summary__stats">
          {numbers.map(([label, v]) => (
            <span key={label} className="summary__stat">
              <b>{v}</b>
              <span className="muted">{label}</span>
            </span>
          ))}
        </div>
      </article>

      {(fav || mostDied) && (
        <article className="panel">
          <b>The crew</b>
          {fav && PEOPLE[fav] && (
            <div className="person">
              <PersonSprite person={fav} scale={2} />
              <span>
                <b>{PEOPLE[fav].name}</b> was on the front line most: {st.actions[fav]} actions.
              </span>
            </div>
          )}
          {mostDied && PEOPLE[mostDied] && (
            <div className="person">
              <PersonSprite person={mostDied} scale={2} />
              <span>
                <b>{PEOPLE[mostDied].name}</b> died {mostDeaths} time{mostDeaths === 1 ? '' : 's'}, more than anyone, and remembers every one.
              </span>
            </div>
          )}
        </article>
      )}

      <article className="panel">
        <b>The road here</b>
        {Object.entries(byAct).map(([act, list]) => {
          const hist = (c.actHistory ?? []).find((h) => h.act === Number(act));
          return (
            <div key={act} className="summary__act">
              <span className="label">
                {ACTS[act].final ? 'Finale' : `Act ${act}`}: {ACTS[act].title}
                {hist?.target ? ` · quota ${hist.delivered}/${hist.target}` : ''}
              </span>
              <span className="muted">{list.map((m) => `${MISSIONS[m.id]?.title ?? m.id}: ${m.outcome}`).join(' → ')}</span>
            </div>
          );
        })}
      </article>

      {(c.featLog ?? []).length > 0 && (
        <article className="panel">
          <b>New feats this campaign</b>
          <div className="feats feats--small">
            {c.featLog.map((id) => featById[id] && <FeatBadge key={id} feat={featById[id]} earned />)}
          </div>
        </article>
      )}
    </>
  );
}

export function FeatBadge({ feat, earned }) {
  return (
    <span className={`feat ${earned ? 'feat--earned' : ''}`}>
      <b>
        {earned ? '★' : '☆'} {feat.name}
      </b>
      <span className="muted">{feat.text}</span>
    </span>
  );
}
