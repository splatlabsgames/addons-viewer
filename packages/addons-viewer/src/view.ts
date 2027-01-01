/**
 * Shows an addon's scenes on a canvas: loads each scene's pictures, draws it,
 * and plays what moves. It draws only while something moves.
 */
import {
  drawBackground,
  drawChecks,
  drawPicture,
  drawPose,
  drawScreenStill,
  type View,
} from "./draw";
import { loadPictures, type Loaded } from "./load";
import { fitInto, poseFrame } from "./math";
import { sceneFiles, type Scene } from "./scenes";

export type AddonViewSource = {
  scenes: readonly Scene[];
  /** The address of one of the addon's files. */
  url: (file: string) => string;
  /** Nothing moves until `play` is called. */
  still?: boolean;
};

export type AddonViewState = {
  scene: string | null;
  pose: string | null;
  /** Something on the canvas can move. */
  moves: boolean;
  playing: boolean;
  /** The frame of the pose that shows, from 0. */
  frame: number;
  frames: number;
  loading: boolean;
  /** The scene's pictures that couldn't be loaded. */
  missing: string[];
};

export type AddonView = {
  readonly state: AddonViewState;
  /** Shows a scene, and one of its poses: its first, if none is named. */
  show(scene: string, pose?: string): void;
  play(): void;
  pause(): void;
  /** Calls `listener` when the state changes. Returns what stops it. */
  watch(listener: (state: AddonViewState) => void): () => void;
  destroy(): void;
};

/** Round a view that isn't the canvas's shape. */
const BARS = "#000000";
/** How much of the canvas a pose and a picture may fill. */
const POSE_ROOM = 0.8;
const PICTURE_ROOM = 0.9;
/** A pose when its addon doesn't say. */
const USUAL_FPS = 8;
/** How long a pose that plays once holds its last frame, in seconds. */
const HOLD = 1;
/** How far a background's view moves in a second, in a view 576 high. */
const CAMERA_SPEED = 90;
const CAMERA_VIEW = 576;
const NO_PICTURES: Loaded = { pictures: new Map(), missing: [] };

/** The middle part of a room: `share` of each side. */
const roomIn = (width: number, height: number, share: number): View => ({
  left: Math.round((width * (1 - share)) / 2),
  top: Math.round((height * (1 - share)) / 2),
  width: width * share,
  height: height * share,
});

/** A view of 16 by 9, as big as fits. */
function wideView(width: number, height: number): View {
  const { scale, left, top } = fitInto(16, 9, width, height, false);
  return { left, top, width: 16 * scale, height: 9 * scale };
}

