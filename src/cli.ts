/**
 * CLI: read a YAML config, validate it, generate protocol files, write them out.
 *
 *   npm run generate -- config.yml
 *   npm run generate -- config.yml --output ./public
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { ConfigValidationError, generateRobotsTxt, loadConfig } from "./index.js";

interface CliArgs {
  configPath: string;
  outputDir: string;
}

function parseArgs(argv: string[]): CliArgs {
  let configPath: string | undefined;
  let outputDir = "./output";

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--output" || arg === "-o") {
      const value = argv[i + 1];
      if (!value) {
        throw new Error("--output requires a directory argument");
      }
      outputDir = value;
      i++;
    } else if (arg && !arg.startsWith("-")) {
      configPath ??= arg;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (!configPath) {
    throw new Error("Usage: generate <config.yml> [--output <dir>]");
  }
  return { configPath, outputDir };
}

function main(): void {
  const { configPath, outputDir } = parseArgs(process.argv.slice(2));

  const config = loadConfig(configPath);
  const robotsTxt = generateRobotsTxt(config);

  mkdirSync(outputDir, { recursive: true });
  const robotsPath = join(outputDir, "robots.txt");
  writeFileSync(robotsPath, robotsTxt, "utf8");

  console.log(`Generated ${robotsPath} from ${configPath}`);
}

try {
  main();
} catch (err) {
  if (err instanceof ConfigValidationError) {
    console.error(err.message);
  } else {
    console.error(err instanceof Error ? err.message : String(err));
  }
  process.exit(1);
}
