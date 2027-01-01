import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src");

const files = fs
  .readdirSync(SRC, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name));

const read = (file: string) => fs.readFileSync(file, "utf8");
const named = (file: string) => path.relative(SRC, file);

/**
 * What would stop the viewer from working in a page with a strict policy, or
 * would let an addon do more than be shown.
 */
const NEVER = [
  "fetch(",
  "XMLHttpRequest",
  "sendBeacon",
  "WebSocket",
  "innerHTML",
  "outerHTML",
  "insertAdjacentHTML",
  "dangerouslySetInnerHTML",
  "eval(",
  "new Function",
  "createObjectURL",
  "crossOrigin",
  'createElement("style")',
  "document.write",
];

test("the viewer never goes on the network, and runs and writes nothing", () => {
  assert.ok(files.length > 8);
  for (const file of files)
    for (const word of NEVER)
      assert.ok(!read(file).includes(word), `${named(file)} has ${word}`);
});

test("the drawing part has no React in it", () => {
  for (const file of files.filter((each) => path.dirname(each) === SRC))
    assert.doesNotMatch(
      read(file),
      /from "(react|react-dom|@splatlabsgames\/ui)["/]/,
      named(file),
    );
});

test("each file of the React part says it is for the page", () => {
  for (const file of files.filter((each) => each.endsWith(".tsx")))
    assert.ok(read(file).startsWith('"use client";\n'), named(file));
});