export function createAddonView(
  canvas: HTMLCanvasElement,
  { scenes, url, still = false }: AddonViewSource,
): AddonView {
  const pen = canvas.getContext("2d");
  const listeners = new Set<(state: AddonViewState) => void>();
  const loaded = new Map<string, Loaded>();
  let state: AddonViewState = {
    scene: null,
    pose: null,
    moves: false,
    playing: !still,
    frame: 0,
    frames: 1,
    loading: false,
    missing: [],
  };
  /** How long the scene has played, in seconds. */
  let seconds = 0;
  let lastTime: number | null = null;
  let request: number | null = null;
  let isGone = false;

  const change = (to: Partial<AddonViewState>) => {
    const keys = Object.keys(to) as (keyof AddonViewState)[];
    if (keys.every((key) => state[key] === to[key])) return;
    state = { ...state, ...to };
    for (const listener of [...listeners]) listener(state);
  };
  const sceneNow = () => scenes.find(({ id }) => id === state.scene);
  const poseOf = (scene: Scene | undefined, name: string | null) =>
    scene?.is === "poses"
      ? (scene.pictures.poses.find((pose) => pose.name === name) ??
        scene.pictures.poses[0])
      : undefined;

  function draw() {
    if (!pen || isGone) return;
    const box = canvas.getBoundingClientRect();
    const dots = globalThis.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(box.width * dots));
    const height = Math.max(1, Math.round(box.height * dots));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const scene = sceneNow();
    const { pictures } = (scene && loaded.get(scene.id)) ?? NO_PICTURES;
    pen.globalAlpha = 1;
    if (!scene) {
      pen.clearRect(0, 0, width, height);
    } else if (scene.is === "poses") {
      drawChecks(pen, 0, 0, width, height);
      const pose = poseOf(scene, state.pose);
      const block = scene.pictures;
      const frames = pose?.frames ?? 1;
      const fps = block.fps ?? USUAL_FPS;
      // One that plays once holds its end for a moment, and plays again.
      const frame =
        pose?.loop === false
          ? poseFrame(frames, fps, false, seconds % (frames / fps + HOLD))
          : poseFrame(frames, fps, true, seconds);
      const picture = pose && pictures.get(pose.file);
      if (picture) {
        const room = roomIn(width, height, POSE_ROOM);
        const { scale, left, top } = fitInto(
          block.width,
          block.height,
          room.width,
          room.height,
          block.smooth !== true,
        );
        drawPose(pen, picture, block, frame, {
          left: room.left + left,
          top: room.top + top,
          scale,
        });
      }
      change({ frame, frames });
    } else if (scene.is === "picture") {
      drawChecks(pen, 0, 0, width, height);
      const picture = pictures.get(scene.file);
      if (picture)
        drawPicture(pen, picture, roomIn(width, height, PICTURE_ROOM));
    } else {
      pen.fillStyle = BARS;
      pen.fillRect(0, 0, width, height);
      const view = wideView(width, height);
      if (scene.is === "background")
        drawBackground(
          pen,
          scene.background,
          pictures,
          view,
          seconds * CAMERA_SPEED * (view.height / CAMERA_VIEW),
        );
      else
        drawScreenStill(
          pen,
          scene.screen,
          pictures,
          view,
          getComputedStyle(canvas).fontFamily || "sans-serif",
        );
    }
  }

  function tick(time: number) {
    request = null;
    if (isGone) return;
    if (lastTime !== null) seconds += Math.max(0, time - lastTime) / 1_000;
    lastTime = time;
    draw();
    go();
  }
  /** Asks for the next frame, while something moves and it is playing. */
  function go() {
    if (request !== null || isGone) return;
    if (state.moves && state.playing && !state.loading)
      request = requestAnimationFrame(tick);
    else lastTime = null;
  }

  function show(id: string, poseName?: string) {
    const scene = scenes.find((each) => each.id === id);
    if (!scene || isGone) return;
    const pose = poseOf(scene, poseName ?? null);
    const known = loaded.get(id);
    seconds = 0;
    lastTime = null;
    change({
      scene: id,
      pose: pose?.name ?? null,
      moves:
        scene.is === "poses"
          ? (pose?.frames ?? 1) > 1
          : scene.is === "background" &&
            (scene.background.layers?.length ?? 0) > 0,
      frame: 0,
      frames: pose?.frames ?? 1,
      loading: !known,
      missing: known?.missing ?? [],
    });
    draw();
    go();
    if (known) return;
    void loadPictures(sceneFiles(scene), url).then((result) => {
      if (isGone) return;
      loaded.set(id, result);
      if (state.scene !== id) return;
      change({ loading: false, missing: result.missing });
      draw();
      go();
    });
  }

  const observer = new ResizeObserver(() => draw());
  observer.observe(canvas);
  if (scenes[0]) show(scenes[0].id);

  return {
    get state() {
      return state;
    },
    show,
    play() {
      change({ playing: true });
      go();
    },
    pause() {
      change({ playing: false });
      if (request !== null) cancelAnimationFrame(request);
      request = null;
      lastTime = null;
    },
    watch(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    destroy() {
      isGone = true;
      if (request !== null) cancelAnimationFrame(request);
      request = null;
      observer.disconnect();
      listeners.clear();
    },
  };
}
