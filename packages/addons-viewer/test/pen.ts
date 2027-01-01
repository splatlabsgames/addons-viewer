/**
 * A pen that draws nothing and writes down what it was asked: each call with
 * its arguments, and each setting as `["set fillStyle", "#fff"]`.
 */
export type Call = [name: string, ...args: unknown[]];

export function recordingPen() {
  const calls: Call[] = [];
  const settings: Record<string, unknown> = {};
  const pen = new Proxy(
    {},
    {
      get(_, name: string) {
        if (name in settings) return settings[name];
        // Every letter is 10 wide.
        if (name === "measureText")
          return (text: string) => ({ width: text.length * 10 });
        return (...args: unknown[]) => void calls.push([name, ...args]);
      },
      set(_, name: string, value: unknown) {
        settings[name] = value;
        calls.push([`set ${name}`, value]);
        return true;
      },
    },
  ) as CanvasRenderingContext2D;
  return {
    pen,
    calls,
    /** The calls of one name, without the name. */
    named: (name: string) =>
      calls.filter(([each]) => each === name).map(([, ...args]) => args),
  };
}

/** A pretend picture of a size. */
export const picture = (width: number, height: number) =>
  ({ naturalWidth: width, naturalHeight: height }) as HTMLImageElement;
