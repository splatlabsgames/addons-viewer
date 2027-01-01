"use client";

import { useEffect, useState } from "react";

import type { Viewed } from "../scenes";
import { useLatest } from "./latest";

type ReadText = (file: string) => Promise<string>;

/** One script's words, as text. Null while they load, false when they can't. */
function Script({
  name,
  file,
  text,
}: {
  name: string;
  file: string;
  text: ReadText | undefined;
}) {
  const [words, setWords] = useState<string | false | null>(null);
  const textRef = useLatest(text);
  const canRead = text !== undefined;
  useEffect(() => {
    if (!canRead) return;
    let isWanted = true;
    Promise.resolve()
      .then(() => textRef.current?.(file))
      .then(
        (read) => {
          if (isWanted) setWords(read ?? false);
        },
        () => {
          if (isWanted) setWords(false);
        },
      );
    return () => {
      isWanted = false;
    };
  }, [canRead, file, textRef]);

  return (
    <div className="splat-addon-part">
      <h3 className="splat-addon-heading">{name}</h3>
      {!canRead ? (
        <p className="splat-addon-quiet">Its script is {file}.</p>
      ) : words === null ? (
        <p className="splat-addon-quiet">Loading…</p>
      ) : words === false ? (
        <p className="splat-addon-quiet">This script can&apos;t be shown.</p>
      ) : (
        <pre className="splat-addon-script">
          <code>{words}</code>
        </pre>
      )}
    </div>
  );
}

/** An addon's scripts. Their words are shown as text, and never run. */
export function Scripts({
  scripts,
  text,
}: {
  scripts: Viewed["scripts"];
  text: ReadText | undefined;
}) {
  return scripts.map(({ name, file }) => (
    <Script key={file} name={name} file={file} text={text} />
  ));
}
