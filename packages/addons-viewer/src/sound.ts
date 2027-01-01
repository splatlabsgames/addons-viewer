/**
 * Plays an addon's sound from where the page says it is. A sound plays once.
 * Music goes round and round: from its start to `seconds`, then again.
 */

const CANT_PLAY = "That sound can't be played here.";

export type Playing = { stop(): void };

/**
 * `onEnd` is called once the sound is done, with what went wrong if it
 * couldn't be played. It isn't called after `stop`.
 */
export function playSound(
  url: string,
  { seconds, loops }: { seconds?: number; loops: boolean },
  onEnd: (problem?: string) => void,
): Playing {
  const audio = new Audio(url);
  let isOver = false;
  const end = (problem?: string) => {
    if (isOver) return;
    isOver = true;
    audio.pause();
    onEnd(problem);
  };
  audio.loop = loops;
  if (loops && seconds)
    audio.addEventListener("timeupdate", () => {
      if (audio.currentTime >= seconds) audio.currentTime = 0;
    });
  audio.addEventListener("ended", () => end());
  audio.addEventListener("error", () => end(CANT_PLAY));
  audio.play().catch(() => end(CANT_PLAY));
  return {
    stop() {
      if (isOver) return;
      isOver = true;
      audio.pause();
    },
  };
}
