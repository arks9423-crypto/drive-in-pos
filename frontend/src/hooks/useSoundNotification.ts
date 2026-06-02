'use client';

import { useCallback, useRef } from 'react';

export function useSoundNotification() {
  const audioCtxRef = useRef<AudioContext | null>(null);

  const getCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return audioCtxRef.current;
  }, []);

  const playNewOrder = useCallback(() => {
    try {
      const ctx = getCtx();
      const playTone = (freq: number, startTime: number, duration = 0.15) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.4, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.start(startTime);
        osc.stop(startTime + duration);
      };
      const t = ctx.currentTime;
      playTone(880, t);
      playTone(1100, t + 0.18);
      playTone(880, t + 0.36);
    } catch { /* ignore audio errors */ }
  }, [getCtx]);

  const playOrderReady = useCallback(() => {
    try {
      const ctx = getCtx();
      const t = ctx.currentTime;
      const playTone = (freq: number, startTime: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.3);
        osc.start(startTime);
        osc.stop(startTime + 0.3);
      };
      playTone(660, t);
      playTone(880, t + 0.3);
      playTone(1100, t + 0.6);
      playTone(1320, t + 0.9);
    } catch { /* ignore */ }
  }, [getCtx]);

  return { playNewOrder, playOrderReady };
}
