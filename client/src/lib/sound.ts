export type Cue = "pour" | "rest" | "done";

let ctx: AudioContext | null = null;

/** Call from a tap handler: browsers only allow audio after a user gesture. */
export function unlockAudio() {
  if (typeof AudioContext === "undefined") return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

export function cue(type: Cue) {
  if ("vibrate" in navigator) {
    navigator.vibrate(type === "pour" ? [35, 50, 35] : type === "done" ? [60, 60, 60] : [40]);
  }
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const t = ctx.currentTime;
  const length = type === "done" ? 0.35 : 0.25;
  const freq = type === "pour" ? 920 : type === "done" ? 720 : 540;

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t);
  if (type === "pour") osc.frequency.linearRampToValueAtTime(freq + 180, t + 0.18);
  gain.gain.setValueAtTime(0.32, t);
  gain.gain.exponentialRampToValueAtTime(0.01, t + length);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length);
}
