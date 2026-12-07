import { useCallback, useEffect, useRef, useState } from 'react';
import { setMusic } from './audio/music.js';
import { createCampaign, deliverOre, finishMission, planetLearns, startMission, startNextAct } from './game/campaign.js';
import { endingOf, featsFor } from './game/data/feats.js';
import { earnFeats, syncCampaign, updateRecords } from './records.js';
import { ACTS } from './game/data/acts.js';
import { MISSIONS } from './game/data/missions/index.js';
import { MUTATIONS } from './game/data/mutations.js';
import { storyAfter, storyFor } from './game/data/story.js';
import { TRAINING, TRAINING_STEPS } from './game/data/tutorial.js';
import { createMission } from './game/engine/turn.js';
import { clearSave, loadCampaign, loadSession, loadTraining, saveCampaign, saveSession, saveTraining, setResumePoint } from './save.js';
import { markTipSeen, markTrained } from './tips.js';
import ActEnd from './ui/ActEnd.jsx';
import Debrief from './ui/Debrief.jsx';
import Dialogue from './ui/Dialogue.jsx';
import MissionScreen from './ui/MissionScreen.jsx';
import Ship from './ui/Ship.jsx';
import SquadSelect from './ui/SquadSelect.jsx';
import StoryPages from './ui/StoryPages.jsx';

