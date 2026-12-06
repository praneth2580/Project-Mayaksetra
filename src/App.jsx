import { lazy, Suspense, useEffect, useState } from 'react';
import { setMusic } from './audio/music.js';
import { clearSave, loadCampaign, resumePoint, saveSession, setResumePoint } from './save.js';
import RotateNotice from './ui/RotateNotice.jsx';
import Title from './ui/Title.jsx';

// The title screen is all the first download needs. The game itself (rules,
// story, art and every other screen) comes in its own files, fetched in the
// background once the title is up, so it's usually ready before the first tap
// and the offline cache holds all of it.
const loadGame = () => import('./Game.jsx');
const Game = lazy(loadGame);

function whenIdle(fn) {
  if ('requestIdleCallback' in window) requestIdleCallback(fn, { timeout: 2000 });
  else setTimeout(fn, 500);
}

// After a reload, go straight back to where the player was (see save.js).
function resumeStart() {
  const point = resumePoint();
  if (point === 'training') return { action: 'training', then: 'title', resume: true };
  if (point === 'game' && loadCampaign()) return { action: 'continue' };
  return null;
}

export default function App() {
  const [start, setStart] = useState(resumeStart); // null: title screen; else { action, then, resume }
  const [hasSave, setHasSave] = useState(() => Boolean(loadCampaign()));

  useEffect(() => whenIdle(loadGame), []);

  useEffect(() => {
    if (!start) setMusic('ship');
  }, [start]);

  function backToTitle() {
    setResumePoint(null);
    setHasSave(Boolean(loadCampaign()));
    setStart(null);
  }

  // Wipes the campaign and any mission in progress.
  function resetProgress() {
    clearSave();
    saveSession(null);
    setHasSave(false);
  }

  return (
    <>
      {start ? (
        <Suspense fallback={<div className="screen loading muted">Loading…</div>}>
          <Game start={start} onTitle={backToTitle} />
        </Suspense>
      ) : (
        <Title
          hasSave={hasSave}
          onContinue={() => setStart({ action: 'continue' })}
          onNew={() => setStart({ action: 'new' })}
          onReset={resetProgress}
          onTraining={(then) => setStart({ action: 'training', then })}
        />
      )}
      <RotateNotice />
    </>
  );
}
