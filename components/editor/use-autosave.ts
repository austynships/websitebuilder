"use client";

import { useEffect, useState } from "react";
import { saveDraft } from "@/lib/editor/actions";

export type SaveStatus = "saved" | "unsaved" | "saving" | "error" | "conflict";
type SaveState = { status: SaveStatus; message: string | null };

const DELAY_MS = 2000;
const RETRY_MS = 10_000;

/**
 * Saves one page's draft about 2 seconds after the last change (PRD 8.5).
 * One save at a time; each save carries the version it was based on, so a
 * newer save from another tab is detected instead of overwritten.
 */
class DraftSaver {
  private latest: string;
  private saved: string;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private inFlight = false;
  private stopped = false;
  private channel: BroadcastChannel | null = null;

  constructor(
    private pageId: string,
    public version: number,
    body: string,
    private report: (s: SaveState) => void,
  ) {
    this.latest = body;
    this.saved = body;
  }

  get dirty() {
    return !this.stopped && this.latest !== this.saved;
  }

  change(data: unknown) {
    if (this.stopped) return;
    const body = JSON.stringify(data);
    if (body === this.latest) return; // Puck can report unchanged data.
    this.latest = body;
    this.report({ status: "unsaved", message: null });
    this.schedule(DELAY_MS);
  }

  private schedule(ms: number) {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), ms);
  }

  async flush(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.stopped || this.inFlight) return;
    const body = this.latest;
    if (body === this.saved) return this.report({ status: "saved", message: null });

    this.inFlight = true;
    this.report({ status: "saving", message: null });
    try {
      const result = await saveDraft(this.pageId, this.version, JSON.parse(body));
      if (result.status === "conflict") return this.stop(result.message);
      if (result.status === "error") {
        this.report({ status: "error", message: result.message });
        return this.schedule(RETRY_MS);
      }
      this.version = result.version;
      this.saved = body;
      this.channel?.postMessage({ type: "saved", version: result.version });
    } catch {
      this.report({ status: "error", message: "Couldn't reach the server. We'll keep trying." });
      return this.schedule(RETRY_MS);
    } finally {
      this.inFlight = false;
    }
    if (this.latest !== this.saved) {
      // Edited while that save was running.
      this.report({ status: "unsaved", message: null });
      this.schedule(DELAY_MS);
    } else {
      this.report({ status: "saved", message: null });
    }
  }

  /** Stops saving for good: newer work exists elsewhere. */
  stop(message: string) {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    this.report({ status: "conflict", message });
  }

  /** Saves anything pending now; resolves true when nothing is left unsaved. */
  async saveNow(): Promise<boolean> {
    if (this.stopped) return true;
    for (let i = 0; this.inFlight && i < 100; i++) await new Promise((r) => setTimeout(r, 100));
    await this.flush();
    return this.latest === this.saved;
  }

  /** Where to announce saves, so other tabs on this page can stop. */
  connect(channel: BroadcastChannel | null) {
    this.channel = channel;
  }

  dispose() {
    if (this.timer) clearTimeout(this.timer);
  }
}

export function useAutosave(pageId: string, initialVersion: number, initialData: unknown) {
  const [state, setState] = useState<SaveState>({ status: "saved", message: null });
  const [saver] = useState(() => new DraftSaver(pageId, initialVersion, JSON.stringify(initialData), setState));
  const [otherTab, setOtherTab] = useState(false);

  // Warn before leaving with unsaved work.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (saver.dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      saver.dispose();
    };
  }, [saver]);

  // The same page open in two tabs: warn at once, and stop when the other one saves.
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const tab = crypto.randomUUID();
    const ch = new BroadcastChannel(`cr-editor:${pageId}`);
    saver.connect(ch);
    ch.onmessage = (e: MessageEvent<{ type: string; tab?: string; version?: number }>) => {
      const msg = e.data;
      if (msg.type === "hello") {
        setOtherTab(true);
        ch.postMessage({ type: "here", tab });
      } else if (msg.type === "here") {
        setOtherTab(true);
      } else if (msg.type === "bye") {
        setOtherTab(false);
      } else if (msg.type === "saved" && typeof msg.version === "number" && msg.version > saver.version) {
        saver.stop("This page was just saved in another tab.");
      }
    };
    ch.postMessage({ type: "hello", tab });
    const bye = () => ch.postMessage({ type: "bye", tab });
    window.addEventListener("pagehide", bye);
    return () => {
      bye();
      window.removeEventListener("pagehide", bye);
      saver.connect(null);
      ch.close();
    };
  }, [pageId, saver]);

  return {
    status: state.status,
    message: state.message,
    otherTab,
    onChange: (data: unknown) => saver.change(data),
    saveNow: () => saver.saveNow(),
    retry: () => saver.flush(),
  };
}
