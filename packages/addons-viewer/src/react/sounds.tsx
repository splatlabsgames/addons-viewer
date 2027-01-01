"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Says } from "@splatlabsgames/ui";

import type { ViewedSound } from "../scenes";
import { playSound, type Playing } from "../sound";

/** An addon's sounds, each with a button that plays it. One plays at a time. */
export function Sounds({
  sounds,
  url,
}: {
  sounds: readonly ViewedSound[];
  url: (file: string) => string;
}) {
  /** The file that plays. */
  const [playing, setPlaying] = useState<string | null>(null);
  const [problem, setProblem] = useState("");
  const nowRef = useRef<Playing | null>(null);
  // Leaving the page stops it.
  useEffect(() => () => nowRef.current?.stop(), []);

  const press = (sound: ViewedSound) => {
    nowRef.current?.stop();
    nowRef.current = null;
    setProblem("");
    if (playing === sound.file) {
      setPlaying(null);
      return;
    }
    setPlaying(sound.file);
    nowRef.current = playSound(url(sound.file), sound, (wrong) => {
      nowRef.current = null;
      setPlaying(null);
      setProblem(wrong ?? "");
    });
  };

  return (
    <div className="splat-addon-part">
      <h3 className="splat-addon-heading">
        {sounds.length === 1 ? "Sound" : "Sounds"}
      </h3>
      {sounds.map((sound) => (
        <div key={sound.file} className="splat-addon-row">
          <span>{sound.name}</span>
          <Button onClick={() => press(sound)}>
            {playing === sound.file ? "Stop" : "Play"}
          </Button>
        </div>
      ))}
      <Says good={problem ? false : undefined}>{problem}</Says>
    </div>
  );
}
