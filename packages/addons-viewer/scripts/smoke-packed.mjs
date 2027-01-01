/**
 * Uses the package as npm would give it (see packed.mjs): the README's own
 * component, drawn on a server, then both of its ways in.
 *
 *   pnpm --filter @splatlabsgames/addons-viewer smoke
 */
import path from "node:path";
import { fileURLToPath } from "node:url";

import { smokePacked } from "./packed.mjs";

smokePacked({
  packageDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  documents: ["README.md"],
  check: `
const viewer = await import("@splatlabsgames/addons-viewer");
const viewed = viewer.readViewed(
  JSON.stringify({
    addon: 1,
    kind: "sprite",
    name: "Dot",
    width: 16,
    height: 16,
    poses: [{ name: "Stand", file: "stand.png" }],
  }),
);
assert.deepEqual(
  viewed.problems.filter((problem) => problem.kind === "error"),
  [],
);
assert.equal(viewed.kind, "Sprite");
assert.equal(viewed.scenes.length, 1);
assert.equal(typeof viewer.createAddonView, "function");
const react = await import("@splatlabsgames/addons-viewer/react");
assert.equal(typeof react.AddonViewer, "function");
`,
});