// Everything after the title screen. Loaded on demand (see App.jsx); start says
// which title-screen button opened it, and onTitle goes back.
export default function Game({ start, onTitle }) {
  const [campaign, setCampaign] = useState(() => loadCampaign());
  const [screen, setScreen] = useState('boot');
  const [missionId, setMissionId] = useState(null);
  const [missionState, setMissionState] = useState(null);
  const [briefing, setBriefing] = useState(null);
  const [report, setReport] = useState(null);
  const [afterTraining, setAfterTraining] = useState('title'); // 'title' | 'campaign'
  const [trainingStep, setTrainingStep] = useState(0); // where a resumed training picks up
  const [story, setStory] = useState(null); // { queue: [story keys], next: 'ship' | 'actEnd' }

  useEffect(() => {
    if (!campaign) return;
    saveCampaign(campaign);
    syncCampaign(campaign);
  }, [campaign]);

  useEffect(() => {
    // Missions pick their own music (the boss theme in boss fights); see MissionScreen.
    if (screen !== 'mission' && screen !== 'training') setMusic('ship');
    // A reload comes straight back here instead of to the title screen.
    if (screen !== 'boot') setResumePoint(screen === 'training' ? 'training' : 'game');
  }, [screen]);

  // A saved story step that no longer applies (say, after an update) is skipped.
  useEffect(() => {
    if (screen !== 'story' || !campaign) return;
    if (!story) setScreen('ship');
    else if (!storyFor(story.queue[0], campaign)) storyDone();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, story]);

  // Do what the title-screen button asked for, once.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (start.action === 'new') newCampaign(start.difficulty);
    else if (start.action === 'training') startTraining(start.then, start.resume, start.difficulty);
    else continueCampaign();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The browser's Back button (or a swipe back) steps back inside the game instead of
  // leaving the page. Only the briefing and squad screens have somewhere to go back to.
  const back = useRef(null);
  back.current = () => {
    if (screen === 'squad') setScreen('briefing');
    else if (screen === 'briefing') setScreen('ship');
  };
  useEffect(() => {
    const guard = () => window.history.pushState({ mayaksetra: true }, '');
    guard();
    const onPop = () => {
      guard();
      back.current?.();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  function newCampaign(difficulty) {
    clearSave();
    saveSession({ screen: 'intro' });
    setCampaign(createCampaign(difficulty));
    setScreen('intro');
  }

  // Wipes the campaign and any mission in progress, and returns to the title screen.
  function resetProgress() {
    clearSave();
    saveSession(null);
    setCampaign(null);
    setMissionState(null);
    onTitle();
  }

  // The training runs on its own mission state and never touches the campaign save.
  // It is kept for the tab only (see save.js), so a reload resumes it at the same step.
  function startTraining(then, resume, difficulty) {
    const saved = resume ? loadTraining() : null;
    const training = saved?.state ? saved : { state: createMission(TRAINING, { squad: TRAINING.squad, fuel: TRAINING.fuel }), step: 0, then, difficulty };
    trainingSaved.current = training;
    saveTraining(training);
    setAfterTraining(training.then);
    setTrainingStep(training.step);
    setMissionState(training.state);
    setScreen('training');
  }

  const trainingSaved = useRef(null);
  function updateTraining(state) {
    setMissionState(state);
    trainingSaved.current = { ...trainingSaved.current, state, then: afterTraining };
    saveTraining(trainingSaved.current);
  }
  const trainingStepChanged = useCallback(
    (step) => {
      trainingSaved.current = { ...trainingSaved.current, step, then: afterTraining };
      if (trainingSaved.current.state) saveTraining(trainingSaved.current);
    },
    [afterTraining],
  );

  function leaveTraining(finished) {
    if (finished) {
      markTrained();
      TRAINING.teaches.forEach(markTipSeen);
    }
    saveTraining(null);
    setMissionState(null);
    if (afterTraining === 'campaign') newCampaign(trainingSaved.current?.difficulty);
    else onTitle();
  }

  function continueCampaign() {
    const session = loadSession();
    if (session?.screen === 'debrief' && session.report) {
      setReport(session.report);
      setMissionId(session.missionId ?? null);
      setScreen('debrief');
    } else if (session?.screen === 'story' && session.queue?.length) {
      setStory({ queue: session.queue, next: session.next });
      setScreen('story');
    } else if (session?.screen === 'intro') {
      setScreen('intro');
    } else if (session?.missionId && session.state) {
      setMissionId(session.missionId);
      setMissionState(session.state);
      setScreen('mission');
    } else {
      setScreen(campaign.actComplete ? 'actEnd' : 'ship');
    }
  }

  function pickMission(id) {
    const mission = MISSIONS[id];
    let c = campaign;
    let extra = [];
    if (mission.adaptBefore && !(c.adapted ?? []).includes(id)) {
      // From Act 2 on, the planet learns two of your tricks at a time.
      for (let k = 0; k < (c.act >= 2 ? 2 : 1); k++) {
        const res = planetLearns(c);
        c = res.campaign;
        if (res.learned) {
          const m = MUTATIONS[res.learned];
          extra.push(['VEDA', `Planet's Memory updated. ${m.name}: ${m.text}`]);
        }
      }
      c = { ...c, adapted: [...(c.adapted ?? []), id] };
      setCampaign(c);
    }
    setMissionId(id);
    setBriefing([...mission.briefing, ...extra]);
    setScreen('briefing');
  }

  function launch(squad) {
    const state = startMission(campaign, missionId, squad);
    setMissionState(state);
    saveSession({ missionId, state });
    setScreen('mission');
  }

  function updateMission(state) {
    setMissionState(state);
    saveSession({ missionId, state });
  }

  function finish(state) {
    const res = finishMission(campaign, missionId, state);
    const feats = earnFeats(featsFor({ event: 'mission', c: res.campaign, report: res.report, s: state }));
    const report = { ...res.report, feats };
    setCampaign(feats.length ? { ...res.campaign, featLog: [...(res.campaign.featLog ?? []), ...feats] } : res.campaign);
    setReport(report);
    // The debrief is saved too, so a reload can't skip the ore delivery.
    saveSession({ screen: 'debrief', report, missionId });
    setScreen('debrief');
  }

  function deliver(amount) {
    let c = deliverOre(campaign, amount);
    if (c.actComplete) c = actEnded(c);
    setCampaign(c);
    // Between missions: the mission's story scene (or log line), then the act's ending scene.
    playStories([storyAfter(missionId, c), c.actComplete ? `end:${c.act}` : null], c.actComplete ? 'actEnd' : 'ship', c);
  }

  // An act (or the whole campaign) is over, quota delivered: its feats, and a finished
  // campaign goes into the records for good.
  function actEnded(c) {
    const events = c.campaignComplete ? ['act', 'campaign'] : ['act'];
    const feats = earnFeats(events.flatMap((event) => featsFor({ event, c })));
    if (c.campaignComplete && !c.recorded) {
      const deaths = Object.values(c.roster).reduce((n, r) => n + (r.deaths ?? 0), 0);
      const entry = { at: new Date().toISOString(), difficulty: c.difficulty ?? 'normal', lowest: c.lowestDifficulty ?? c.difficulty ?? 'normal', ending: endingOf(c).name, missions: c.completed.length, deaths, wound: c.wound };
      updateRecords((r) => ({ ...r, campaigns: [...r.campaigns, entry] }));
    }
    return { ...c, recorded: c.campaignComplete || c.recorded, featLog: [...(c.featLog ?? []), ...feats], actFeats: feats };
  }

  // Plays story beats in order, then goes on to the next screen. Saved as it goes,
  // so a reload picks the story up again instead of skipping it.
  function playStories(keys, next, c = campaign) {
    const queue = keys.filter((k) => k && storyFor(k, c));
    if (!queue.length) {
      saveSession(null);
      setStory(null);
      setScreen(next);
      return;
    }
    saveSession({ screen: 'story', queue, next });
    setStory({ queue, next });
    setScreen('story');
  }

  function storyDone() {
    const [key, ...rest] = story.queue;
    setCampaign((c) => ({ ...c, storySeen: [...new Set([...(c.storySeen ?? []), key])] }));
    playStories(rest, story.next);
  }

  if (screen === 'training') {
    return (
      <MissionScreen
        key="training"
        mission={TRAINING}
        state={missionState}
        onChange={updateTraining}
        onFinish={() => leaveTraining(true)}
        coach={TRAINING_STEPS}
        coachStart={trainingStep}
        onCoachStep={trainingStepChanged}
        onQuit={() => leaveTraining(false)}
      />
    );
  }
  if (screen === 'boot' || !campaign) return null;
  if (screen === 'story') {
    const key = story?.queue[0];
    const beat = key && storyFor(key, campaign);
    return beat ? <StoryPages key={key} story={beat} onDone={storyDone} /> : null;
  }
  if (screen === 'intro') {
    const act = ACTS[campaign.act];
    // The act's opening is told in story pages when it has a scene, otherwise as dialogue.
    const intro = storyFor(`intro:${campaign.act}`, campaign);
    if (intro) {
      const done = () => {
        saveSession(null);
        setCampaign((c) => ({ ...c, storySeen: [...new Set([...(c.storySeen ?? []), `intro:${c.act}`])] }));
        setScreen('ship');
      };
      return <StoryPages key={`intro-${campaign.act}`} story={intro} onDone={done} />;
    }
    return <Dialogue key={campaign.act} title={act.final ? `Finale: ${act.title}` : `Act ${campaign.act}: ${act.title}`} subtitle={act.subtitle} lines={act.intro} onDone={() => (saveSession(null), setScreen('ship'))} doneLabel={campaign.act === 1 ? 'Board the Dhruva' : 'To the ship'} />;
  }
  if (screen === 'ship') {
    return <Ship campaign={campaign} onChange={setCampaign} onPickMission={pickMission} onActEnd={() => setScreen('actEnd')} onTitle={onTitle} onReset={resetProgress} />;
  }
  if (screen === 'briefing') {
    const m = MISSIONS[missionId];
    return <Dialogue key={missionId} title={m.title} subtitle={`${m.location} · ${m.type}`} lines={briefing} onDone={() => setScreen('squad')} doneLabel="Choose squad" />;
  }
  if (screen === 'squad') {
    return <SquadSelect campaign={campaign} mission={MISSIONS[missionId]} onLaunch={launch} onBack={() => setScreen('ship')} />;
  }
  if (screen === 'mission') {
    return <MissionScreen key={missionId} mission={MISSIONS[missionId]} state={missionState} onChange={updateMission} onFinish={finish} />;
  }
  if (screen === 'debrief') {
    return <Debrief campaign={campaign} report={report} onDeliver={deliver} />;
  }
  return (
    <ActEnd
      campaign={campaign}
      onShip={() => setScreen('ship')}
      onNew={newCampaign}
      onNextAct={() => {
        setCampaign(startNextAct(campaign));
        saveSession({ screen: 'intro' });
        setScreen('intro');
      }}
    />
  );
}
