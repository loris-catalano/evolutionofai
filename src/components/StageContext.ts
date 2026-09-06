import { createContext, useContext } from 'react';

export interface StageState {
  /** 0..1 progress through the pinned section */
  progress: number;
  /** track-space x of the viewport's left edge */
  left: number;
  viewportWidth: number;
}

export interface StageApi {
  scrollToTrackX(x: number, opts?: { immediate?: boolean; center?: boolean }): void;
  /** Scroll by a raw pixel delta, no easing. Used by minimap dragging. */
  scrollBy(dx: number): void;
  getViewport(): { left: number; width: number; center: number };
  subscribe(cb: (s: StageState) => void): () => void;
  refresh(): void;
}

export const StageContext = createContext<StageApi | null>(null);

export function useStage(): StageApi {
  const ctx = useContext(StageContext);
  if (!ctx) throw new Error('useStage must be used inside <Stage>');
  return ctx;
}
