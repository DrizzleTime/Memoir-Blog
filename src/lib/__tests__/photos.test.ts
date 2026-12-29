import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { imageSrcSet, parseImageWidth } from "@/lib/image-sizes";
import { getImageVariant, removeImageVariants } from "@/lib/image-variants";
import { parsePhotoDate } from "@/lib/photo-info";

test("only supported local image sizes are requested; GIFs, external links and derivatives are excluded", () => {
  for (const src of ["https://example.org/a.jpg", "/a.jpg", "/uploads/a.gif", "/uploads/a-memoir.webp", "/uploads/a.jpg?w=400"]) {
    assert.equal(imageSrcSet(src), undefined);
  }
  assert.equal(imageSrcSet("/uploads/image 1.png?v=1#test"),
    [400, 800, 1200].map((width) => `/uploads/image%201.png?v=1&w=${width} ${width}w`).join(", "));
  assert.equal(parseImageWidth("800"), 800);
  assert.equal(parseImageWidth("801"), undefined);
});

test("EXIF camera time is preserved, impossible dates fall back to upload time", () => {
  assert.equal(parsePhotoDate("2024:02:29 23:59:59"), "2024-02-29T23:59:59");
  assert.equal(parsePhotoDate("2025-02-29 13:00:00"), null);
  assert.equal(parsePhotoDate("0000:00:00 00:00:00"), null);
  assert.equal(parsePhotoDate(), null);
});

test("concurrent thumbnail requests share a file, preserve aspect ratio and never enlarge", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "memoir-photo-"));
  try {
    const file = path.join(dir, "photo.jpg");
    await sharp({ create: { width: 800, height: 600, channels: 3, background: "#abcdef" } })
      .jpeg().toFile(file);
    const [small, again, large] = await Promise.all([
      getImageVariant(file, 400), getImageVariant(file, 400), getImageVariant(file, 1200),
    ]);
    assert.ok(small && large);
    assert.equal(small, again);
    const info = await sharp(small).metadata();
    assert.deepEqual([info.format, info.width, info.height], ["webp", 400, 300]);
    assert.equal((await sharp(large).metadata()).width, 800);
    assert.equal((await readdir(dir)).length, 3);
    await removeImageVariants(file);
    assert.deepEqual(await readdir(dir), ["photo.jpg"]);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
