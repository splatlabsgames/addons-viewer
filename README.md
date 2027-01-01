# The addons viewer

Shows an addon of [Splat Labs](https://splatlabs.games): its pictures on a
canvas, its sounds and its scripts. An addon is a folder with `addon.json` in
it, as the [addon specification](https://splatscript.com/spec/addons/) says.

- [`packages/addons-viewer`](packages/addons-viewer): the drawing part, which
  needs no framework, and a React component built from
  [`@splatlabsgames/ui`](https://github.com/splatlabsgames/ui).

```bash
npm install @splatlabsgames/addons-viewer
```

[CONTRIBUTING.md](CONTRIBUTING.md) says how to work on it.
