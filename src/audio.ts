export const cues = ["tap", "shake", "die", "step-a", "step-b", "card", "camel-call", "camel-reply"] as const;
export type Cue = (typeof cues)[number];

export type Voice = { play(): boolean | Promise<unknown> | void; stop(): void };
export function soundBank(
  create: (path: string, loop?: boolean) => Voice,
  preference: { read(): boolean; save(enabled: boolean): void },
) {
  const voices = new Map<Cue, Voice>();
  for (const cue of cues) {
    try {
      voices.set(cue, create("stock/" + cue + ".wav"));
    } catch {
      // Some devices can render the game even when audio is unavailable.
    }
  }
  let music: Voice | undefined;
  let enabled = true;
  let playing = false;
  let paused = false;
  try { enabled = preference.read(); } catch { /* Storage is optional. */ }
  try { music = create("stock/oasis.m4a", true); } catch { /* Audio is optional. */ }
  function updateMusic() {
    if (enabled && !paused) {
      if (playing) return;
      playing = true;
      try {
        const res = music?.play();
        if (res && typeof (res as Promise<unknown>).catch === "function") {
          (res as Promise<unknown>).catch(() => {
            playing = false;
          });
        }
      } catch {
        playing = false;
      }
    } else {
      playing = false;
      music?.stop();
    }
  }
  // 进入游戏立即尝试播放背景音乐；若浏览器受自动播放策略拦截，首次交互时自动补播。
  updateMusic();
  return {
    get musicEnabled() { return enabled; },
    interact() {
      if (!playing) updateMusic();
    },
    toggleMusic() {
      enabled = !enabled;
      try { preference.save(enabled); } catch { /* Keep the session preference. */ }
      updateMusic();
    },
    pauseMusic(value: boolean) {
      paused = value;
      updateMusic();
    },
    play(cue: Cue) { voices.get(cue)?.play(); },
    stopEntrance() {
      voices.get("camel-call")?.stop();
      voices.get("camel-reply")?.stop();
    },
    stop() { for (const voice of voices.values()) voice.stop(); },
  };
}
