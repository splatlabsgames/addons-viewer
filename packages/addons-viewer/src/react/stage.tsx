"use client";

import { useEffect, useRef, useState } from "react";
import { Button, PickList, Says, useStill } from "@splatlabsgames/ui";

import type { Scene } from "../scenes";
import { createAddonView, type AddonView, type AddonViewState } from "../view";
import { useLatest } from "./latest";

/** The canvas with an addon's scenes on it, and what picks and plays them. */
export function Stage({
  title,
  scenes,
  url,
}: {
  title: string;
  scenes: readonly Scene[];
  url: (file: string) => string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<AddonView | null>(null);
  const urlRef = useLatest(url);
  const still = useStill();
  // What the view says of itself. It says so first once its pictures loaded.
  const [state, setState] = useState<AddonViewState | null>(null);

  useEffect(() => {
    const view = createAddonView(canvasRef.current!, {
      scenes,
      url: (file) => urlRef.current(file),
      still,
    });
    viewRef.current = view;
    const stop = view.watch(setState);
    return () => {
      stop();
      view.destroy();
      viewRef.current = null;
    };
  }, [scenes, still, urlRef]);

  const scene = scenes.find(({ id }) => id === state?.scene) ?? scenes[0];
  if (!scene) return null;
  const poses =
    scene.is === "poses" ? scene.pictures.poses.map(({ name }) => name) : [];
  const pose = poses.length
    ? state?.pose && poses.includes(state.pose)
      ? state.pose
      : poses[0]!
    : null;
  const label =
    scene.is === "picture" && scene.alt
      ? scene.alt
      : `${title}: ${scene.name}${pose ? `, ${pose}` : ""}`;
  const hasFrames = scene.is === "poses" && (state?.frames ?? 1) > 1;

  return (
    <div className="splat-addon-stage">
      {scenes.length > 1 ? (
        <div className="splat-addon-row" role="group" aria-label="What to show">
          {scenes.map(({ id, name }) => (
            <Button
              key={id}
              pressed={id === scene.id}
              onClick={() => viewRef.current?.show(id)}
            >
              {name}
            </Button>
          ))}
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        className="splat-addon-canvas"
        role="img"
        aria-label={label}
      />
      {poses.length > 1 || state?.moves || hasFrames ? (
        <div className="splat-addon-row">
          {pose && poses.length > 1 ? (
            <PickList
              label="Pose"
              value={pose}
              from={poses}
              onPick={(picked) => viewRef.current?.show(scene.id, picked)}
            />
          ) : null}
          {state?.moves ? (
            <Button
              onClick={() =>
                state.playing
                  ? viewRef.current?.pause()
                  : viewRef.current?.play()
              }
            >
              {state.playing ? "Pause" : "Play"}
            </Button>
          ) : null}
          {state && hasFrames ? (
            <span className="splat-addon-quiet">
              Frame {state.frame + 1} of {state.frames}
            </span>
          ) : null}
        </div>
      ) : null}
      {state?.missing.map((file) => (
        <Says key={file} good={false}>
          {file} can&apos;t be shown.
        </Says>
      ))}
    </div>
  );
}
