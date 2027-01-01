import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

import { createAddonView, readViewed } from "../src/index";
import { BROKEN, frames, pretendCanvas, pretendPage, settle } from "./canvas";
import { jsonOf } from "./examples";

pretendPage();
beforeEach(() => frames.clear());

const hammer = () => readViewed(jsonOf("hammer")).scenes;
const url = (file: string) => `addons/hammer/${file}`;

test("it shows the first scene and its first pose, and plays", async () => {
  const { canvas, named } = pretendCanvas();
  const view = createAddonView(canvas, { scenes: hammer(), url });
  assert.equal(view.state.scene, "pictures");
  assert.equal(view.state.pose, "Walk down");
  assert.equal(view.state.loading, true);
  assert.deepEqual([view.state.moves, view.state.playing], [true, true]);
  await settle();
  assert.equal(view.state.loading, false);
  assert.deepEqual([canvas.width, canvas.height], [320, 180]);
  frames.run(1_000);
  assert.deepEqual([view.state.frame, view.state.frames], [0, 4]);
  // A quarter of a second later, at 8 frames a second.
  frames.run(1_250);
  assert.equal(view.state.frame, 2);
  // 16 by 16 in 80% of 320 by 180, a whole number of times bigger.
  assert.deepEqual(
    named("drawImage").at(-1)?.slice(1),
    [32, 0, 16, 16, 88, 18, 144, 144],
  );
  view.destroy();
});

test("pause stops it where it is, and play goes on from there", async () => {
  const { canvas } = pretendCanvas();
  const view = createAddonView(canvas, { scenes: hammer(), url });
  const seen: boolean[] = [];
  view.watch(({ playing }) => seen.push(playing));
  await settle();
  frames.run(0);
  frames.run(125);
  assert.equal(view.state.frame, 1);
  view.pause();
  assert.equal(view.state.playing, false);
  assert.equal(frames.count, 0);
  view.play();
  // The time it was paused for doesn't count.
  frames.run(60_000);
  assert.equal(view.state.frame, 1);
  frames.run(60_125);
  assert.equal(view.state.frame, 2);
  assert.ok(seen.includes(false) && seen.at(-1) === true);
  view.destroy();
});

test("a still view moves nothing until it is told to play", async () => {
  const { canvas } = pretendCanvas();
  const view = createAddonView(canvas, { scenes: hammer(), url, still: true });
  await settle();
  assert.equal(view.state.playing, false);
  assert.equal(frames.count, 0);
  view.play();
  assert.equal(frames.count, 1);
  view.destroy();
});

test("another pose is shown from its start", async () => {
  const { canvas, named } = pretendCanvas();
  const view = createAddonView(canvas, { scenes: hammer(), url });
  await settle();
  frames.run(0);
  frames.run(300);
  view.show("pictures", "Swing");
  assert.deepEqual(
    [view.state.pose, view.state.frame, view.state.frames],
    ["Swing", 0, 6],
  );
  // It plays once: 6 frames in 0.75 seconds, held for a second, and again.
  frames.run(1_000);
  frames.run(1_700);
  assert.equal(view.state.frame, 5);
  frames.run(2_600);
  assert.equal(view.state.frame, 5);
  frames.run(2_800);
  assert.equal(view.state.frame, 0);
  assert.ok(named("drawImage").length > 0);
  view.destroy();
});

test("a picture that can't be loaded is named", async () => {
  const { canvas } = pretendCanvas();
  const view = createAddonView(canvas, {
    scenes: hammer(),
    url: (file) => (file === "swing.png" ? BROKEN : file),
  });
  await settle();
  assert.deepEqual(view.state.missing, ["swing.png"]);
  view.destroy();
});

test("a picture alone doesn't move", async () => {
  const { canvas, named } = pretendCanvas();
  const view = createAddonView(canvas, {
    scenes: readViewed(jsonOf("gold-cup")).scenes,
    url,
  });
  await settle();
  assert.equal(view.state.moves, false);
  assert.equal(frames.count, 0);
  // 64 by 16 fitted into 90% of the canvas.
  assert.deepEqual(named("drawImage").at(-1)?.slice(1), [16, 54, 288, 72]);
  view.destroy();
});

test("a background moves its view, and a Screen is still", async () => {
  const hills = pretendCanvas();
  const moving = createAddonView(hills.canvas, {
    scenes: readViewed(jsonOf("hills")).scenes,
    url,
  });
  await settle();
  assert.equal(moving.state.moves, true);
  frames.run(0);
  const before = hills.named("drawImage").length;
  frames.run(1_000);
  assert.ok(hills.named("drawImage").length > before);
  moving.destroy();

  const opening = pretendCanvas();
  const still = createAddonView(opening.canvas, {
    scenes: readViewed(jsonOf("opening")).scenes,
    url,
  });
  await settle();
  assert.equal(still.state.moves, false);
  assert.deepEqual(opening.named("fillText").at(-1), ["The village", 0, 0]);
  still.destroy();
});

test("once it is destroyed it draws no more", async () => {
  const { canvas, calls } = pretendCanvas();
  const view = createAddonView(canvas, { scenes: hammer(), url });
  await settle();
  view.destroy();
  assert.equal(frames.count, 0);
  const drawn = calls.length;
  view.show("pictures", "Swing");
  view.play();
  frames.run(5_000);
  assert.equal(calls.length, drawn);
});
