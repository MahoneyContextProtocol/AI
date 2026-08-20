import { describe, expect, it } from "vitest";

import { generateRobotsTxt, sitemapUrl, type RobotsConfig } from "../src/generators/robots-txt.js";

const baseConfig: RobotsConfig = {
  site: { hostname: "https://example.com", sitemap_path: "/sitemap.xml" },
  ai_policy: {
    default_allow: true,
    ai_bots: { GPTBot: "allow", CCBot: "disallow" },
    content_signals: { search: "yes", ai_train: "yes", ai_input: "no" },
  },
};

describe("generateRobotsTxt", () => {
  it("emits a wildcard User-agent block", () => {
    expect(generateRobotsTxt(baseConfig)).toContain("User-agent: *");
  });

  it("honors default_allow for the wildcard block", () => {
    expect(generateRobotsTxt(baseConfig)).toMatch(/User-agent: \*[\s\S]*Allow: \//);
    const closed = generateRobotsTxt({
      ...baseConfig,
      ai_policy: { ...baseConfig.ai_policy, default_allow: false },
    });
    expect(closed).toMatch(/User-agent: \*[\s\S]*Disallow: \//);
  });

  it("emits at least one AI bot User-agent line with the right policy", () => {
    const out = generateRobotsTxt(baseConfig);
    expect(out).toContain("User-agent: GPTBot");
    expect(out).toMatch(/User-agent: GPTBot\nAllow: \//);
    expect(out).toMatch(/User-agent: CCBot\nDisallow: \//);
  });

  it("emits a Content-Signal directive", () => {
    expect(generateRobotsTxt(baseConfig)).toContain(
      "Content-Signal: search=yes, ai-train=yes, ai-input=no",
    );
  });

  it("emits an absolute Sitemap URL", () => {
    expect(generateRobotsTxt(baseConfig)).toContain("Sitemap: https://example.com/sitemap.xml");
  });

  it("omits the Content-Signal line when no signals are configured", () => {
    const out = generateRobotsTxt({
      site: { hostname: "https://example.com" },
      ai_policy: { default_allow: true },
    });
    expect(out).not.toContain("Content-Signal:");
    // Defaults the sitemap path.
    expect(out).toContain("Sitemap: https://example.com/sitemap.xml");
  });
});

describe("sitemapUrl", () => {
  it("strips a trailing slash from hostname", () => {
    expect(sitemapUrl({ hostname: "https://example.com/", sitemap_path: "/sitemap.xml" })).toBe(
      "https://example.com/sitemap.xml",
    );
  });
});
