import assert from "node:assert/strict";
import test from "node:test";

import {
  drawBackground,
  drawChecks,
  drawPicture,
  drawPose,
  drawScreenStill,
  readViewed,
  type Scene,
} from "../src/index";
import { jsonOf } from "./examples";
import { picture, recordingPen } from "./pen";

const sceneOf = <Is extends Scene["is"]>(name: string, is: Is) => {
  const scene = readViewed(jsonOf(name)).scenes[0];
  assert.equal(scene?.is, is);
  return scene as Extract<Scene, { is: Is }>;
};

test("a pose draws one frame of its strip, with hard pixels", () => {
  const { pen, calls } = recordingPen();
  const strip = picture(64, 16);
  drawPose(pen, strip, { width: 16, height: 16 }, 2, {
    left: 10,
    top: 20,
    scale: 4,
  });
  assert.deepEqual(calls, [
    ["set imageSmoothingEnabled", false],
    ["drawImage", strip, 32, 0, 16, 16, 10, 20, 64, 64],
  ]);
});

test("a smooth picture is smoothed", () => {
  const { pen, calls } = recordingPen();
  drawPose(pen, picture(8, 8), { width: 8, height: 8, smooth: true }, 0, {
    left: 0,
    top: 0,
    scale: 1,
  });
  assert.deepEqual(calls[0], ["set imageSmoothingEnabled", true]);
});

test("a picture is fitted into its view", () => {
  const { pen, named } = recordingPen();
  const card = picture(200, 100);
  drawPicture(pen, card, { left: 10, top: 10, width: 100, height: 100 });
  assert.deepEqual(named("drawImage"), [[card, 10, 35, 100, 50]]);
});

test("the checkerboard stays inside its box", () => {
  const { pen, named } = recordingPen();
  drawChecks(pen, 0, 0, 30, 12);
  assert.deepEqual(named("fillRect"), [
    [0, 0, 30, 12],
    [0, 0, 12, 12],
    [24, 0, 6, 12],
  ]);
});

test("a background draws its color, then its layers back to front", () => {
  const { pen, calls, named } = recordingPen();
  const far = picture(100, 100);
  const near = picture(200, 100);
  drawBackground(
    pen,
    sceneOf("hills", "background").background,
    new Map([
      ["far.webp", far],
      ["near.png", near],
    ]),
    { left: 0, top: 0, width: 1_024, height: 576 },
    0,
  );
  assert.deepEqual(named("set fillStyle"), [["#8fd3ff"]]);
  assert.deepEqual(named("fillRect"), [[0, 0, 1_024, 576]]);
  const drawn = named("drawImage").map(([which]) => which);
  assert.deepEqual(drawn, [far, far, near, near]);
  // The near layer's second copy is mirrored.
  assert.deepEqual(named("scale"), [[-1, 1]]);
  assert.ok(
    calls.findIndex(([name]) => name === "clip") <
      calls.findIndex(([name]) => name === "fillRect"),
  );
});

test("a layer whose picture isn't there is left out", () => {
  const { pen, named } = recordingPen();
  drawBackground(
    pen,
    { layers: [{ file: "gone.png" }] },
    new Map(),
    { left: 0, top: 0, width: 100, height: 100 },
    0,
  );
  assert.deepEqual(named("drawImage"), []);
  assert.deepEqual(named("fillRect"), []);
});

test("a Screen's first frame has its words and its walker", () => {
  const { pen, named } = recordingPen();
  const walker = picture(80, 16);
  drawScreenStill(
    pen,
    sceneOf("opening", "screen").screen,
    new Map([["walker.png", walker]]),
    { left: 0, top: 0, width: 2_048, height: 1_152 },
    "Nunito",
  );
  // The stage is twice its size in this view.
  assert.deepEqual(named("scale")[0], [2, 2]);
  assert.deepEqual(named("set font"), [["48px Nunito"]]);
  assert.deepEqual(named("fillText"), [["The village", 0, 0]]);
  assert.deepEqual(named("strokeText"), []);
  assert.deepEqual(named("translate").slice(1), [
    [512, 120],
    [100, 480],
  ]);
  // The walker's first picture, in its box of 64 by 64.
  assert.deepEqual(named("drawImage"), [
    [walker, 0, 0, 16, 16, -32, -32, 64, 64],
  ]);
});

test("words with an outline, on two lines, to the left", () => {
  const { pen, named } = recordingPen();
  drawScreenStill(
    pen,
    {
      frames: [10],
      layers: [
        {
          source: {
            kind: "text",
            text: "One\nThree",
            font: "serif",
            size: 40,
            color: "#ffffff",
            outline: "#000000",
            align: "left",
          },
          keys: [{ frame: 0, x: 500, y: 300, turn: 90, flip: true }],
        },
      ],
    },
    new Map(),
    { left: 0, top: 0, width: 1_024, height: 576 },
    "Nunito",
  );
  assert.deepEqual(named("set font"), [["40px serif"]]);
  assert.deepEqual(named("rotate"), [[Math.PI / 2]]);
  assert.deepEqual(named("scale")[1], [-1, 1]);
  // Lines 48 high; the outline reaches 5; the widest line is 50.
  assert.deepEqual(named("set lineWidth")[0], [10]);
  assert.deepEqual(named("strokeText"), [
    ["One", -25, -24],
    ["Three", -25, 24],
  ]);
  assert.deepEqual(named("fillText"), [
    ["One", -25, -24],
    ["Three", -25, 24],
  ]);
});
