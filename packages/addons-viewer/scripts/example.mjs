/**
 * The example page: every example addon of the addon format, in the viewer.
 *
 *   pnpm example                     shows it, and again after each change
 *   node scripts/example.mjs         only builds it, into example/dist
 */
import { copyFile, cp, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { context } from "esbuild";

const EXAMPLE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../example",
);
const outdir = path.join(EXAMPLE, "dist");
/** The addons to show come with the addon format's package. */
const ADDONS = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve(
      "@splatlabsgames/addon-format/package.json",
    ),
  ),
  "examples",
);

await rm(outdir, { recursive: true, force: true });
const page = await context({
  entryPoints: [path.join(EXAMPLE, "main.tsx")],
  outdir,
  bundle: true,
  format: "esm",
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  logLevel: "warning",
});
await page.rebuild();
await copyFile(
  path.join(EXAMPLE, "index.html"),
  path.join(outdir, "index.html"),
);
await cp(ADDONS, path.join(outdir, "addons"), { recursive: true });
if (process.argv.includes("--open")) {
  await page.watch();
  const { port } = await page.serve({ servedir: outdir, host: "127.0.0.1" });
  console.log(`The example is at http://localhost:${port} (Ctrl+C stops it).`);
} else {
  await page.dispose();
  console.log(`Built in ${outdir}.`);
}
