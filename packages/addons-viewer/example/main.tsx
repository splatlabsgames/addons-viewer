import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { AddonViewer } from "@splatlabsgames/addons-viewer/react";
import { PickList, SPLAT_LOOKS, type SplatLook } from "@splatlabsgames/ui";
import "@splatlabsgames/ui/styles.css";
import "@splatlabsgames/addons-viewer/styles.css";
import "./page.css";

/** The examples of the addon format: one of every kind, and a pointer. */
const ADDONS = [
  "hammer",
  "blob",
  "grass",
  "sword",
  "long-beam",
  "gold-cup",
  "red-racer",
  "hills",
  "boing",
  "tune",
  "guards",
  "baker",
  "opening",
  "pointer",
];
/** Not an addon at all, to see what the viewer says of one. */
const BROKEN = "a broken file";

type Read = { name: string; json: string };

function Page() {
  const [name, setName] = useState(ADDONS[0]!);
  const [look, setLook] = useState<SplatLook>("standard");
  const [read, setRead] = useState<Read | null>(null);
  const folder = `addons/${name}`;

  useEffect(() => {
    if (name === BROKEN) return;
    let isWanted = true;
    void fetch(`addons/${name}/addon.json`)
      .then((answer) => answer.text())
      .then((json) => {
        if (isWanted) setRead({ name, json });
      });
    return () => {
      isWanted = false;
    };
  }, [name]);

  const json =
    name === BROKEN
      ? '{ "addon": 1, "kind": "sprite", "name": "Half a sprite" }'
      : read?.name === name
        ? read.json
        : null;

  return (
    <main>
      <h1>Every kind of addon</h1>
      <div className="picks">
        <label>
          Addon
          <PickList
            label="Addon"
            value={name}
            from={[...ADDONS, BROKEN]}
            onPick={setName}
          />
        </label>
        <label>
          Look
          <PickList
            label="Look"
            value={look}
            from={SPLAT_LOOKS}
            onPick={(picked) => {
              document.documentElement.dataset.splatLook = picked;
              setLook(picked as SplatLook);
            }}
          />
        </label>
      </div>
      <div className="viewer">
        {json === null ? null : (
          <AddonViewer
            json={json}
            url={(file) => `${folder}/${file}`}
            text={async (file) => {
              const answer = await fetch(`${folder}/${file}`);
              if (!answer.ok) throw new Error(`${file} isn't there`);
              return answer.text();
            }}
          />
        )}
      </div>
    </main>
  );
}

createRoot(document.getElementById("page")!).render(<Page />);
