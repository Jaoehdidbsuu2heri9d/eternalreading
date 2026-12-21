import { expect, test } from "bun:test";
import {
  chapterImageType,
  detectImageType,
  CHAPTER_PAGE_MAX_BYTES,
  IMAGE_MAX_BYTES,
} from "../src/lib/chapter-images";
import {
  numberConflict,
  parseChapterNumber,
  prepareChapterFolder,
} from "../src/lib/chapter-import";

// AVIF 64 × 96, encoded with libaom.
const avif = Buffer.from(
  "AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAAeAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAABAAAAAYAAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAmbWRhdAoGGBW/vtgEMhQUAAAAKAAAIAHFelrSr5N+TprrwA==",
  "base64",
);

function page(path: string, bytes: BlobPart = avif, type = "") {
  const file = new File([bytes], path.split("/").at(-1)!, { type });
  Object.defineProperty(file, "webkitRelativePath", { value: path });
  return file;
}

test("AVIF com MIME vazio, genérico ou incorreto é identificado pelo conteúdo", async () => {
  for (const type of ["", "application/octet-stream", "image/jpeg", "image/avif"]) {
    expect(await chapterImageType(page("01/1.AVIF", avif, type))).toBe("image/avif");
  }
  const compatible = Buffer.from(avif);
  compatible.write("mif1", 8);
  expect(detectImageType(compatible)).toBe("image/avif");
  compatible.write("heic", 16);
  expect(detectImageType(compatible)).toBeNull();
  expect(detectImageType(avif.slice(0, 12))).toBeNull();
  expect(detectImageType(Buffer.from("<svg></svg>"))).toBeNull();
});

test("assinaturas dos formatos de página e limite por arquivo", async () => {
  expect(detectImageType(Buffer.from("ffd8ffe0", "hex"))).toBe("image/jpeg");
  expect(detectImageType(Buffer.from("89504e470d0a1a0a", "hex"))).toBe("image/png");
  expect(detectImageType(Buffer.from("RIFF0000WEBP"))).toBe("image/webp");
  expect(detectImageType(Buffer.from("GIF89a\x01\0\x01\0\0\0\0"))).toBe("image/gif");
  const bmp = Buffer.alloc(58);
  bmp.write("BM");
  bmp.writeUInt32LE(54, 10);
  bmp.writeUInt32LE(40, 14);
  expect(detectImageType(bmp)).toBe("image/bmp");
});

test("o limite de 50 MB vale por página e não pela soma do capítulo", async () => {
  const sized = (name: string, size: number) => {
    const file = page(name);
    Object.defineProperty(file, "size", { value: size });
    return file;
  };
  expect(IMAGE_MAX_BYTES).toBe(10 * 1024 * 1024);
  expect(CHAPTER_PAGE_MAX_BYTES).toBe(50 * 1024 * 1024);
  const files = [
    sized("01/1.avif", IMAGE_MAX_BYTES + 1),
    sized("01/2.avif", CHAPTER_PAGE_MAX_BYTES),
  ];
  const { chapters, report } = await prepareChapterFolder(files, new Map(), new Set());
  expect(report.issues).toHaveLength(0);
  expect(chapters[0]?.files).toHaveLength(2);
  await expect(chapterImageType(sized("01/3.avif", CHAPTER_PAGE_MAX_BYTES + 1))).rejects.toThrow(
    "50 MB",
  );
});

test("2.654 páginas AVIF em ordem natural sem depender do MIME nem da extensão", async () => {
  const files = Array.from({ length: 2654 }, (_, i) => page(`Lote/Capítulo 3/${2654 - i}.avif`));
  const { chapters, report } = await prepareChapterFolder(files, new Map(), new Set());
  expect(report.issues).toHaveLength(0);
  expect(chapters).toHaveLength(1);
  expect(chapters[0]!.files.map((file) => file.name)).toEqual(
    files.map((file) => file.name).reverse(),
  );
});

test("pula números publicados, rascunhos e outros lotes e reserva extras decimais", async () => {
  const existing = new Map([
    [1, { id: "a", status: "published" }],
    [2.5, { id: "b", status: "draft" }],
  ]);
  const { chapters, report } = await prepareChapterFolder(
    [
      page("Lote/Capítulo 01/1.avif"),
      page("Lote/Cap 2,50/1.avif"),
      page("Lote/03/1.avif"),
      page("Lote/04/1.avif"),
      page("Lote/Extra/1.avif"),
      page("Lote/04/.DS_Store", "auxiliar"),
    ],
    existing,
    new Set([3]),
  );
  expect(report.skipped).toHaveLength(3);
  expect(report.metadata).toBe(1);
  expect(chapters.map((c) => c.number)).toEqual(["4", "5"]);
  expect(numberConflict(existing, 2.5, "b")).toBeNull();
  expect(numberConflict(existing, 2.5, "outro")).toBeTruthy();
  expect(numberConflict(existing, 1, "a")).toBeTruthy();
});

test("uma página incompatível impede só o capítulo incompleto", async () => {
  const { chapters, report } = await prepareChapterFolder(
    [
      page("Lote/4/1.avif"),
      page("Lote/4/2.avif", "arquivo inválido", "image/avif"),
      page("Lote/5/1"),
      page("Lote/__MACOSX/._1.avif", "auxiliar"),
    ],
    new Map(),
    new Set(),
  );
  expect(chapters.map((c) => c.number)).toEqual(["5"]);
  expect(report.issues[0]).toContain("2.avif");
  expect(report.metadata).toBe(1);
});

test("duas pastas com o mesmo número não duplicam o envio nem travam as seguintes", async () => {
  const { chapters, report } = await prepareChapterFolder(
    [page("Lote/Cap 01/01.avif"), page("Lote/Capítulo 1/01.avif"), page("Lote/Capítulo 2/01.avif")],
    new Map(),
    new Set(),
  );
  expect(chapters.map((c) => c.number)).toEqual(["1", "2"]);
  expect(report.skipped[0]).toContain("repetido");
});

test("pasta única e números válidos para numeric(8,2)", async () => {
  const { chapters } = await prepareChapterFolder(
    [page("Capítulo 12/1.avif")],
    new Map(),
    new Set(),
  );
  expect(chapters[0]!.number).toBe("12");
  for (const text of ["", " ", "2.001", "1e3", "-1", "100000.01"])
    expect(parseChapterNumber(text)).toBeNull();
  expect(parseChapterNumber("0")).toBe(0);
  expect(parseChapterNumber("10,50")).toBe(10.5);
});

test("alerta sobre lacunas, repetição e pastas iguais sem descartar extras", async () => {
  const list = ["1", "2"].flatMap((n) =>
    ["01", "03", "003"].map((i) => page("obra/" + n + "/" + i + ".avif")),
  );
  const { chapters } = await prepareChapterFolder(list, new Map(), new Set());
  expect(chapters).toHaveLength(2);
  expect(chapters[0]?.checks).toContain("Salto de 1 para 3");
  expect(chapters[0]?.checks).toContain("Página 3 repetida");
  expect(chapters[1]?.checks).toContain("Conteúdo idêntico a 1");
});
