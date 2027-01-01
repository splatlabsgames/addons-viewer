/**
 * Draws an addon's pictures with a pen. Each function takes pictures that are
 * loaded already, so a page that loads them its own way can draw with these
 * too. The rules are the addon specification's, chapters 3 and 6.
 */
import {
  ADDON_STAGE,
  type Background,
  type PicturesBlock,
  type ScreenFields,
} from "@splatlabsgames/addon-format";

import type { Picture } from "./load";
import { fitInto, layerCopies, screenStill, type Size } from "./math";

type Pen = CanvasRenderingContext2D;

/** A part of the canvas, in its own dots. */
export type View = { left: number; top: number; width: number; height: number };

/** What a picture with see-through parts is shown on. */
const CHECK_LIGHT = "#ffffff";
const CHECK_DARK = "#e6ebf2";
const CHECK_SIZE = 12;
/** Around a Screen's stage, when it has no color of its own. */
const STAGE_BARE = "#ffffff";

export function pictureSize(picture: Picture): Size {
  return "naturalWidth" in picture
    ? { width: picture.naturalWidth, height: picture.naturalHeight }
    : { width: picture.width, height: picture.height };
}

/** A checkerboard, which shows where a picture is see-through. */
export function drawChecks(
  pen: Pen,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  pen.fillStyle = CHECK_LIGHT;
  pen.fillRect(left, top, width, height);
  pen.fillStyle = CHECK_DARK;
  for (let row = 0; row * CHECK_SIZE < height; row += 1)
    for (let column = row % 2; column * CHECK_SIZE < width; column += 2)
      pen.fillRect(
        left + column * CHECK_SIZE,
        top + row * CHECK_SIZE,
        Math.min(CHECK_SIZE, width - column * CHECK_SIZE),
        Math.min(CHECK_SIZE, height - row * CHECK_SIZE),
      );
}

/** One frame of a strip, its top left at `at`, `at.scale` times its size. */
export function drawPose(
  pen: Pen,
  picture: Picture,
  block: Pick<PicturesBlock, "width" | "height" | "smooth">,
  frame: number,
  at: { left: number; top: number; scale: number },
) {
  pen.imageSmoothingEnabled = block.smooth === true;
  pen.drawImage(
    picture,
    frame * block.width,
    0,
    block.width,
    block.height,
    at.left,
    at.top,
    block.width * at.scale,
    block.height * at.scale,
  );
}

/** A whole picture, as big as fits in the view, in its middle. */
export function drawPicture(pen: Pen, picture: Picture, view: View) {
  const { width, height } = pictureSize(picture);
  if (!width || !height) return;
  const { scale, left, top } = fitInto(
    width,
    height,
    view.width,
    view.height,
    false,
  );
  pen.imageSmoothingEnabled = true;
  pen.drawImage(
    picture,
    view.left + left,
    view.top + top,
    width * scale,
    height * scale,
  );
}

/**
 * A background in a view whose left edge is at `camera`: its color, then its
 * layers, back to front. A layer whose picture isn't there is left out.
 */
export function drawBackground(
  pen: Pen,
  background: Background,
  pictures: ReadonlyMap<string, Picture>,
  view: View,
  camera: number,
) {
  pen.save();
  pen.beginPath();
  pen.rect(view.left, view.top, view.width, view.height);
  pen.clip();
  if (background.color) {
    pen.fillStyle = background.color;
    pen.fillRect(view.left, view.top, view.width, view.height);
  }
  pen.imageSmoothingEnabled = true;
  for (const layer of background.layers ?? []) {
    const picture = pictures.get(layer.file);
    if (!picture) continue;
    pen.globalAlpha = layer.opacity ?? 1;
    for (const copy of layerCopies(layer, pictureSize(picture), view, camera)) {
      const left = view.left + copy.left;
      const top = view.top + copy.top;
      if (!copy.mirrored) {
        pen.drawImage(picture, left, top, copy.width, copy.height);
        continue;
      }
      pen.save();
      pen.translate(left + copy.width, top);
      pen.scale(-1, 1);
      pen.drawImage(picture, 0, 0, copy.width, copy.height);
      pen.restore();
    }
  }
  pen.restore();
}

const FAMILIES = new Set(["serif", "monospace", "cursive"]);

/** A layer's words, their middle at the pen's own (0, 0). */
function drawWords(
  pen: Pen,
  words: {
    text: string;
    font: string;
    size: number;
    color: string;
    outline?: string;
    align?: "left" | "center" | "right";
  },
  font: string,
) {
  const lines = words.text.split("\n");
  const lineHeight = Math.round(words.size * 1.2);
  const reach = words.outline ? Math.max(2, Math.round(words.size / 8)) : 0;
  const align = words.align ?? "center";
  pen.font = `${words.size}px ${FAMILIES.has(words.font) ? words.font : font}`;
  pen.textBaseline = "middle";
  pen.textAlign = align;
  const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
  const inside = Math.ceil(widest + 2 * reach + 4) / 2 - reach - 2;
  const x = align === "left" ? -inside : align === "right" ? inside : 0;
  lines.forEach((line, at) => {
    const y = lineHeight * (at + 0.5 - lines.length / 2);
    if (words.outline) {
      pen.strokeStyle = words.outline;
      pen.lineWidth = 2 * reach;
      pen.lineJoin = "round";
      pen.strokeText(line, x, y);
    }
    pen.fillStyle = words.color;
    pen.fillText(line, x, y);
  });
}

/**
 * A Screen as its first tick shows it, still: its stage fitted into the view,
 * its background, then its layers. `font` is the CSS font for words whose own
 * font the page doesn't have. Weather and effects aren't drawn: how they look
 * is each game's own.
 */
export function drawScreenStill(
  pen: Pen,
  screen: ScreenFields,
  pictures: ReadonlyMap<string, Picture>,
  view: View,
  font: string,
) {
  const stage = { left: 0, top: 0, ...ADDON_STAGE };
  const { scale, left, top } = fitInto(
    stage.width,
    stage.height,
    view.width,
    view.height,
    false,
  );
  pen.fillStyle = screen.background?.color ?? STAGE_BARE;
  pen.fillRect(view.left, view.top, view.width, view.height);
  pen.save();
  pen.translate(view.left + left, view.top + top);
  pen.scale(scale, scale);
  pen.beginPath();
  pen.rect(0, 0, stage.width, stage.height);
  pen.clip();
  if (screen.background)
    drawBackground(pen, screen.background, pictures, stage, 0);
  for (const still of screenStill(screen)) {
    const { source } = still;
    pen.save();
    pen.globalAlpha = 1 - still.seeThrough;
    pen.translate(still.x, still.y);
    pen.rotate((still.turn * Math.PI) / 180);
    pen.scale(still.flip ? -still.scale : still.scale, still.scale);
    if ("text" in source) drawWords(pen, source, font);
    else {
      const picture = pictures.get(source.file);
      const size = source.size ?? source;
      if (picture) {
        pen.imageSmoothingEnabled = source.smooth === true;
        pen.drawImage(
          picture,
          still.picture * source.width,
          0,
          source.width,
          source.height,
          -size.width / 2,
          -size.height / 2,
          size.width,
          size.height,
        );
      }
    }
    pen.restore();
  }
  pen.restore();
}
