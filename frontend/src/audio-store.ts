import { createAudioPlayer, setAudioModeAsync, AudioPlayer, AudioStatus } from "expo-audio";
import { useEffect, useState } from "react";

type Listener = () => void;

type PlayerState = {
  loading: boolean;
  playing: boolean;
  positionMillis: number;
  durationMillis: number;
  currentText: string | null;
  currentTitle: string | null;
  currentUrl: string | null;
};

export type QueueItem = { url: string; title: string; text: string; key?: string };

class AudioStore {
  private player: AudioPlayer | null = null;
  private statusSub: { remove: () => void } | null = null;
  private listeners = new Set<Listener>();
  private modeReady = false;

  private nextPlayer: { url: string; player: AudioPlayer } | null = null;
  private queue: QueueItem[] = [];
  queueIndex = -1;
  currentKey: string | null = null;

  state: PlayerState = {
    loading: false,
    playing: false,
    positionMillis: 0,
    durationMillis: 0,
    currentText: null,
    currentTitle: null,
    currentUrl: null,
  };

  subscribe(l: Listener) {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }

  private set(patch: Partial<PlayerState>) {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  async ensureMode() {
    if (this.modeReady) return;
    try {
      await setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: true,
        allowsRecording: false,
      } as any);
      this.modeReady = true;
    } catch {}
  }

  private teardownPlayer() {
    try {
      this.statusSub?.remove();
    } catch {}
    this.statusSub = null;
    try {
      this.player?.remove();
    } catch {}
    this.player = null;
  }

  async load(url: string, title: string, text: string) {
    // Single-item playback clears any active queue.
    this._dropNext();
    this.queue = [];
    this.queueIndex = -1;
    this.currentKey = null;
    await this._loadUrl(url, title, text);
  }

  async loadQueue(items: QueueItem[], startIndex: number) {
    if (!items.length) return;
    this._dropNext();
    this.queue = items;
    this.queueIndex = Math.max(0, Math.min(startIndex, items.length - 1));
    const it = this.queue[this.queueIndex];
    this.currentKey = it.key ?? null;
    this.emit();
    await this._loadUrl(it.url, it.title, it.text);
  }

  private async _advanceQueue() {
    if (this.queueIndex < 0 || this.queueIndex >= this.queue.length - 1) {
      this.queue = [];
      this.queueIndex = -1;
      this.currentKey = null;
      this.set({ playing: false, positionMillis: 0 });
      return;
    }
    this.queueIndex += 1;
    const it = this.queue[this.queueIndex];
    this.currentKey = it.key ?? null;
    this.emit();
    const pre = this.nextPlayer;
    this.nextPlayer = null;
    if (pre && pre.url === it.url) {
      this.teardownPlayer();
      this.player = pre.player;
      this.set({
        loading: false, playing: false, positionMillis: 0, durationMillis: 0,
        currentUrl: it.url, currentTitle: it.title, currentText: it.text,
      });
      this._attach(pre.player);
      try {
        pre.player.play();
      } catch {}
      this._prepareNext();
      return;
    }
    try {
      pre?.player.remove();
    } catch {}
    await this._loadUrl(it.url, it.title, it.text);
  }

  private async _loadUrl(url: string, title: string, text: string) {
    await this.ensureMode();

    if (this.state.currentUrl === url && this.player) {
      try {
        this.player.play();
      } catch {}
      return;
    }

    this.teardownPlayer();
    this.set({
      loading: true,
      playing: false,
      positionMillis: 0,
      durationMillis: 0,
      currentUrl: url,
      currentTitle: title,
      currentText: text,
    });

    try {
      this.player = createAudioPlayer({ uri: url });
      this._attach(this.player);
      this.player.play();
      this._prepareNext();
    } catch (e) {
      this.set({ loading: false, playing: false });
      throw e;
    }
  }

  private _attach(player: AudioPlayer) {
    this.statusSub = player.addListener("playbackStatusUpdate", (s: AudioStatus) => {
      this.set({
        loading: !s.isLoaded,
        playing: !!s.playing,
        positionMillis: s.currentTime ? s.currentTime * 1000 : 0,
        durationMillis: s.duration ? s.duration * 1000 : 0,
      });
      if (s.didJustFinish) {
        if (this.queue.length > 0 && this.queueIndex < this.queue.length - 1) {
          this._advanceQueue();
        } else {
          try {
            this.player?.seekTo(0);
          } catch {}
          this.queue = [];
          this.queueIndex = -1;
          this.currentKey = null;
          this.set({ playing: false, positionMillis: 0 });
        }
      }
    });
  }

  // Buffer the next queue item ahead of time so the switch is gapless.
  private _prepareNext() {
    this._dropNext();
    if (this.queueIndex < 0 || this.queueIndex >= this.queue.length - 1) return;
    const nx = this.queue[this.queueIndex + 1];
    try {
      this.nextPlayer = { url: nx.url, player: createAudioPlayer({ uri: nx.url }) };
    } catch {}
  }

  private _dropNext() {
    try {
      this.nextPlayer?.player.remove();
    } catch {}
    this.nextPlayer = null;
  }

  play() {
    try {
      this.player?.play();
    } catch {}
  }
  pause() {
    try {
      this.player?.pause();
    } catch {}
  }
  toggle() {
    if (this.state.playing) this.pause();
    else this.play();
  }
  seekBy(deltaMs: number) {
    if (!this.player) return;
    const next = Math.max(0, (this.state.positionMillis + deltaMs) / 1000);
    try {
      this.player.seekTo(next);
    } catch {}
  }
  seekTo(ms: number) {
    if (!this.player) return;
    try {
      this.player.seekTo(ms / 1000);
    } catch {}
  }
  stopAndClear() {
    this._dropNext();
    this.teardownPlayer();
    this.queue = [];
    this.queueIndex = -1;
    this.currentKey = null;
    this.set({
      loading: false,
      playing: false,
      positionMillis: 0,
      durationMillis: 0,
      currentText: null,
      currentTitle: null,
      currentUrl: null,
    });
  }
}

export const audioStore = new AudioStore();

export function useAudioState() {
  const [, setTick] = useState(0);
  useEffect(() => audioStore.subscribe(() => setTick((n) => n + 1)), []);
  return audioStore.state;
}

export function formatTime(ms: number) {
  if (!isFinite(ms) || ms < 0) ms = 0;
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}
