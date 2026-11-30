import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A pausable stopwatch measured against the wall clock, so it stays correct
 * when the browser throttles timers (screen dimmed, app in the background).
 */
export function useStopwatch(tickMs = 100) {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startedAt = useRef<number | null>(null);
  const banked = useRef(0);

  const now = () => banked.current + (startedAt.current != null ? Date.now() - startedAt.current : 0);

  useEffect(() => {
    if (!running) return;
    const update = () => setElapsedMs(now());
    const id = window.setInterval(update, tickMs);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", update);
    };
  }, [running, tickMs]);

  const start = useCallback(() => {
    if (startedAt.current != null) return;
    startedAt.current = Date.now();
    setRunning(true);
  }, []);

  /** Pauses and returns the elapsed milliseconds. */
  const pause = useCallback(() => {
    const total = now();
    banked.current = total;
    startedAt.current = null;
    setElapsedMs(total);
    setRunning(false);
    return total;
  }, []);

  const reset = useCallback(() => {
    banked.current = 0;
    startedAt.current = null;
    setElapsedMs(0);
    setRunning(false);
  }, []);

  return { running, elapsedMs, start, pause, reset };
}
