import { JSDOM } from "jsdom";
import type { ReactNode } from "react";

import { pretendPage } from "./canvas";
import { recordingPen } from "./pen";

/**
 * A pretend page to draw on. React reads the page as it loads, so this file
 * is imported before it.
 */
const { window } = new JSDOM("<!doctype html><body></body>", {
  url: "https://example.test/",
  pretendToBeVisual: true,
});

/** What the pretend page says about the device. */
export const device = { lessMotion: false };

/** jsdom lays nothing out, so nothing ever changes size. */
class StillObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

/** A sound that plays until it is paused, and is written down. */
class PretendAudio {
  static made: PretendAudio[] = [];
  loop = false;
  currentTime = 0;
  isPlaying = false;
  constructor(readonly src: string) {
    PretendAudio.made.push(this);
  }
  addEventListener() {}
  play() {
    this.isPlaying = true;
    return Promise.resolve();
  }
  pause() {
    this.isPlaying = false;
  }
}

/** The sounds that were made, newest last. */
export const sounds = PretendAudio.made;

Object.assign(window, {
  matchMedia: (query: string) => ({
    matches: query.includes("reduced-motion") && device.lessMotion,
    addEventListener() {},
    removeEventListener() {},
  }),
});
// jsdom has a canvas, and no pen for it.
Object.assign(window.HTMLCanvasElement.prototype, {
  getContext: () => recordingPen().pen,
});
Object.assign(globalThis, {
  window,
  document: window.document,
  localStorage: window.localStorage,
  getComputedStyle: window.getComputedStyle.bind(window),
  MutationObserver: window.MutationObserver,
  ResizeObserver: StillObserver,
  HTMLElement: window.HTMLElement,
  Audio: PretendAudio,
  IS_REACT_ACT_ENVIRONMENT: true,
});
pretendPage();

const { act } = await import("react");
const { createRoot } = await import("react-dom/client");

/** Draws `node` on an empty page, and lets its pictures load. */
export async function draw(node: ReactNode) {
  const room = window.document.createElement("div");
  window.document.body.replaceChildren(room);
  const root = createRoot(room);
  await act(async () => root.render(node));
  await wait();
  return {
    room,
    again: (next: ReactNode) => act(async () => root.render(next)),
    remove: () => act(async () => root.unmount()),
  };
}

/** Lets what was promised happen, and React draw what came of it. */
export const wait = () =>
  act(() => new Promise<void>((done) => setTimeout(done, 0)));

/** The button with these words, or this name. */
export function button(name: string): HTMLButtonElement {
  const found = [...window.document.querySelectorAll("button")].find(
    (one) =>
      one.textContent?.trim() === name ||
      one.getAttribute("aria-label") === name,
  );
  if (!found) throw new Error(`There is no "${name}" button.`);
  return found;
}

export async function press(target: HTMLElement) {
  await act(async () => target.click());
}

/** Picks from a list, as React hears it. */
export async function pick(target: HTMLSelectElement, value: string) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(
      window.HTMLSelectElement.prototype,
      "value",
    )!.set!.call(target, value);
    target.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
}
