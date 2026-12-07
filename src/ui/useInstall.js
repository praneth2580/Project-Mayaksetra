import { useEffect, useState } from 'react';

// The browser fires this once it decides the app is installable (Chrome, Edge, Android).
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredPrompt = event;
  window.dispatchEvent(new Event('mayaksetra:installable'));
});

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

// Which device and browser, so the install popup can give the right steps.
export function platform() {
  const ua = window.navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1);
  const android = /android/i.test(ua);
  const browser = /samsungbrowser/i.test(ua) ? 'samsung' : /firefox|fxios/i.test(ua) ? 'firefox' : /edg/i.test(ua) ? 'edge' : /crios|chrome/i.test(ua) ? 'chrome' : /safari/i.test(ua) ? 'safari' : 'other';
  return { device: ios ? 'ios' : android ? 'android' : 'desktop', browser };
}

// Install state: a real prompt where the browser offers one, and whether we're installed already.
export function useInstall() {
  const [canPrompt, setCanPrompt] = useState(Boolean(deferredPrompt));
  const [installed, setInstalled] = useState(isStandalone());

  useEffect(() => {
    const onInstallable = () => setCanPrompt(true);
    const onInstalled = () => {
      deferredPrompt = null;
      setCanPrompt(false);
      setInstalled(true);
    };
    window.addEventListener('mayaksetra:installable', onInstallable);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('mayaksetra:installable', onInstallable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // Shows the browser's own install prompt. Returns true if the player accepted.
  async function install() {
    if (!deferredPrompt) return false;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    deferredPrompt = null;
    setCanPrompt(false);
    return outcome === 'accepted';
  }

  // The Install button: the browser's own install prompt when it offers one,
  // otherwise explain() shows the steps for this device.
  async function installOrExplain(explain) {
    if (deferredPrompt) return install();
    explain();
    return false;
  }

  return { canPrompt, install, installOrExplain, installed };
}
