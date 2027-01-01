/**
 * What there is to show of an addon: its name and kind in words, a few facts,
 * the scenes its canvas can show, its sounds and its scripts. It reads
 * `addon.json` with the addon format's own reader, and never throws.
 */
import {
  ADDON_TICKS_PER_SECOND,
  isAddonPointer,
  readAddon,
  type Addon,
  type AddonProblem,
  type Background,
  type PicturesBlock,
  type Rig,
  type ScreenFields,
  type WeaponFields,
} from "@splatlabsgames/addon-format";

/** One thing the canvas can show. */
export type Scene =
  | { id: string; name: string; is: "poses"; pictures: PicturesBlock }
  | { id: string; name: string; is: "picture"; file: string; alt?: string }
  | { id: string; name: string; is: "background"; background: Background }
  | { id: string; name: string; is: "screen"; screen: ScreenFields };

export type ViewedSound = {
  name: string;
  file: string;
  /** Music goes back to its start here. */
  seconds?: number;
  loops: boolean;
};

export type Viewed = {
  /** Null for a file with an error, a pointer, or a kind that isn't known. */
  addon: Addon | null;
  /** A pointer's address. */
  use?: string;
  problems: AddonProblem[];
  /** The addon's name, or "Addon". */
  title: string;
  /** The kind in words, or "". */
  kind: string;
  about?: string;
  facts: string[];
  scenes: Scene[];
  sounds: ViewedSound[];
  scripts: { name: string; file: string }[];
  /** A race car's paint. */
  colors: { name: string; color: string }[];
  /** A race car's levels, each 1 to 5. */
  levels: { name: string; level: number }[];
  /** A Character's settings, as JSON laid out with two spaces. */
  settings?: string;
};

const KINDS: Record<Addon["kind"], string> = {
  sprite: "Sprite",
  terrain: "Terrain",
  weapon: "Weapon",
  trophy: "Trophy",
  "artillery-piece": "Artillery piece",
  "race-car": "Race car",
  background: "Background",
  sound: "Sound",
  music: "Music",
  family: "Family",
  character: "Character",
  screen: "Screen",
};

const many = (count: number, one: string) =>
  `${count} ${one}${count === 1 ? "" : "s"}`;

/** Each one once, in the order they came. */
const once = <Item>(items: readonly Item[]) => [...new Set(items)];

/** Only the fields of a pictures block, out of something that has more. */
const blockOf = ({
  width,
  height,
  fps,
  cell,
  smooth,
  poses,
}: PicturesBlock): PicturesBlock => ({
  width,
  height,
  fps,
  cell,
  smooth,
  poses,
});

/** The pictures an addon is drawn with, and its rig. */
function drawnWith(addon: Addon): { pictures?: PicturesBlock; rig?: Rig } {
  switch (addon.kind) {
    case "sprite":
      return { pictures: addon, rig: addon.rig };
    case "terrain":
    case "weapon":
    case "artillery-piece":
      return { pictures: addon };
    case "character":
      return { pictures: addon.sprite, rig: addon.sprite?.rig };
    default:
      return {};
  }
}

function scenesOf(addon: Addon): Scene[] {
  const scenes: Scene[] = [];
  const poses = (id: string, name: string, pictures: PicturesBlock) =>
    scenes.push({ id, name, is: "poses", pictures: blockOf(pictures) });
  const weapon = (of: (PicturesBlock & WeaponFields) | undefined) => {
    if (of) poses("weapon", "Weapon", of);
  };
  switch (addon.kind) {
    case "sprite":
      poses("pictures", "Pictures", addon);
      weapon(addon.rig?.weapon);
      break;
    case "terrain":
    case "weapon":
    case "artillery-piece":
      poses("pictures", "Pictures", addon);
      break;
    case "trophy":
      scenes.push({
        id: "picture",
        name: "Picture",
        is: "picture",
        file: addon.file,
      });
      break;
    case "background":
      scenes.push({
        id: "background",
        name: "Background",
        is: "background",
        background: { color: addon.color, layers: addon.layers },
      });
      break;
    case "screen":
      scenes.push({
        id: "screen",
        name: "Screen",
        is: "screen",
        screen: {
          frames: addon.frames,
          layers: addon.layers,
          background: addon.background,
          music: addon.music,
          weather: addon.weather,
        },
      });
      break;
    case "character":
      if (addon.sprite) poses("sprite", "Sprite", addon.sprite);
      weapon(addon.weapon ?? addon.sprite?.rig?.weapon);
      break;
    default:
      break;
  }
  if (!scenes.length && addon.poster)
    scenes.push({
      id: "poster",
      name: "Picture",
      is: "picture",
      file: addon.poster.file,
      alt: addon.poster.alt,
    });
  return scenes;
}

function soundsOf(addon: Addon): ViewedSound[] {
  if (addon.kind === "sound")
    return [{ name: addon.name, file: addon.file, loops: false }];
  if (addon.kind === "music")
    return [
      {
        name: addon.name,
        file: addon.file,
        seconds: addon.seconds,
        loops: true,
      },
    ];
  if (addon.kind === "screen" && addon.music)
    return [{ name: "Music", ...addon.music, loops: true }];
  return [];
}

