/**
 * Which frame shows, and where things go. Only numbers: nothing of a page is
 * in here. The rules are the addon specification's, chapters 3 and 6.
 */
import type {
  BackgroundLayer,
  ScreenFields,
  ScreenLayer,
  ScreenPictures,
  ScreenSource,
} from "@splatlabsgames/addon-format";

export type Size = { width: number; height: number };

/** The frame of a pose that shows `seconds` into it. */
export function poseFrame(
  frames: number,
  fps: number,
  loop: boolean,
  seconds: number,
): number {
  const at = Math.max(0, Math.floor(seconds * fps));
  return loop ? at % frames : Math.min(at, frames - 1);
}

/**
 * Fits something into a room, as big as it can be, in its middle. With
 * `whole`, what is drawn bigger is drawn a whole number of times bigger, so
 * that the pixels of pixel art stay square.
 */
export function fitInto(
  width: number,
  height: number,
  intoWidth: number,
  intoHeight: number,
  whole: boolean,
): { scale: number; left: number; top: number } {
  const fits = Math.min(intoWidth / width, intoHeight / height);
  const scale = whole && fits >= 1 ? Math.floor(fits) : fits;
  return {
    scale,
    left: Math.round((intoWidth - width * scale) / 2),
    top: Math.round((intoHeight - height * scale) / 2),
  };
}

export type LayerCopy = {
  left: number;
  top: number;
  width: number;
  height: number;
  mirrored: boolean;
};

/** More copies of one layer than this aren't drawn: they would be slivers. */
const MOST_COPIES = 1_000;

/**
 * Every copy of a background's layer that touches a view, from the view's own
 * top left. `camera` is where the view's left edge is.
 */
export function layerCopies(
  layer: BackgroundLayer,
  picture: Size,
  view: Size,
  camera: number,
): LayerCopy[] {
  const height = view.height * (layer.height ?? 1);
  const width = height * (picture.width / picture.height);
  if (!(width > 0) || !Number.isFinite(width)) return [];
  const moved = camera * (layer.scroll ?? 0.5);
  const top =
    layer.anchor === "middle"
      ? (view.height - height) / 2
      : view.height - height;
  const first = Math.floor(moved / width);
  const last = Math.ceil((view.width + moved) / width) - 1;
  const copies: LayerCopy[] = [];
  for (let k = first; k <= last && copies.length < MOST_COPIES; k += 1)
    copies.push({
      left: k * width - moved,
      top,
      width,
      height,
      mirrored: layer.mirror === true && Math.abs(k) % 2 === 1,
    });
  return copies;
}

/** A layer of a Screen as its first frame shows it. */
export type StillLayer = {
  layer: ScreenLayer;
  /** What it is drawn from. A hero is drawn from its stand-in. */
  source: ScreenPictures | Extract<ScreenSource, { kind: "text" }>;
  x: number;
  y: number;
  scale: number;
  turn: number;
  flip: boolean;
  seeThrough: number;
  /** Which frame of its strip shows. */
  picture: number;
};

/** What a layer is drawn from, or nothing for a hero with no stand-in. */
function drawnFrom(source: ScreenSource): StillLayer["source"] | undefined {
  if (source.kind !== "hero") return source;
  const { file, width, height, walker } = source;
  if (!file || !width || !height || !walker) return undefined;
  return { ...source, file, width, height, walker };
}

/**
 * The layers a Screen shows on its first tick, back to front: each that has a
 * key on frame 0 that is shown. Nothing glides yet, so each holds that key.
 */
export function screenStill(screen: ScreenFields): StillLayer[] {
  return (screen.layers ?? []).flatMap((layer): StillLayer[] => {
    const key = layer.keys?.find(({ frame }) => frame === 0);
    const source = drawnFrom(layer.source);
    if (!key || key.shown === false || !source) return [];
    let picture = 0;
    if ("text" in source) picture = 0;
    else if (source.walker) {
      const { poses, idle } = source.walker;
      picture = (poses[key.pose ?? idle] ?? poses[idle])?.frames[0] ?? 0;
    } else if ((key.picture ?? 0) < (source.frames ?? 1))
      picture = key.picture ?? 0;
    return [
      {
        layer,
        source,
        x: key.x,
        y: key.y,
        scale: key.scale ?? 1,
        turn: key.turn ?? 0,
        flip: key.flip === true,
        seeThrough: key.seeThrough ?? 0,
        picture,
      },
    ];
  });
}
