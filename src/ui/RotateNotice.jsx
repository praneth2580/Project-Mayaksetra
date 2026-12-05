import { canFullscreen, goFullscreen } from './fullscreen.js';

// Shown by CSS only while the screen is in portrait: the game is landscape-only.
export default function RotateNotice() {
  return (
    <div className="rotate">
      <div className="rotate__icon">⟳</div>
      <h2>Turn your device sideways</h2>
      <p className="muted">Māyākṣetra plays in landscape.</p>
      {canFullscreen() && (
        <button className="btn btn--primary" onClick={goFullscreen}>
          Go fullscreen
        </button>
      )}
    </div>
  );
}
