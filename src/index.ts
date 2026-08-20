/**
 * Library entry point for mcp-foundation.
 *
 * Exposes the generators plus config loading/validation helpers so the package
 * can be used programmatically as well as through the CLI.
 */

import { readFileSync } from "node:fs";

import { Ajv, type ValidateFunction } from "ajv";
import { load } from "js-yaml";

import configSchema from "./schemas/config.schema.json" with { type: "json" };
import { generateRobotsTxt, type RobotsConfig } from "./generators/robots-txt.js";

export {
  generateRobotsTxt,
  sitemapUrl,
  type RobotsConfig,
  type AiPolicy,
  type SiteConfig,
  type ContentSignals,
  type BotPolicy,
} from "./generators/robots-txt.js";

export { configSchema };

/** The parsed, validated foundation config. */
export type FoundationConfig = RobotsConfig & Record<string, unknown>;

const ajv = new Ajv({ allErrors: true, strict: false });
const validate: ValidateFunction = ajv.compile(configSchema);

export class ConfigValidationError extends Error {
  constructor(public readonly errors: string[]) {
    super(`Invalid config:\n  - ${errors.join("\n  - ")}`);
    this.name = "ConfigValidationError";
  }
}

/** Validate an already-parsed object against the strict config schema. */
export function validateConfig(data: unknown): FoundationConfig {
  if (!validate(data)) {
    const errors = (validate.errors ?? []).map(
      (e) => `${e.instancePath || "(root)"} ${e.message ?? "is invalid"}`,
    );
    throw new ConfigValidationError(errors);
  }
  return data as FoundationConfig;
}

/** Read a YAML config file from disk, parse it, and validate it. */
export function loadConfig(path: string): FoundationConfig {
  const raw = readFileSync(path, "utf8");
  const parsed = load(raw);
  return validateConfig(parsed);
}

/** Convenience: load a config file and render its robots.txt. */
export function renderRobotsTxt(path: string): string {
  return generateRobotsTxt(loadConfig(path));
}
