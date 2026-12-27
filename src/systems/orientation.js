function getMediaQuery(query) {
  if (typeof globalThis.matchMedia !== 'function') return null;
  try {
    return globalThis.matchMedia(query);
  } catch {
    return null;
  }
}

export function isTouchDevice() {
  const pointerQuery = getMediaQuery('(pointer: coarse)');
  const coarsePointer = pointerQuery?.matches === true;
  const touchPoints = Number(globalThis.navigator?.maxTouchPoints ?? 0);
  return coarsePointer || (Number.isFinite(touchPoints) && touchPoints > 0);
}

export async function requestLandscapeMode() {
  const results = { fullscreen: false, orientation: false };
  if (!isTouchDevice()) return results;

  const doc = globalThis.document;
  if (!doc) return results;

  try {
    if (!doc.fullscreenElement && typeof doc.documentElement?.requestFullscreen === 'function') {
      await doc.documentElement.requestFullscreen({ navigationUI: 'hide' });
      results.fullscreen = true;
    }
  } catch (error) {
    console.info('Fullscreen is not available in this browser context.', error);
  }

  try {
    const orientation = globalThis.screen?.orientation;
    if (typeof orientation?.lock === 'function') {
      await orientation.lock('landscape');
      results.orientation = true;
    }
  } catch (error) {
    // Android browsers may only permit orientation locking for installed apps or fullscreen contexts.
    console.info('Landscape lock is not supported here; the rotate-phone overlay remains active.', error);
  }
  return results;
}

export function watchOrientation(onChange) {
  if (typeof onChange !== 'function') return () => {};

  const update = () => {
    const orientationQuery = getMediaQuery('(orientation: landscape)');
    onChange({
      landscape: orientationQuery?.matches === true,
      touch: isTouchDevice()
    });
  };

  const add = globalThis.addEventListener;
  const remove = globalThis.removeEventListener;
  if (typeof add === 'function') {
    add.call(globalThis, 'orientationchange', update);
    add.call(globalThis, 'resize', update);
  }
  update();

  return () => {
    if (typeof remove === 'function') {
      remove.call(globalThis, 'orientationchange', update);
      remove.call(globalThis, 'resize', update);
    }
  };
}
