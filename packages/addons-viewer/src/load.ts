/**
 * Loads an addon's pictures from where the page says they are. The page gives
 * an address for each file: nothing is fetched by any other way.
 */

/** A picture that is loaded, and can be drawn. */
export type Picture =
  HTMLImageElement | HTMLCanvasElement | ImageBitmap | OffscreenCanvas;

export type Loaded = {
  pictures: Map<string, HTMLImageElement>;
  /** The files that couldn't be loaded, in the order they were asked for. */
  missing: string[];
};

export async function loadPictures(
  files: readonly string[],
  url: (file: string) => string,
): Promise<Loaded> {
  const pictures = new Map<string, HTMLImageElement>();
  const failed = new Set<string>();
  await Promise.all(
    files.map(
      (file) =>
        new Promise<void>((done) => {
          const picture = new Image();
          picture.decoding = "async";
          picture.onload = () => {
            pictures.set(file, picture);
            done();
          };
          picture.onerror = () => {
            failed.add(file);
            done();
          };
          picture.src = url(file);
        }),
    ),
  );
  return { pictures, missing: files.filter((file) => failed.has(file)) };
}
