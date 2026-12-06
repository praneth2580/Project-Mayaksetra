import { useEffect, useState } from 'react';
import { getSettings, onSettingsChange, updateSettings } from '../settings.js';
import { resetTips } from '../tips.js';

function Choice({ label, value, options, onPick }) {
  return (
    <div className="setting">
      <span>{label}</span>
      <span className="segmented">
        {options.map(([v, text]) => (
          <button key={v} className={`btn btn--small ${value === v ? 'btn--primary' : ''}`} onClick={() => onPick(v)}>
            {text}
          </button>
        ))}
      </span>
    </div>
  );
}

const ON_OFF = [
  [true, 'On'],
  [false, 'Off'],
];

export default function SettingsSheet({ onClose }) {
  const [s, setS] = useState(getSettings());
  const [tipsReset, setTipsReset] = useState(false);
  useEffect(() => onSettingsChange(setS), []);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel sheet settings" onClick={(e) => e.stopPropagation()}>
        <h2>Settings</h2>
        <Choice label="Sound effects" value={!s.muted} options={ON_OFF} onPick={(v) => updateSettings({ muted: !v })} />
        <Choice label="Music" value={s.music} options={ON_OFF} onPick={(v) => updateSettings({ music: v })} />
        <Choice label="Vibration" value={s.vibration} options={ON_OFF} onPick={(v) => updateSettings({ vibration: v })} />
        <div className="setting">
          <span>Tips</span>
          <span className="segmented">
            {ON_OFF.map(([v, text]) => (
              <button key={text} className={`btn btn--small ${s.tips === v ? 'btn--primary' : ''}`} onClick={() => updateSettings({ tips: v })}>
                {text}
              </button>
            ))}
            <button
              className="btn btn--small"
              disabled={tipsReset}
              onClick={() => {
                resetTips();
                setTipsReset(true);
              }}
            >
              {tipsReset ? 'Tips reset' : 'Show again'}
            </button>
          </span>
        </div>
        <Choice
          label="Text size"
          value={s.textSize}
          options={[
            ['normal', 'Normal'],
            ['large', 'Large'],
            ['xl', 'Extra large'],
          ]}
          onPick={(v) => updateSettings({ textSize: v })}
        />
        <Choice
          label="Colours"
          value={s.palette}
          options={[
            ['standard', 'Standard'],
            ['cb', 'Colourblind-friendly'],
          ]}
          onPick={(v) => updateSettings({ palette: v })}
        />
        <p className="muted">Vibration works on phones that support it (most Android phones). Colourblind-friendly swaps red and green for orange and blue.</p>
        <button className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </div>
    </div>
  );
}
