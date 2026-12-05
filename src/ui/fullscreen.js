// Fullscreen with a landscape lock. The lock only works in fullscreen or an
// installed app, and not on iPhone, so every step is allowed to fail quietly.
export const canFullscreen = () =>
  Boolean(document.documentElement.requestFullscreen) && !window.matchMedia('(display-mode: standalone)').matches;

export async function goFullscreen() {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await window.screen.orientation?.lock?.('landscape');
  } catch {
    /* not supported here: the rotate notice covers it */
  }
}
