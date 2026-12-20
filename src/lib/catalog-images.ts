import { detectImageType } from "./chapter-images";

export const GROUP_LIMIT = 4;
export const GROUP_BYTES = 2 * 1024 * 1024;

// Reject unknown dimensions and animations before allocating decoded pixels.
export function staticDimensions(bytes: Uint8Array, size: number) {
  const type = detectImageType(bytes, size);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === "image/png" && bytes.length >= 33) {
    // acTL must precede IDAT for animated PNG. Skip long metadata headers.
    for (let i = 8; i + 8 <= bytes.length; i += 12 + view.getUint32(i)) {
      const chunk = view.getUint32(i + 4);
      if (chunk === 0x6163544c) return;
      if (chunk === 0x49444154) return [view.getUint32(16), view.getUint32(20)] as const;
    }
  }
  if (type === "image/jpeg") {
    for (let i = 2; i + 9 <= bytes.length && bytes[i] === 255;) {
      const marker = bytes[i + 1];
      if (marker === 0xc0 || marker === 0xc2)
        return [view.getUint16(i + 7), view.getUint16(i + 5)] as const;
      const len = view.getUint16(i + 2);
      if (len < 2 || marker === 0xda) return;
      i += len + 2;
    }
  }
  if (type === "image/bmp" && view.getUint32(14, true) >= 40)
    return [view.getUint32(18, true), Math.abs(view.getInt32(22, true))] as const;
  return undefined;
}

// Serialize pixel buffers, not uploads. Four decoded 8 MP pages can exhaust mobile memory.
let encoding = Promise.resolve();

// Keep the original resolution and only accept a meaningful reduction in bytes.
export async function optimizeCatalogImage(file: File, type: string): Promise<File> {
  if (
    file.size < 96 * 1024 ||
    !["image/png", "image/jpeg", "image/bmp"].includes(type) ||
    typeof createImageBitmap !== "function" ||
    typeof OffscreenCanvas !== "function"
  )
    return file;
  const previous = encoding;
  let release!: () => void;
  encoding = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  let bitmap: ImageBitmap | undefined;
  let canvas: OffscreenCanvas | undefined;
  try {
    const bytes = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
    if (detectImageType(bytes, file.size) !== type) return file;
    const dims = staticDimensions(bytes, file.size);
    if (!dims || !dims[0] || !dims[1] || Math.max(...dims) > 16383 || dims[0] * dims[1] > 8000000)
      return file;
    bitmap = await createImageBitmap(file);
    canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0);
    const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.9 });
    if (
      blob.type !== "image/webp" ||
      !blob.size ||
      blob.size > file.size * 0.9 ||
      ctx.isContextLost?.()
    )
      return file;
    return new File([blob], file.name.replace(/\.[^.]*$/, "") + ".webp", { type: blob.type });
  } catch {
    return file;
  } finally {
    release();
    bitmap?.close();
    if (canvas) canvas.width = canvas.height = 0;
  }
}

// Indexes preserve reading order even when groups finish out of order.
export function uploadGroups(files: File[], chapters: boolean) {
  const groups: number[][] = [];
  let bytes = 0;
  files.forEach((file, index) => {
    const group = groups.at(-1);
    if (!chapters || !group || group.length >= GROUP_LIMIT || bytes + file.size > GROUP_BYTES) {
      groups.push([index]);
      bytes = file.size;
    } else {
      group.push(index);
      bytes += file.size;
    }
  });
  return groups;
}
