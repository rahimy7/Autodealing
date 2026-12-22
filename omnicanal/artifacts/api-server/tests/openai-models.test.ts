import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { DEFAULT_MODEL, resolveModel } from "../src/lib/openai-models";

describe("modelo de OpenAI", () => {
  it("cambia los modelos apagados, aunque sigan guardados en el agente", () => {
    for (const model of ["gpt-5-mini", "gpt-5-nano", "gpt-5", "gpt-5-mini-2025-08-07", null, undefined, " "]) {
      assert.equal(resolveModel(model), DEFAULT_MODEL);
    }
  });

  it("respeta un modelo vigente", () => {
    assert.equal(resolveModel("gpt-5.4"), "gpt-5.4");
    assert.equal(resolveModel("gpt-6-luna"), "gpt-6-luna");
  });

  it("ninguna llamada lleva el modelo escrito a mano", () => {
    for (const dir of ["lib", "routes"]) {
      const base = new URL(`../src/${dir}/`, import.meta.url);
      for (const file of readdirSync(base).filter((name) => name.endsWith(".ts"))) {
        assert.doesNotMatch(readFileSync(new URL(file, base), "utf8"), /model: "gpt-|"gpt-5-mini"/, file);
      }
    }
  });
});
