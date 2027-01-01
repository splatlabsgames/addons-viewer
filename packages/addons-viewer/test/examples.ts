/**
 * The example addons of the addon format, which come with its package: one of
 * every kind, and a pointer.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const FOLDER = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve(
      "@splatlabsgames/addon-format/package.json",
    ),
  ),
  "examples",
);

export const EXAMPLES = fs.readdirSync(FOLDER).sort();

/** The words of an example's `addon.json`. */
export const jsonOf = (name: string) =>
  fs.readFileSync(path.join(FOLDER, name, "addon.json"), "utf8");

/** The words of one of an example's files. */
export const wordsOf = (name: string, file: string) =>
  fs.readFileSync(path.join(FOLDER, name, file), "utf8");
