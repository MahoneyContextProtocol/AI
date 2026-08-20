import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { load } from "js-yaml";
import { describe, expect, it } from "vitest";

import { ConfigValidationError, validateConfig } from "../src/index.js";

function loadYaml(relPath: string): unknown {
  const path = fileURLToPath(new URL(relPath, import.meta.url));
  return load(readFileSync(path, "utf8"));
}

describe("config validation", () => {
  it("accepts the annotated example config", () => {
    const example = loadYaml("../config.example.yml");
    expect(() => validateConfig(example)).not.toThrow();
  });

  it("accepts a minimal valid config", () => {
    expect(() => validateConfig(loadYaml("./fixtures/valid.yml"))).not.toThrow();
  });

  it("rejects a config with an unknown top-level field", () => {
    expect(() => validateConfig(loadYaml("./fixtures/invalid.yml"))).toThrow(ConfigValidationError);
  });

  it("rejects a non-https hostname", () => {
    expect(() =>
      validateConfig({ site: { hostname: "http://example.com" }, ai_policy: { default_allow: true } }),
    ).toThrow(ConfigValidationError);
  });

  it("requires the ai_policy block", () => {
    expect(() => validateConfig({ site: { hostname: "https://example.com" } })).toThrow(
      ConfigValidationError,
    );
  });
});
