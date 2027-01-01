import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";

import { button, device, draw, pick, press, sounds, wait } from "./page";
import { AddonViewer } from "../src/react/index";
import { frames } from "./canvas";
import { jsonOf, wordsOf } from "./examples";

beforeEach(() => {
  device.lessMotion = false;
  frames.clear();
});

const show = (name: string, withText = true) =>
  draw(
    <AddonViewer
      json={jsonOf(name)}
      url={(file) => `addons/${name}/${file}`}
      text={
        withText ? (file) => Promise.resolve(wordsOf(name, file)) : undefined
      }
    />,
  );

const words = (room: Element, selector: string) =>
  [...room.querySelectorAll(selector)].map((each) => each.textContent);

test("a sprite has its name, its kind, its poses and a Pause button", async () => {
  const { room, remove } = await show("hammer");
  assert.deepEqual(words(room, "h2"), ["Hammer"]);
  assert.deepEqual(words(room, ".splat-addon-kind"), ["Sprite"]);
  assert.ok(words(room, ".splat-addon-facts > li").includes("2 poses"));
  assert.deepEqual(words(room, 'select[aria-label="Pose"] option'), [
    "Walk down",
    "Swing",
  ]);
  const canvas = room.querySelector("canvas")!;
  assert.equal(canvas.getAttribute("role"), "img");
  assert.equal(
    canvas.getAttribute("aria-label"),
    "Hammer: Pictures, Walk down",
  );
  assert.ok(room.textContent?.includes("Frame 1 of 4"));

  await press(button("Pause"));
  assert.ok(button("Play"));
  await pick(room.querySelector("select")!, "Swing");
  assert.equal(canvas.getAttribute("aria-label"), "Hammer: Pictures, Swing");
  assert.ok(room.textContent?.includes("Frame 1 of 6"));
  await remove();
});

test("nothing moves by itself for someone who asks for less motion", async () => {
  device.lessMotion = true;
  const { remove } = await show("hammer");
  assert.ok(button("Play"));
  assert.equal(frames.count, 0);
  await remove();
});

test("a character has its script as text, and its settings", async () => {
  const { room, remove } = await show("baker");
  await wait();
  assert.deepEqual(words(room, ".splat-addon-kind"), ["Character"]);
  assert.deepEqual(words(room, "h3"), ["Script", "Settings"]);
  const [script, settings] = words(room, "pre");
  assert.ok(script?.includes('say "Fresh bread!"'));
  assert.equal(settings, '{\n  "speed": 2\n}');
  await remove();
});

test("without its words, a script is only named", async () => {
  const { room, remove } = await show("guards", false);
  assert.ok(room.textContent?.includes("Its script is guards.splatscript."));
  assert.equal(room.querySelector("pre"), null);
  assert.equal(room.querySelector("canvas"), null);
  await remove();
});

test("a script that can't be read says so", async () => {
  const { room, remove } = await draw(
    <AddonViewer
      json={jsonOf("guards")}
      url={(file) => file}
      text={() => Promise.reject(new Error("no"))}
    />,
  );
  await wait();
  assert.ok(room.textContent?.includes("This script can't be shown."));
  await remove();
});

test("a sound plays when Play is pressed, and stops at Stop", async () => {
  const { room, remove } = await show("boing");
  assert.deepEqual(words(room, "h3"), ["Sound"]);
  await press(button("Play"));
  const sound = sounds.at(-1)!;
  assert.equal(sound.src, "addons/boing/boing.wav");
  assert.deepEqual([sound.isPlaying, sound.loop], [true, false]);
  await press(button("Stop"));
  assert.equal(sound.isPlaying, false);
  assert.ok(button("Play"));
  await remove();
});

test("music goes round, and leaving the page stops it", async () => {
  const { remove } = await show("tune");
  await press(button("Play"));
  const sound = sounds.at(-1)!;
  assert.deepEqual([sound.isPlaying, sound.loop], [true, true]);
  await remove();
  assert.equal(sound.isPlaying, false);
});

test("a race car has its card, its colors and its levels", async () => {
  const { room, remove } = await show("red-racer");
  assert.equal(
    room.querySelector("canvas")?.getAttribute("aria-label"),
    "A red racing car",
  );
  assert.equal(room.querySelectorAll(".splat-addon-swatch").length, 3);
  assert.deepEqual(
    [...room.querySelectorAll("meter")].map((each) => each.value),
    [4, 3, 2],
  );
  assert.ok(room.textContent?.includes("4 of 5"));
  await remove();
});

test("a Screen is shown still, with its music to play", async () => {
  const { room, remove } = await show("opening");
  assert.ok(room.querySelector("canvas"));
  assert.deepEqual(words(room, "h3"), ["Sound"]);
  assert.throws(() => button("Pause"));
  await remove();
});

test("a pointer says where the addon is", async () => {
  const { room, remove } = await show("pointer");
  assert.ok(
    room.textContent?.includes(
      "This file only says where the addon is: splatscript.com/spec/addons/examples/hammer.",
    ),
  );
  assert.equal(room.querySelector("canvas"), null);
  await remove();
});

test("a file with a problem says what is wrong, in the format's words", async () => {
  const { room, remove } = await draw(
    <AddonViewer json="{ not json" url={(file) => file} />,
  );
  assert.deepEqual(words(room, "h2"), ["Addon"]);
  assert.ok(room.textContent?.includes("This addon has a problem."));
  assert.equal(room.querySelectorAll(".splat-addon-problems > li").length, 1);
  assert.equal(room.querySelector("canvas"), null);
  await remove();
});

test("another addon starts over", async () => {
  const { room, again, remove } = await show("hammer");
  await again(
    <AddonViewer json={jsonOf("grass")} url={(file) => `grass/${file}`} />,
  );
  await wait();
  assert.deepEqual(words(room, "h2"), ["Grass"]);
  assert.equal(room.querySelector("select"), null);
  assert.equal(
    room.querySelector("canvas")?.getAttribute("aria-label"),
    "Grass: Pictures, Grass",
  );
  await remove();
});
