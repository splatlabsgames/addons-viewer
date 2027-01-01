"use client";

import { useMemo } from "react";
import { isAddonColor } from "@splatlabsgames/addon-format";
import { Note } from "@splatlabsgames/ui";

import { readViewed } from "../scenes";
import { Scripts } from "./scripts";
import { Sounds } from "./sounds";
import { Stage } from "./stage";

export type AddonViewerProps = {
  /** The words of `addon.json`. */
  json: string;
  /** The address of one of the addon's files, for a picture or a sound. */
  url: (file: string) => string;
  /** A script's words. Without it, scripts are only named. */
  text?: (file: string) => Promise<string>;
};

/** The most a race car's level can be. */
const MOST_LEVEL = 5;

/**
 * Shows an addon: its name and kind, its pictures on a canvas, its sounds and
 * its scripts. It fetches nothing by itself, and everything from the addon is
 * shown as text.
 */
export function AddonViewer({ json, url, text }: AddonViewerProps) {
  const viewed = useMemo(() => readViewed(json), [json]);
  const errors = viewed.problems.filter(({ kind }) => kind === "error");
  const warnings = viewed.problems.filter(({ kind }) => kind !== "error");
  const wrong = errors.length ? errors : viewed.addon ? [] : warnings;
  const worth = wrong === warnings ? [] : warnings;

  return (
    <section className="splat-addon" aria-label={viewed.title}>
      <header className="splat-addon-head">
        <h2 className="splat-addon-name">{viewed.title}</h2>
        {viewed.kind ? <p className="splat-addon-kind">{viewed.kind}</p> : null}
      </header>
      {viewed.about ? (
        <p className="splat-addon-about">{viewed.about}</p>
      ) : null}
      {viewed.facts.length ? (
        <ul className="splat-addon-facts">
          {viewed.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      ) : null}
      {wrong.length ? (
        <Note title="This addon has a problem.">
          <ul className="splat-addon-problems">
            {wrong.map(({ message }, at) => (
              <li key={at}>{message}</li>
            ))}
          </ul>
        </Note>
      ) : null}
      {worth.length ? (
        <Note title="Worth a look.">
          <ul className="splat-addon-problems">
            {worth.map(({ message }, at) => (
              <li key={at}>{message}</li>
            ))}
          </ul>
        </Note>
      ) : null}
      {viewed.use ? (
        <Note>
          This file only says where the addon is: {viewed.use}. Addons
          aren&apos;t downloaded here.
        </Note>
      ) : null}
      {viewed.scenes.length ? (
        <Stage
          key={json}
          title={viewed.title}
          scenes={viewed.scenes}
          url={url}
        />
      ) : null}
      {viewed.colors.length ? (
        <div className="splat-addon-part">
          <h3 className="splat-addon-heading">Colors</h3>
          <ul className="splat-addon-colors">
            {viewed.colors.map(({ name, color }) => (
              <li key={name}>
                <span
                  className="splat-addon-swatch"
                  style={
                    isAddonColor(color) ? { background: color } : undefined
                  }
                />
                {name} <code>{color}</code>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {viewed.levels.length ? (
        <div className="splat-addon-part">
          <h3 className="splat-addon-heading">Levels</h3>
          <ul className="splat-addon-levels">
            {viewed.levels.map(({ name, level }) => (
              <li key={name}>
                <span>{name}</span>
                <meter min={0} max={MOST_LEVEL} value={level} />
                <span className="splat-addon-quiet">
                  {level} of {MOST_LEVEL}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {viewed.sounds.length ? (
        <Sounds key={json} sounds={viewed.sounds} url={url} />
      ) : null}
      <Scripts scripts={viewed.scripts} text={text} />
      {viewed.settings ? (
        <div className="splat-addon-part">
          <h3 className="splat-addon-heading">Settings</h3>
          <pre className="splat-addon-script">
            <code>{viewed.settings}</code>
          </pre>
        </div>
      ) : null}
    </section>
  );
}
