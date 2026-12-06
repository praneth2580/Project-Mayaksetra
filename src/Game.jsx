import { useEffect, useRef, useState } from 'react';
import { setMusic } from './audio/music.js';
import { createCampaign, deliverOre, finishMission, planetLearns, startMission, startNextAct } from './game/campaign.js';
import { ACTS } from './game/data/acts.js';
import { MISSIONS } from './game/data/missions/index.js';
import { MUTATIONS } from './game/data/mutations.js';
import { TRAINING, TRAINING_STEPS } from './game/data/tutorial.js';
import { createMission } from './game/engine/turn.js';
import { clearSave, loadCampaign, loadSession, saveCampaign, saveSession } from './save.js';
import { markTipSeen, markTrained } from './tips.js';
import ActEnd from './ui/ActEnd.jsx';
import Debrief from './ui/Debrief.jsx';
import Dialogue from './ui/Dialogue.jsx';
import MissionScreen from './ui/MissionScreen.jsx';
import Ship from './ui/Ship.jsx';
import SquadSelect from './ui/SquadSelect.jsx';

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

  useEffect(() => {
    if (campaign) saveCampaign(campaign);
  }, [campaign]);

  useEffect(() => {
    setMusic(screen === 'mission' || screen === 'training' ? 'mission' : 'ship');
  }, [screen]);

  // Do what the title-screen button asked for, once.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (start.action === 'new') newCampaign();
    else if (start.action === 'training') startTraining(start.then);
    else continueCampaign();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function newCampaign() {
    clearSave();
    saveSession(null);
    setCampaign(createCampaign());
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
  function startTraining(then) {
    setAfterTraining(then);
    setMissionState(createMission(TRAINING, { squad: TRAINING.squad, fuel: TRAINING.fuel }));
    setScreen('training');
  }

  function leaveTraining(finished) {
    if (finished) {
      markTrained();
      TRAINING.teaches.forEach(markTipSeen);
    }
    setMissionState(null);
    if (afterTraining === 'campaign') newCampaign();
    else onTitle();
  }

  function continueCampaign() {
    const session = loadSession();
    if (session?.missionId && session.state) {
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
    setCampaign(res.campaign);
    setReport(res.report);
    saveSession(null);
    setScreen('debrief');
  }

  function deliver(amount) {
    const c = deliverOre(campaign, amount);
    setCampaign(c);
    setScreen(c.actComplete ? 'actEnd' : 'ship');
  }

  if (screen === 'training') {
    return <MissionScreen key="training" mission={TRAINING} state={missionState} onChange={setMissionState} onFinish={() => leaveTraining(true)} coach={TRAINING_STEPS} onQuit={() => leaveTraining(false)} />;
  }
  if (screen === 'boot' || !campaign) return null;
  if (screen === 'intro') {
    const act = ACTS[campaign.act];
    return <Dialogue key={campaign.act} title={`Act ${campaign.act}: ${act.title}`} subtitle={act.subtitle} lines={act.intro} onDone={() => setScreen('ship')} doneLabel={campaign.act === 1 ? 'Board the Dhruva' : 'To the ship'} />;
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
        setScreen('intro');
      }}
    />
  );
}
