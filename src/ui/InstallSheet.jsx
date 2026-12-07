import { platform, useInstall } from './useInstall.js';

// The share icon on iPhone and iPad: a box with an arrow pointing up out of it.
const ShareIcon = () => (
  <svg className="install__glyph" viewBox="0 0 16 16" aria-label="Share">
    <path d="M8 1v9M5 4l3-3 3 3" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <path d="M4 7H3v8h10V7h-1" fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

// Step-by-step instructions for browsers that don't offer a one-tap install.
function steps({ device, browser }) {
  if (device === 'ios') {
    return [
      <>
        Tap the <b>Share</b> button <ShareIcon /> {browser === 'safari' ? 'at the bottom of the screen' : 'in the address bar or menu'}.
      </>,
      <>
        Scroll down and tap <b>Add to Home Screen</b>.
      </>,
      <>
        Tap <b>Add</b>. The game opens full screen from your home screen.
      </>,
    ];
  }
  if (device === 'android') {
    if (browser === 'samsung') return [<>Tap the menu <b>≡</b> at the bottom.</>, <>Tap <b>Add page to</b>, then <b>Home screen</b>.</>];
    if (browser === 'firefox') return [<>Tap the menu <b>⋮</b>.</>, <>Tap <b>Install</b> (or <b>Add to Home screen</b>).</>];
    return [<>Tap the menu <b>⋮</b> at the top right.</>, <>Tap <b>Install app</b> (or <b>Add to Home screen</b>).</>, <>Tap <b>Install</b>.</>];
  }
  if (browser === 'firefox') return [<>Firefox on computers can't install web apps.</>, <>Open this page in <b>Chrome</b> or <b>Edge</b>, then use their install button.</>];
  if (browser === 'safari') return [<>In the menu bar, choose <b>File</b>, then <b>Add to Dock</b>.</>];
  return [
    <>
      Click the <b>install icon</b> at the right end of the address bar (a screen with a down arrow).
    </>,
    <>
      Or open the menu <b>⋮</b> and choose <b>Install Māyākṣetra</b>.
    </>,
  ];
}

// The install popup: what installing gives you, then a one-tap install where the
// browser offers it, or the steps for this device where it doesn't.
export default function InstallSheet({ onClose }) {
  const { canPrompt, install, installed } = useInstall();
  const where = platform();

  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel sheet install" onClick={(e) => e.stopPropagation()}>
        <div className="install__head">
          <img className="install__icon" src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" />
          <div>
            <h2>Install Māyākṣetra</h2>
            <p className="muted">Free, no store, about 1 MB.</p>
          </div>
        </div>
        {installed ? (
          <p className="ok">It's already installed. Open it from your home screen or app list.</p>
        ) : (
          <>
            <ul className="install__perks">
              <li>Full screen in landscape, with no browser bars</li>
              <li>An icon on your home screen</li>
              <li>Plays offline, anywhere</li>
            </ul>
            {canPrompt ? (
              <button
                className="btn btn--primary install__go"
                onClick={async () => {
                  if (await install()) onClose();
                }}
              >
                Install now
              </button>
            ) : (
              <ol className="install__steps">
                {steps(where).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}
          </>
        )}
        <button className="btn" onClick={onClose}>
          {installed ? 'Close' : 'Not now'}
        </button>
      </div>
    </div>
  );
}
