export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const CHAPTER_PAGE_MAX_MB = 50;
export const CHAPTER_PAGE_MAX_BYTES = CHAPTER_PAGE_MAX_MB * 1024 * 1024;
export const CHAPTER_SIZE_HINT = `até ${CHAPTER_PAGE_MAX_MB} MB por página`;
export const CHAPTER_FORMATS = "JPG, JPEG, JFIF, PNG, APNG, WebP, AVIF, GIF e BMP";
export const CHAPTER_ACCEPT =
  "image/jpeg,image/png,image/webp,image/avif,image/gif,image/bmp,.jfif,.jpe,.apng,.avif,.bmp";

export const IMAGE_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
  "image/bmp": "bmp",
};

type ImageType = keyof typeof IMAGE_EXTENSIONS;

/** The picker may supply an empty or generic MIME type. Check the same bytes on the server. */
export function detectImageType(bytes: Uint8Array, size = bytes.length): ImageType | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length < 8) return null;
  const tag = (offset: number, length = 4) =>
    String.fromCharCode(...bytes.subarray(offset, offset + length));
  if (tag(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (tag(0) === "RIFF" && tag(8) === "WEBP") return "image/webp";
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    bytes.length >= 13 &&
    /^(GIF87a|GIF89a)$/.test(tag(0, 6)) &&
    view.getUint16(6, true) &&
    view.getUint16(8, true)
  )
    return "image/gif";
  if (bytes.length >= 26 && tag(0, 2) === "BM") {
    const pixelOffset = view.getUint32(10, true);
    const headerSize = view.getUint32(14, true);
    if (headerSize >= 12 && pixelOffset >= 14 + headerSize && pixelOffset < size)
      return "image/bmp";
  }
  if (tag(4) === "ftyp") {
    const boxSize = view.getUint32(0);
    if (boxSize < 16 || boxSize > size || boxSize % 4) return null;
    // ISO BMFF also contains MP4 and HEIC. Require an AVIF major or compatible brand.
    for (let offset = 8; offset + 4 <= Math.min(boxSize, bytes.length, 128); offset += 4) {
      if (offset === 12) continue; // minor version
      const brand = tag(offset);
      if (brand === "avif" || brand === "avis") return "image/avif";
    }
  }
  return null;
}

const checked = new WeakMap<File, ImageType>();

export async function chapterImageType(file: File): Promise<ImageType> {
  const cached = checked.get(file);
  if (cached) return cached;
  if (!file.size) throw new Error("Arquivo vazio.");
  if (file.size > CHAPTER_PAGE_MAX_BYTES)
    throw new Error(`Página acima de ${CHAPTER_PAGE_MAX_MB} MB.`);
  const bytes = new Uint8Array(await file.slice(0, 128).arrayBuffer());
  const type = detectImageType(bytes, file.size);
  if (!type) throw new Error("Formato incompatível ou imagem inválida.");
  checked.set(file, type);
  return type;
}

/** Bound concurrent file reads, including when a folder contains thousands of pages. */
export async function checkChapterPages(files: File[], onProgress?: (done: number) => void) {
  const issues = new Map<File, string>();
  let next = 0;
  let done = 0;
  async function checkNext() {
    while (next < files.length) {
      const file = files[next++]!;
      try {
        await chapterImageType(file);
      } catch (error) {
        issues.set(file, error instanceof Error ? error.message : "Falha ao ler o arquivo.");
      }
      done += 1;
      if (done % 50 === 0 || done === files.length) onProgress?.(done);
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, files.length) }, checkNext));
  return issues;
}
