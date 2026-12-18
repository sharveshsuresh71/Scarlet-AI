import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPreview } from "./preview-film.mjs";

const dir = await mkdtemp(join(tmpdir(), "html-anime-preview-"));
try {
  const manifest = fileURLToPath(new URL("../examples/moonlight-promise.json", import.meta.url));
  const result = await buildPreview(manifest, dir);
  assert.equal(result.scenes, 3);
  assert.equal(result.frames, 1440);
  const timeline = JSON.parse(await readFile(join(dir, "timeline.json"), "utf8"));
  assert.equal(timeline.totalFrames, 1440);
  for (let i = 1; i <= 3; i++) {
    const html = await readFile(join(dir, `scene-${String(i).padStart(3, "0")}`, "index.html"), "utf8");
    const gsapScript = html.match(
      /<script src="(https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@[^"]+\/dist\/gsap\.min\.js)"><\/script>/
    );
    assert.ok(gsapScript, "Preview should include the GSAP CDN script");
    assert.match(
      gsapScript[1],
      /^https:\/\/cdn\.jsdelivr\.net\/npm\/gsap@[^/]+\/dist\/gsap\.min\.js$/,
      "GSAP URL should match the renderer's wildcard route"
    );
    assert.match(html, /data-composition-id="film"/);
    assert.match(html, /data-duration="20"/);
    assert.match(html, /window.__timelines\["film"\]/);
    assert.match(html, /<svg /);
  }
  const scene1 = await readFile(join(dir, "scene-001", "index.html"), "utf8");
  const scene2 = await readFile(join(dir, "scene-002", "index.html"), "utf8");
  const scene3 = await readFile(join(dir, "scene-003", "index.html"), "utf8");
  assert.match(scene1, /id="plate"/, "opening scene must use the photographic film plate");
  assert.match(scene1, /FIELD INVESTIGATION/, "opening scene must establish the field investigation");
  assert.match(scene2, /id="plate"/, "evidence scene must use the photographic film plate");
  assert.match(scene2, /ACCEPT ALL/, "evidence scene must compare the prominent choice");
  assert.match(scene2, /REJECT/, "evidence scene must compare the secondary choice");
  assert.match(scene3, /id="plate"/, "resolution scene must use the photographic film plate");
  assert.match(scene3, /Reject optional/, "resolution scene must make rejection visible");
  assert.notEqual(scene1, scene2, "scene compositions must differ");
  assert.notEqual(scene2, scene3, "scene compositions must differ");
  console.log("Film preview generation tests passed");
} finally {
  await rm(dir, { recursive: true, force: true });
}