function scriptsOf(addon: Addon): Viewed["scripts"] {
  const found: Viewed["scripts"] = [];
  const add = (name: string, file: string | undefined) => {
    if (file && !found.some((each) => each.file === file))
      found.push({ name, file });
  };
  if (addon.kind === "family" || addon.kind === "character")
    add("Script", addon.script);
  const { rig } = drawnWith(addon);
  add("Script", rig?.script);
  for (const piece of rig?.pieces ?? [])
    add(piece.name ?? piece.id, piece.script);
  return found;
}

function screenFacts(screen: ScreenFields): string[] {
  const ticks = screen.frames.reduce((sum, each) => sum + each, 0);
  const seconds = Math.round((ticks / ADDON_TICKS_PER_SECOND) * 10) / 10;
  const layers = screen.layers ?? [];
  const weather = once(
    (screen.weather ?? [])
      .map((each) => each.weather)
      .filter((each) => each !== "clear"),
  );
  const effects = once(
    layers.flatMap((layer) =>
      (layer.keys ?? []).flatMap(({ effect }) => (effect ? [effect] : [])),
    ),
  );
  return [
    many(screen.frames.length, "frame"),
    many(seconds, "second"),
    ...(weather.length ? [`Weather: ${weather.join(", ")}`] : []),
    ...(effects.length ? [`Effects: ${effects.join(", ")}`] : []),
    ...(layers.some(({ source }) => source.kind === "hero")
      ? ["Shows the player's hero"]
      : []),
  ];
}

function factsOf(addon: Addon): string[] {
  const facts: string[] = [];
  const add = (fact: string | false | undefined) => {
    if (fact) facts.push(fact);
  };
  add(addon.credit && `By ${addon.credit}`);
  add(addon.game && `Game: ${addon.game}`);
  add(addon.as && `As: ${addon.as}`);
  add(addon.from && `From: ${addon.from}`);
  const { pictures, rig } = drawnWith(addon);
  if (pictures) {
    add(`${pictures.width} × ${pictures.height}`);
    add(many(pictures.poses.length, "pose"));
  }
  if (rig)
    add(`Has a rig of ${many(rig.pieces.length, "piece")}. It is shown flat.`);
  switch (addon.kind) {
    case "weapon": {
      const grip = addon.grip ?? {
        x: addon.width / 2,
        y: (addon.height * 7) / 8,
      };
      add(`Attacks: ${addon.attacks}`);
      add(`Grip at ${grip.x}, ${grip.y}`);
      break;
    }
    case "background":
      add(many(addon.layers?.length ?? 0, "layer"));
      break;
    case "music":
      add("Plays round and round");
      break;
    case "family":
      add(addon.blocks && "A family of blocks");
      break;
    case "character":
      add(`Role: ${addon.role}`);
      add(addon.family && `Family: ${addon.family}`);
      break;
    case "race-car":
      add(addon.finish && `Finish: ${addon.finish}`);
      break;
    case "screen":
      facts.push(...screenFacts(addon));
      break;
    default:
      break;
  }
  return facts;
}

/** Reads the words of an `addon.json`, for showing. */
export function readViewed(json: string): Viewed {
  const { addon, problems } = readAddon(json);
  const nothing: Viewed = {
    addon: null,
    problems,
    title: "Addon",
    kind: "",
    facts: [],
    scenes: [],
    sounds: [],
    scripts: [],
    colors: [],
    levels: [],
  };
  if (!addon) return nothing;
  if (isAddonPointer(addon)) return { ...nothing, use: addon.use };
  const isCar = addon.kind === "race-car";
  return {
    addon,
    problems,
    title: addon.name,
    kind: KINDS[addon.kind],
    about: addon.about,
    facts: factsOf(addon),
    scenes: scenesOf(addon),
    sounds: soundsOf(addon),
    scripts: scriptsOf(addon),
    colors: isCar
      ? (["body", "accent", "trim"] as const).map((name) => ({
          name,
          color: addon.paint[name],
        }))
      : [],
    levels: isCar
      ? Object.entries(addon.levels ?? {}).map(([name, level]) => ({
          name,
          level,
        }))
      : [],
    settings:
      addon.kind === "character" && addon.settings
        ? JSON.stringify(addon.settings, null, 2)
        : undefined,
  };
}

/** The pictures a scene is drawn with, each once. */
export function sceneFiles(scene: Scene): string[] {
  const layersOf = (background: Background | undefined) =>
    (background?.layers ?? []).map(({ file }) => file);
  switch (scene.is) {
    case "poses":
      return once(scene.pictures.poses.map(({ file }) => file));
    case "picture":
      return [scene.file];
    case "background":
      return once(layersOf(scene.background));
    case "screen":
      return once([
        ...layersOf(scene.screen.background),
        ...(scene.screen.layers ?? []).flatMap(({ source }) =>
          source.kind !== "text" && source.file ? [source.file] : [],
        ),
      ]);
  }
}
