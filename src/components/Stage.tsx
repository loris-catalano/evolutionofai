import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type PointerEvent as ReactPointerEvent } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import clsx from 'clsx';
import { StageContext, type StageApi, type StageState } from './StageContext';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface StageProps {
  trackWidth: number;
  reducedMotion: boolean;
  apiRef: React.MutableRefObject<StageApi | null>;
  overlay?: ReactNode;
  children: ReactNode;
}

/**
 * Pinned, horizontally scrolling stage. Vertical scroll (smoothed by Lenis)
 * is mapped by GSAP ScrollTrigger to a horizontal translation of the track.
 * Dragging with the mouse and horizontal trackpad gestures are mapped onto
 * the same scroll position, so every input shares one source of truth.
 */
export function Stage({ trackWidth, reducedMotion, apiRef, overlay, children }: StageProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const widthRef = useRef(trackWidth);
  const lenisRef = useRef<Lenis | null>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const subs = useRef(new Set<(s: StageState) => void>());
  const stateRef = useRef<StageState>({ progress: 0, left: 0, viewportWidth: 1 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ startX: number; startScroll: number; moved: boolean } | null>(null);

  useLayoutEffect(() => {
    widthRef.current = trackWidth;
  }, [trackWidth]);

  const dist = useCallback(() => Math.max(1, widthRef.current - window.innerWidth), []);

  const emit = useCallback(() => {
    const st = stRef.current;
    if (!st) return;
    const p = st.progress;
    stateRef.current = { progress: p, left: p * dist(), viewportWidth: window.innerWidth };
    subs.current.forEach((cb) => cb(stateRef.current));
  }, [dist]);

  // Lenis smooth scroll, driven by GSAP's ticker so ScrollTrigger stays in sync.
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: false,
      lerp: reducedMotion ? 1 : 0.085,
      smoothWheel: !reducedMotion,
      gestureOrientation: 'both',
      wheelMultiplier: 1,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const update = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(update);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  useGSAP(
    () => {
      const tween = gsap.to(trackRef.current, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top top',
          end: () => '+=' + dist(),
          pin: true,
          scrub: true,
          invalidateOnRefresh: true,
          anticipatePin: 1,
          onUpdate: emit,
          onRefresh: emit,
        },
      });
      stRef.current = tween.scrollTrigger ?? null;
      return () => {
        stRef.current = null;
      };
    },
    { scope: sectionRef, dependencies: [emit] },
  );

  const api = useMemo<StageApi>(
    () => ({
      scrollToTrackX(x, opts = {}) {
        const st = stRef.current;
        if (!st) return;
        const { immediate = false, center = true } = opts;
        lenisRef.current?.resize();
        const vw = window.innerWidth;
        const targetLeft = center ? x - vw / 2 : x;
        const p = gsap.utils.clamp(0, 1, targetLeft / dist());
        const y = st.start + p * dist();
        const lenis = lenisRef.current;
        if (lenis) lenis.scrollTo(y, immediate ? { immediate: true, force: true } : { duration: 1.1, force: true });
        else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
      },
      getViewport() {
        const vw = window.innerWidth;
        const left = stateRef.current.left;
        return { left, width: vw, center: left + vw / 2 };
      },
      subscribe(cb) {
        subs.current.add(cb);
        cb(stateRef.current);
        return () => subs.current.delete(cb);
      },
      refresh() {
        ScrollTrigger.refresh();
        lenisRef.current?.resize();
        emit();
      },
      scrollBy(dx) {
        const lenis = lenisRef.current;
        if (lenis) lenis.scrollTo(lenis.targetScroll + dx, { immediate: true, force: true });
        else window.scrollTo(0, window.scrollY + dx);
      },
    }),
    [dist, emit],
  );

  useLayoutEffect(() => {
    apiRef.current = api;
    return () => {
      apiRef.current = null;
    };
  }, [api, apiRef]);

  // Mouse drag → scroll. Touch keeps native vertical scrolling.
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea, [data-no-drag]')) return;
    const lenis = lenisRef.current;
    drag.current = { startX: e.clientX, startScroll: lenis ? lenis.targetScroll : window.scrollY, moved: false };
    stageRef.current?.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 3) d.moved = true;
    const lenis = lenisRef.current;
    if (lenis) lenis.scrollTo(d.startScroll - dx, { immediate: true, force: true });
    else window.scrollTo(0, d.startScroll - dx);
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    drag.current = null;
    try {
      stageRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
    setDragging(false);
  };

  return (
    <StageContext.Provider value={api}>
      <div className="pin-section" ref={sectionRef}>
        <div
          className={clsx('stage', dragging && 'is-dragging')}
          ref={stageRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="track" ref={trackRef} style={{ width: trackWidth }}>
            {children}
          </div>
          {overlay}
        </div>
      </div>
    </StageContext.Provider>
  );
}
