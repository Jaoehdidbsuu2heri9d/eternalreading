import { staticDimensions } from "./catalog-images";

// Only re-encode known still images. Avoid allocating several full comic pages at once.
let encoding = Promise.resolve();
export async function compactPage(source: Blob, signal: AbortSignal, width = 760) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(source.type) ||
    !globalThis.createImageBitmap ||
    !globalThis.OffscreenCanvas
  )
    return source;
  const bytes = new Uint8Array(await source.slice(0, 65536).arrayBuffer());
  let dims = staticDimensions(bytes, source.size);
  if (source.type === "image/webp" && bytes.length >= 30) {
    const text = String.fromCharCode(...bytes.slice(12, 16));
    if (text === "VP8 ")
      dims = [(bytes[26]! + bytes[27]! * 256) & 16383, (bytes[28]! + bytes[29]! * 256) & 16383];
    if (text === "VP8X" && !(bytes[20]! & 2)) {
      const size = (i: number) => 1 + bytes[i]! + 256 * bytes[i + 1]! + 65536 * bytes[i + 2]!;
      dims = [size(24), size(27)];
    }
  }
  if (!dims || dims[0] <= width || !dims[1] || dims[0] * dims[1] > 12000000 || dims[1] > 16383)
    return source;
  const prior = encoding;
  let done!: () => void;
  encoding = new Promise((resolve) => {
    done = resolve;
  });
  await prior;
  let bmp: ImageBitmap | undefined;
  try {
    if (signal.aborted) return source;
    bmp = await createImageBitmap(source, { resizeWidth: width, resizeQuality: "high" });
    const canvas = new OffscreenCanvas(bmp.width, bmp.height);
    const cx = canvas.getContext("2d");
    if (!cx || signal.aborted) return source;
    cx.drawImage(bmp, 0, 0);
    const result = await canvas.convertToBlob({ type: "image/webp", quality: 0.85 });
    return !cx.isContextLost?.() && result.size > 0 && result.size < source.size ? result : source;
  } catch {
    return source;
  } finally {
    bmp?.close();
    done();
  }
}
