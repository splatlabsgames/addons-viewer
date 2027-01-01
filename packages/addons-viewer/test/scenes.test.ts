import assert from "node:assert/strict";
import test from "node:test";

import { readViewed, sceneFiles } from "../src/index";
import { EXAMPLES, jsonOf } from "./examples";

/** Each example: its kind in words, and the ids of its scenes. */
const SHOWN: Record<string, [kind: string, scenes: string[]]> = {
  baker: ["Character", ["sprite"]],
  blob: ["Sprite", ["pictures"]],
  boing: ["Sound", []],
  "gold-cup": ["Trophy", ["picture"]],
  grass: ["Terrain", ["pictures"]],
  guards: ["Family", []],
  hammer: ["Sprite", ["pictures"]],
  hills: ["Background", ["background"]],
  "long-beam": ["Artillery piece", ["pictures"]],
  opening: ["Screen", ["screen"]],
  pointer: ["", []],
  "red-racer": ["Race car", ["poster"]],
  sword: ["Weapon", ["pictures"]],
  tune: ["Music", []],
};

test("there is something to say of every example", () => {
  assert.deepEqual(EXAMPLES, Object.keys(SHOWN).sort());
  for (const name of EXAMPLES) {
    const viewed = readViewed(jsonOf(name));
    const [kind, scenes] = SHOWN[name]!;
    assert.deepEqual(viewed.problems, [], name);
    assert.equal(viewed.kind, kind, name);
    assert.deepEqual(
      viewed.scenes.map(({ id }) => id),
      scenes,
      name,
    );
  }
});

test("a sprite has its pictures, and facts about them", () => {
  const viewed = readViewed(jsonOf("hammer"));
  assert.equal(viewed.title, "Hammer");
  assert.deepEqual(viewed.facts, [
    "By The village",
    "From: splatscript.com/spec/addons/examples/hammer",
    "16 × 16",
    "2 poses",
  ]);
  assert.deepEqual(sceneFiles(viewed.scenes[0]!), [
    "walk-down.png",
    "swing.png",
  ]);
});

test("a rig is said to be shown flat", () => {
  const { facts, scenes } = readViewed(jsonOf("blob"));
  assert.ok(facts.includes("As: enemy"));
  assert.ok(facts.includes("Has a rig of 2 pieces. It is shown flat."));
  // Two poses share one strip.
  assert.deepEqual(sceneFiles(scenes[0]!), ["walk.png", "dying.png"]);
});

test("a weapon says how it attacks and where it is held", () => {
  const { facts } = readViewed(jsonOf("sword"));
  assert.ok(facts.includes("Attacks: swings"));
  assert.ok(facts.includes("Grip at 8, 14"));
});

test("a race car has its card, its paint and its levels", () => {
  const viewed = readViewed(jsonOf("red-racer"));
  assert.deepEqual(viewed.scenes, [
    {
      id: "poster",
      name: "Picture",
      is: "picture",
      file: "card.png",
      alt: "A red racing car",
    },
  ]);
  assert.deepEqual(viewed.colors, [
    { name: "body", color: "#d94a3d" },
    { name: "accent", color: "#ffd23f" },
    { name: "trim", color: "#07143f" },
  ]);
  assert.deepEqual(viewed.levels, [
    { name: "topSpeed", level: 4 },
    { name: "acceleration", level: 3 },
    { name: "grip", level: 2 },
  ]);
});

test("a background counts its layers", () => {
  const { facts, scenes } = readViewed(jsonOf("hills"));
  assert.ok(facts.includes("2 layers"));
  assert.deepEqual(sceneFiles(scenes[0]!), ["far.webp", "near.png"]);
});

test("a sound plays once, and music goes round", () => {
  assert.deepEqual(readViewed(jsonOf("boing")).sounds, [
    { name: "Boing", file: "boing.wav", loops: false },
  ]);
  const tune = readViewed(jsonOf("tune"));
  assert.deepEqual(tune.sounds, [
    { name: "Tune", file: "tune.ogg", seconds: 4, loops: true },
  ]);
  assert.ok(tune.facts.includes("Plays round and round"));
});

test("a family and a character have their scripts", () => {
  assert.deepEqual(readViewed(jsonOf("guards")).scripts, [
    { name: "Script", file: "guards.splatscript" },
  ]);
  const baker = readViewed(jsonOf("baker"));
  assert.deepEqual(baker.scripts, [
    { name: "Script", file: "baker.splatscript" },
  ]);
  assert.ok(baker.facts.includes("Game: village"));
  assert.ok(baker.facts.includes("Role: friend"));
  assert.ok(
    baker.facts.includes("Family: splatscript.com/spec/addons/examples/guards"),
  );
  assert.equal(baker.settings, '{\n  "speed": 2\n}');
});

test("a Screen says how long it is, and names its weather and music", () => {
  const viewed = readViewed(jsonOf("opening"));
  for (const fact of ["3 frames", "3 seconds", "Weather: snow"])
    assert.ok(viewed.facts.includes(fact), fact);
  assert.deepEqual(viewed.sounds, [
    { name: "Music", file: "song.wav", seconds: 2, loops: true },
  ]);
  assert.deepEqual(sceneFiles(viewed.scenes[0]!), ["walker.png"]);
});

test("a pointer only has its address", () => {
  const viewed = readViewed(jsonOf("pointer"));
  assert.equal(viewed.addon, null);
  assert.equal(viewed.use, "splatscript.com/spec/addons/examples/hammer");
  assert.equal(viewed.title, "Addon");
});

test("a file that can't be read has its problems, and nothing to show", () => {
  const viewed = readViewed("{ not json");
  assert.equal(viewed.addon, null);
  assert.equal(viewed.problems[0]?.code, "json.not-json");
  assert.deepEqual(viewed.scenes, []);
  assert.equal(viewed.title, "Addon");
});

test("an addon with nothing to draw shows its poster", () => {
  const viewed = readViewed(
    JSON.stringify({
      addon: 1,
      kind: "sound",
      name: "Pop",
      file: "pop.wav",
      poster: { file: "pop.png", alt: "A balloon" },
    }),
  );
  assert.deepEqual(viewed.scenes, [
    {
      id: "poster",
      name: "Picture",
      is: "picture",
      file: "pop.png",
      alt: "A balloon",
    },
  ]);
});
