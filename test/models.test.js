// No model OpenAI has switched off, or is about to, even if an old setting is
// still sitting in Render.
const test = require("node:test");
const assert = require("node:assert");
const Module = require("module");

function load(env, client) {
  for (const k of ["TRANSCRIBE_MODEL", "IMAGE_MODEL"]) delete process.env[k];
  Object.assign(process.env, { OPENAI_API_KEY: "test" }, env);
  const real = Module._load;
  Module._load = function (name, ...a) { return name === "openai" && client ? function OpenAI() { return client; } : real.call(this, name, ...a); };
  delete require.cache[require.resolve("../lib/aiClients")];
  try { return { m: require("../lib/aiClients"), undo: () => { Module._load = real; } }; } catch (e) { Module._load = real; throw e; }
}

test("retired models are never used, even from an old setting", () => {
  for (const env of [{}, { TRANSCRIBE_MODEL: "gpt-4o-transcribe", IMAGE_MODEL: "gpt-image-1" }, { TRANSCRIBE_MODEL: "whisper-1", IMAGE_MODEL: "gpt-image-1-mini" }]) {
    const { m, undo } = load(env); undo();
    assert.strictEqual(m.TRANSCRIBE_MODEL, "gpt-transcribe");
    assert.strictEqual(m.IMAGE_MODEL, "gpt-image-2.6-flare");
  }
  const { m, undo } = load({ TRANSCRIBE_MODEL: "gpt-live-transcribe", IMAGE_MODEL: "gpt-image-2.6-sunburst" }); undo();
  assert.strictEqual(m.TRANSCRIBE_MODEL, "gpt-live-transcribe");
  assert.strictEqual(m.IMAGE_MODEL, "gpt-image-2.6-sunburst");
});

test("the cover picture comes back as a picture, and a failure never breaks the report", async () => {
  let sent, fail = false;
  const { m, undo } = load({}, { images: { generate: async (p) => { sent = p; if (fail) throw new Error("no"); return { data: [{ b64_json: Buffer.from("png").toString("base64") }] }; } } });
  assert.strictEqual(String(await m.generateCoverImage("a poster")), "png");
  assert.strictEqual(sent.output_format, "png");
  fail = true;
  assert.strictEqual(await m.generateCoverImage("a poster"), null);
  undo();
});
