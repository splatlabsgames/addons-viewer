/**
 * What a page has and Node hasn't, for the view: pictures that load at once,
 * animation frames that come when a test says, and a canvas with a pen that
 * writes down what it drew.
 */
import { recordingPen } from "./pen";

/** Files whose name has this in it don't load. */
export const BROKEN = "broken";

class PretendImage {
  decoding = "";
  naturalWidth = 64;
  naturalHeight = 16;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  set src(address: string) {
    queueMicrotask(() =>
      address.includes(BROKEN) ? this.onerror?.() : this.onload?.(),
    );
  }
}

class StillObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

let waiting = new Map<number, (time: number) => void>();
let nextId = 1;

/** The frames that were asked for, and not given or taken back yet. */
export const frames = {
  get count() {
    return waiting.size;
  },
  /** Gives each its frame, at this time in milliseconds. */
  run(time: number) {
    const now = waiting;
    waiting = new Map();
    for (const each of now.values()) each(time);
  },
  clear() {
    waiting = new Map();
  },
};

/** Puts the pretend parts on a page, or on Node itself. */
export function pretendPage(page: object = globalThis) {
  Object.assign(page, {
    Image: PretendImage,
    devicePixelRatio: 1,
    requestAnimationFrame(then: (time: number) => void) {
      waiting.set(nextId, then);
      return nextId++;
    },
    cancelAnimationFrame: (id: number) => void waiting.delete(id),
  });
  if (!("ResizeObserver" in page))
    Object.assign(page, { ResizeObserver: StillObserver });
  if (!("getComputedStyle" in page))
    Object.assign(page, { getComputedStyle: () => ({ fontFamily: "" }) });
}

/** A canvas of 320 by 180 that draws with a recording pen. */
export function pretendCanvas() {
  const recorded = recordingPen();
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => recorded.pen,
    getBoundingClientRect: () => ({ width: 320, height: 180 }),
  } as unknown as HTMLCanvasElement;
  return { canvas, ...recorded };
}

/** Lets what was promised happen: pictures load in a later turn. */
export const settle = () => new Promise<void>((done) => setTimeout(done, 0));
