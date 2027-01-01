# Contributing

## Setup

You need Node 22.12 or newer. `corepack enable` gets you the right pnpm.

```bash
pnpm install
pnpm check      # format, lint, types, tests and the packed package
pnpm example    # a page with every kind of addon on it
```

## Good to know

The viewer is made to sit in a page with a strict policy, such as a desktop
app's. Four rules keep it so, and `packages/addons-viewer/test/rules.test.ts`
holds the code to them:

- **It never goes on the network.** No `fetch`, no `XMLHttpRequest`. The page
  that uses it says where each file is, and hands over a script's words.
- **It runs nothing and writes no HTML.** No `innerHTML`,
  `dangerouslySetInnerHTML`, `eval`, `new Function` or `createObjectURL`, and no
  `<style>` made by code. Its styles are one CSS file. Everything from an addon
  is shown as text.
- **The drawing part has no React in it.** Nothing in
  `packages/addons-viewer/src` outside `src/react` may import React or
  `@splatlabsgames/ui`. Its drawing functions take pictures that are loaded
  already, so a page that loads pictures its own way can use them.
- **Pictures load through `new Image()`** with the address the page gives, and
  `crossOrigin` is never set.

And:

- **What an addon is isn't here.** The
  [addon format](https://github.com/splatlabsgames/addon-format) says it, and
  its problems are shown in its own words. The viewer draws by the rules of its
  specification, and the tests use its examples.
- **Screens show their first frame, and rigs their flat poses.** Playing them
  isn't built yet. `src/math.ts` and `src/draw.ts` are where it goes.
- **Changes are noted.** Add a line under `## Unreleased` in the package's
  `CHANGELOG.md`.

## Releasing

For maintainers. Releases are made on GitHub:

1. Check that the changelog has notes under `## Unreleased`.
2. Go to **Actions**, then **Publish to npm**, then **Run workflow**.
3. Pick `patch`, `minor` or `major`. While the version starts with `0.`, use
   `minor` for a breaking change. `major` makes it 1.0.0.

To see what would happen first, check **Dry run**.

If publishing fails after the version was committed, use **Re-run failed
jobs**. It publishes the same version, without raising it again.

npm trusts this repository's `publish.yml` workflow, so there is no token to
look after. If that file is renamed, change its name in the package's settings
on npm too.

### Publishing by hand

From an up-to-date `main`, signed in with `npm login`:

```bash
node scripts/release.mjs --bump patch
pnpm check
git commit -am "Release 0.1.1"
git tag v0.1.1
git push origin main v0.1.1
cd packages/addons-viewer
pnpm publish
```

The first line raises the version and dates the changelog. Use the version it
prints in the commit and the tag. `pnpm publish --dry-run` shows what would be
sent.

Use `pnpm publish`, not `npm publish`. In this repository the package points at
its TypeScript source. pnpm points it at the built `dist` folder, and npm
doesn't, so what npm sends can't be used.
