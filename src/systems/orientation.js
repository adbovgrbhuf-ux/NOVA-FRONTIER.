export function isTouchDevice() {
  return matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
}

export async function requestLandscapeMode() {
  const results = { fullscreen: false, orientation: false };
  if (!isTouchDevice()) return results;

  try {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      results.fullscreen = true;
    }
  } catch (error) {
    console.info('Fullscreen is not available in this browser context.', error);
  }

  try {
    if (screen.orientation?.lock) {
      await screen.orientation.lock('landscape');
      results.orientation = true;
    }
  } catch (error) {
    // Android browsers may only permit orientation locking for installed apps or fullscreen contexts.
    console.info('Landscape lock is not supported here; the rotate-phone overlay remains active.', error);
  }
  return results;
}

export function watchOrientation(onChange) {
  const update = () => onChange?.({
    landscape: matchMedia('(orientation: landscape)').matches,
    touch: isTouchDevice()
  });
  addEventListener('orientationchange', update);
  addEventListener('resize', update);
  update();
  return () => {
    removeEventListener('orientationchange', update);
    removeEventListener('resize', update);
  };
}
