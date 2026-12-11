// Minimal AbortController polyfill for WeChat Mini Game runtime (required by three@0.180+)
const g = globalThis as Record<string, unknown>;
if (typeof g.AbortController === "undefined") {
  class MiniAbortSignal {
    aborted = false;
    reason: unknown = undefined;
    private listeners = new Set<() => void>();
    addEventListener(_type: string, listener: () => void) {
      this.listeners.add(listener);
    }
    removeEventListener(_type: string, listener: () => void) {
      this.listeners.delete(listener);
    }
    _abort(reason?: unknown) {
      if (this.aborted) return;
      this.aborted = true;
      this.reason = reason;
      for (const fn of this.listeners) fn();
    }
  }
  class MiniAbortController {
    signal = new MiniAbortSignal();
    abort(reason?: unknown) {
      this.signal._abort(reason);
    }
  }
  g.AbortController = MiniAbortController;
  if (typeof g.AbortSignal === "undefined") g.AbortSignal = MiniAbortSignal;
}
