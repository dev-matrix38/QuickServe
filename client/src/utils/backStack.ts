import { useEffect, useId, useRef } from 'react';

export interface BackEntry {
  id: string;
  handler: () => void;
}

const backStack: BackEntry[] = [];
let popstateInitialized = false;

function ensureBrowserGuard() {
  if (typeof window === 'undefined') return;
  try {
    if (!window.history.state?.qsAppGuard) {
      window.history.pushState({ qsAppGuard: true }, '');
    }
  } catch {
    // Ignore in restricted environments
  }
}

export function initBrowserPopstateSync() {
  if (typeof window === 'undefined' || popstateInitialized) return;
  popstateInitialized = true;

  window.addEventListener('popstate', () => {
    if (backStack.length > 0) {
      const hadMoreStepsBelow = backStack.length > 1;
      triggerBackNavigation();
      if (hadMoreStepsBelow) {
        ensureBrowserGuard();
      }
    }
  });
}

export function pushBackEntry(id: string, handler: () => void) {
  initBrowserPopstateSync();
  const idx = backStack.findIndex((item) => item.id === id);
  if (idx !== -1) {
    backStack.splice(idx, 1);
  }
  backStack.push({ id, handler });
  ensureBrowserGuard();
}

export function removeBackEntry(id: string) {
  const idx = backStack.findIndex((item) => item.id === id);
  if (idx !== -1) {
    backStack.splice(idx, 1);
  }
}

export function triggerBackNavigation(): boolean {
  if (backStack.length === 0) return false;
  const top = backStack[backStack.length - 1];
  try {
    top.handler();
    return true;
  } catch (err) {
    console.warn('Back handler error:', err);
    return false;
  }
}

export function getBackStackDepth(): number {
  return backStack.length;
}

/**
 * Registers a LIFO back handler whenever `active` is true.
 * Deepest / most recently opened screen, step, or modal is always popped first.
 */
export function useBackHandler(active: boolean, onBack: () => void, customId?: string) {
  const autoId = useId();
  const entryId = customId || autoId;
  const handlerRef = useRef(onBack);
  handlerRef.current = onBack;

  useEffect(() => {
    if (!active) {
      removeBackEntry(entryId);
      return;
    }

    pushBackEntry(entryId, () => {
      handlerRef.current();
    });

    return () => {
      removeBackEntry(entryId);
    };
  }, [active, entryId]);
}
