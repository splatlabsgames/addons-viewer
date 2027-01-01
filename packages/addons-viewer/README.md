# @splatlabsgames/addons-viewer

Shows an addon of [Splat Labs](https://splatlabs.games): its pictures on a
canvas, its sounds and its scripts. An addon is a folder with `addon.json` in
it, as the [addon specification](https://splatscript.com/spec/addons/) says.

There are three ways in:

| Import                                     | What                                           |
| ------------------------------------------ | ---------------------------------------------- |
| `@splatlabsgames/addons-viewer`            | The drawing part. It needs no framework        |
| `@splatlabsgames/addons-viewer/react`      | `AddonViewer`, built from `@splatlabsgames/ui` |
| `@splatlabsgames/addons-viewer/styles.css` | Its styles. Load the `ui` stylesheet before it |

> **Early days.** While the version starts with `0.`, any release may change
> the API.

## Install

```sh
npm install @splatlabsgames/addons-viewer
```

The React component also needs React 19 or newer and
[`@splatlabsgames/ui`](https://github.com/splatlabsgames/ui):

```sh
npm install @splatlabsgames/ui react react-dom
```

## The React component

The `tsx` block in this README is a whole file. The tests run it.

```tsx
import { AddonViewer } from "@splatlabsgames/addons-viewer/react";
import "@splatlabsgames/ui/styles.css";
import "@splatlabsgames/addons-viewer/styles.css";

const json = JSON.stringify({
  addon: 1,
  kind: "sprite",
  name: "Hammer",
  about: "A hammer that walks, and swings.",
  width: 16,
  height: 16,
  poses: [
    { name: "Walk down", as: "walk down", file: "walk-down.png", frames: 4 },
    { name: "Swing", file: "swing.png", frames: 6, loop: false },
  ],
});

export default function Hammer() {
  return <AddonViewer json={json} url={(file) => `/addons/hammer/${file}`} />;
}
```

| Prop   | Type                                | Means                                                             |
| ------ | ----------------------------------- | ----------------------------------------------------------------- |
| `json` | `string`                            | The words of `addon.json`                                         |
| `url`  | `(file: string) => string`          | The address of one of the addon's files, for a picture or a sound |
| `text` | `(file: string) => Promise<string>` | Optional. A script's words. Without it, scripts are only named    |

The viewer never fetches anything. Your page reads `addon.json`, says where
each file is, and hands over a script's words when it has them.

When the look is calm (`data-splat-look="calm"` or `"contrast"`, as `ui` has
it) or the reader asked for less motion, nothing moves until **Play** is
pressed.

## The drawing part

Without React, `readViewed` says what there is to show of an addon, and
`createAddonView` shows it on a canvas of yours:

```ts
import { createAddonView, readViewed } from "@splatlabsgames/addons-viewer";

const viewed = readViewed(json);
console.log(viewed.title, viewed.kind, viewed.facts);

const canvas = document.querySelector("canvas")!;
const view = createAddonView(canvas, {
  scenes: viewed.scenes,
  url: (file) => `/addons/hammer/${file}`,
});

view.show("pictures", "Swing");
view.watch((state) => console.log(state.frame, "of", state.frames));
view.pause();
view.destroy();
```

`readViewed` never throws. For a file with an error it gives the problems, in
the words of
[`@splatlabsgames/addon-format`](https://github.com/splatlabsgames/addon-format),
and no scene.

The canvas takes the size your CSS gives it. The view draws only while
something moves.

The functions the view draws with are there too, for a page that loads
pictures its own way. Each takes a 2D pen and pictures that are loaded
already: `drawPose`, `drawPicture`, `drawBackground`, `drawScreenStill` and
`drawChecks`. `poseFrame`, `fitInto`, `layerCopies` and `screenStill` do their
sums, and `playSound` plays a sound.

## What each kind shows

| Kind                                      | On the canvas                                      | Beside it                                           |
| ----------------------------------------- | -------------------------------------------------- | --------------------------------------------------- |
| `sprite`, `terrain`, `artillery-piece`    | Its poses playing                                  | Pose list, Play/Pause, "Frame 2 of 4"               |
| `sprite` with a `rig`                     | Its flat poses                                     | Fact: "Has a rig of 2 pieces. It is shown flat."    |
| `weapon`                                  | Its poses playing                                  | Facts: "Attacks: swings", "Grip at 8, 14"           |
| `trophy`                                  | Its picture                                        |                                                     |
| `race-car`                                | Its `poster`, when it has one                      | Its three paint colors, its `finish`, its levels    |
| `background`                              | Its layers, the view moving slowly                 | Play/Pause                                          |
| `sound`, `music`                          | Its `poster`, when it has one                      | A Play button. Music goes round and round           |
| `family`                                  | Its `poster`, when it has one                      | Its script                                          |
| `character`                               | Its `sprite`; a **Weapon** button shows its weapon | Its script, role, family and settings               |
| `screen`                                  | Its first frame, still                             | Facts: frames, seconds, weather, effects; its music |
| A pointer                                 | Nothing                                            | A note with the address                             |
| A file with errors, or of an unknown kind | Nothing                                            | The problems, in `addon-format`'s own messages      |

Screens show their first frame, and a sprite with a rig shows its flat poses.
Playing them isn't built yet.

## Made for a strict page

The viewer is made to sit in a page with a strict content policy, such as a
desktop app's. It needs no more than `img-src` for the pictures, `media-src`
for the sounds and `style-src` for its one stylesheet.

- **It never goes on the network.** No `fetch`, no `XMLHttpRequest`.
- **It runs nothing and writes no HTML.** No `innerHTML`, `eval`,
  `new Function` or `blob:` addresses, and no `<style>` made by code.
  Everything from an addon is shown as text.
- **The drawing part has no React in it**, and its drawing functions take
  pictures that are loaded already.
- **Pictures load through `new Image()`** with the address your page gives,
  and `crossOrigin` is never set.

## License

MIT
