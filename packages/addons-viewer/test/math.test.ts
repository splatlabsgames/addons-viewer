import assert from "node:assert/strict";
import test from "node:test";

import {
  fitInto,
  layerCopies,
  poseFrame,
  readViewed,
  screenStill,
  type Scene,
} from "../src/index";
import { jsonOf } from "./examples";

const sceneOf = <Is extends Scene["is"]>(name: string, is: Is) => {
  const scene = readViewed(jsonOf(name)).scenes[0];
  assert.equal(scene?.is, is);
  return scene as Extract<Scene, { is: Is }>;
};

const close = (got: number, wanted: number) =>
  assert.ok(Math.abs(got - wanted) < 1e-9, `${got} isn't ${wanted}`);

test("a pose that loops goes round, and one that doesn't holds its end", () => {
  assert.equal(poseFrame(4, 8, true, 0), 0);
  assert.equal(poseFrame(4, 8, true, 0.25), 2);
  assert.equal(poseFrame(4, 8, true, 0.5), 0);
  assert.equal(poseFrame(6, 8, false, 0.5), 4);
  assert.equal(poseFrame(6, 8, false, 60), 5);
  assert.equal(poseFrame(4, 8, true, -1), 0);
});

test("something is fitted in the middle, pixel art a whole number bigger", () => {
  assert.deepEqual(fitInto(16, 16, 256, 144, true), {
    scale: 9,
    left: 56,
    top: 0,
  });
  assert.deepEqual(fitInto(16, 16, 250, 100, true), {
    scale: 6,
    left: 77,
    top: 2,
  });
  assert.equal(fitInto(16, 16, 250, 100, false).scale, 6.25);
  // What is made smaller isn't kept whole.
  assert.equal(fitInto(400, 100, 200, 200, true).scale, 0.5);
});

test("a layer's copies fill the view, every second one mirrored", () => {
  const [, near] = sceneOf("hills", "background").background.layers!;
  const picture = { width: 200, height: 100 };
  const view = { width: 1_024, height: 576 };
  // 0.6 of the view high, so 345.6 by 691.2, on the view's bottom.
  const still = layerCopies(near!, picture, view, 0);
  assert.equal(still.length, 2);
  close(still[0]!.left, 0);
  close(still[0]!.top, 230.4);
  close(still[0]!.width, 691.2);
  close(still[0]!.height, 345.6);
  close(still[1]!.left, 691.2);
  assert.deepEqual(
    still.map(({ mirrored }) => mirrored),
    [false, true],
  );
  // It moves half as far as the view does.
  const moved = layerCopies(near!, picture, view, 100);
  close(moved[0]!.left, -50);
  close(moved[1]!.left, 641.2);
  const back = layerCopies(near!, picture, view, -100);
  close(back[0]!.left, -641.2);
  assert.deepEqual(
    back.map(({ mirrored }) => mirrored),
    [true, false, true],
  );
});

test("a layer in the middle, and one with no width", () => {
  const view = { width: 100, height: 100 };
  const [copy] = layerCopies(
    { file: "a.png", height: 0.5, anchor: "middle", scroll: 0 },
    { width: 400, height: 100 },
    view,
    500,
  );
  assert.deepEqual(copy, {
    left: 0,
    top: 25,
    width: 200,
    height: 50,
    mirrored: false,
  });
  assert.deepEqual(
    layerCopies({ file: "a.png" }, { width: 0, height: 0 }, view, 0),
    [],
  );
});

test("a Screen's first frame has its title and its walker, standing", () => {
  const { screen } = sceneOf("opening", "screen");
  const [title, walker] = screenStill(screen);
  assert.equal(title?.layer.name, "Title");
  assert.deepEqual([title?.x, title?.y], [512, 120]);
  assert.equal(walker?.layer.name, "Walker");
  assert.deepEqual([walker?.x, walker?.y, walker?.picture], [100, 480, 0]);
  assert.deepEqual(
    [walker?.scale, walker?.turn, walker?.flip, walker?.seeThrough],
    [1, 0, false, 0],
  );
});

test("a layer shows only with a key on the first frame that is shown", () => {
  const source = {
    kind: "pictures",
    file: "a.png",
    frames: 3,
    width: 8,
    height: 8,
  } as const;
  const stills = screenStill({
    frames: [10, 10],
    layers: [
      { name: "later", source, keys: [{ frame: 1, x: 0, y: 0 }] },
      {
        name: "hidden",
        source,
        keys: [{ frame: 0, x: 0, y: 0, shown: false }],
      },
      { name: "no keys", source },
      { name: "second", source, keys: [{ frame: 0, x: 1, y: 2, picture: 2 }] },
      { name: "too far", source, keys: [{ frame: 0, x: 1, y: 2, picture: 3 }] },
      // A hero with no stand-in is left out.
      {
        name: "hero",
        source: { kind: "hero" },
        keys: [{ frame: 0, x: 0, y: 0 }],
      },
    ],
  });
  assert.deepEqual(
    stills.map(({ layer, picture }) => [layer.name, picture]),
    [
      ["second", 2],
      ["too far", 0],
    ],
  );
});

test("a walker stands in the pose its key names", () => {
  const [still] = screenStill({
    frames: [10],
    layers: [
      {
        source: {
          kind: "hero",
          file: "hero.png",
          frames: 6,
          width: 8,
          height: 8,
          walker: {
            poses: {
              idle: { frames: [0], ticks: 30 },
              walk: { frames: [1, 2], ticks: 8 },
              back: { frames: [5], ticks: 30 },
            },
            idle: "idle",
            walk: "walk",
            step: 4,
          },
        },
        keys: [{ frame: 0, x: 0, y: 0, pose: "back" }],
      },
    ],
  });
  assert.equal(still?.picture, 5);
});
