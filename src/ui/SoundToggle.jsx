import { useEffect, useState } from 'react';
import { isMuted, onMuteChange, play, setMuted } from '../audio/sfx.js';
import { Icon } from './icons.jsx';

export default function SoundToggle({ className = 'btn btn--small btn--icon' }) {
  const [muted, setState] = useState(isMuted());
  useEffect(() => onMuteChange(setState), []);
  return (
    <button
      className={className}
      data-sfx="none"
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      title={muted ? 'Sound off' : 'Sound on'}
      onClick={() => {
        setMuted(!muted);
        if (muted) setTimeout(() => play('select'), 30);
      }}
    >
      <Icon name={muted ? 'mute' : 'sound'} size={14} className={muted ? 'sev-muted' : ''} />
    </button>
  );
}
