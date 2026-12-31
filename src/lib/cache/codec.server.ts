// Cap both the wire value and decompressed JSON, including data read from Redis.
export const MAX_JSON = 768 * 1024;
const MAX_WIRE = 64 * 1024;
const utf8 = new TextEncoder();
const unsafe =
  /[?&](token|signature|x-amz-signature|access_token|sig)=|\/storage\/v1\/object\/sign\//i;
export function admissible(json: string) {
  return json.length <= MAX_JSON && utf8.encode(json).byteLength <= MAX_JSON && !unsafe.test(json);
}
async function transform(bytes: Uint8Array, decompress: boolean) {
  const codec = decompress ? new DecompressionStream("gzip") : new CompressionStream("gzip");
  const reader = new Blob([new Uint8Array(bytes)]).stream().pipeThrough(codec).getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > (decompress ? MAX_JSON : MAX_WIRE * 0.75)) {
      await reader.cancel();
      throw new Error("cache size");
    }
    chunks.push(value);
  }
  const output = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    output.set(c, offset);
    offset += c.length;
  }
  return output;
}
export async function encode(json: string, until: number) {
  if (!admissible(json)) return null;
  const raw = utf8.encode(json);
  if (raw.length < 2048) return until + "|j" + json;
  const compressed = await transform(raw, false);
  let binary = "";
  for (let i = 0; i < compressed.length; i += 8192)
    binary += String.fromCharCode(...compressed.subarray(i, i + 8192));
  const wire = until + "|z" + btoa(binary);
  return wire.length <= MAX_WIRE ? wire : null;
}
export async function decode(wire: string, now: number, maxTTL: number) {
  if (typeof wire !== "string" || wire.length > MAX_WIRE) return null;
  const pos = wire.indexOf("|");
  const until = Number(wire.slice(0, pos));
  if (pos < 1 || !Number.isSafeInteger(until) || until <= now || until > now + maxTTL * 1000)
    return null;
  if (wire[pos + 1] !== "z" && wire[pos + 1] !== "j") return null;
  const data = wire.slice(pos + 2);
  const json =
    wire[pos + 1] === "z"
      ? new TextDecoder().decode(
          await transform(
            Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
            true,
          ),
        )
      : data;
  if (!admissible(json) || !Array.isArray(JSON.parse(json))) return null;
  return { json, until };
}
