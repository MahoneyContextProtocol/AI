#!/usr/bin/env bash
# Live verification of the robots.txt portion of Cloudflare's Agent Readiness
# scanner. Fetches <url>/robots.txt and asserts the checks the scanner runs.
#
#   bash test/verify/robots-txt.sh https://your-site.example.com
set -euo pipefail

BASE_URL="${1:-}"
if [ -z "$BASE_URL" ]; then
  echo "Usage: $0 <https-origin>" >&2
  exit 2
fi

BASE_URL="${BASE_URL%/}"
ROBOTS_URL="$BASE_URL/robots.txt"

pass() { echo "  PASS: $1"; }
fail() { echo "  FAIL: $1" >&2; FAILED=1; }
warn() { echo "  WARN: $1"; }

FAILED=0
echo "Scanning $ROBOTS_URL"

headers="$(curl -sSIL "$ROBOTS_URL")"
body="$(curl -sSL "$ROBOTS_URL")"

# 1. 200 OK with text/plain content-type.
if printf '%s' "$headers" | grep -qiE '^HTTP/.*\s200'; then pass "200 OK"; else fail "not 200 OK"; fi
if printf '%s' "$headers" | grep -qiE '^content-type:\s*text/plain'; then
  pass "content-type text/plain"
else
  fail "content-type is not text/plain"
fi

# 2. User-agent: * block present.
if printf '%s' "$body" | grep -qiE '^User-agent:\s*\*'; then pass "User-agent: * present"; else fail "no User-agent: * block"; fi

# 3. At least one AI bot User-agent line (beyond the wildcard).
if printf '%s' "$body" | grep -iE '^User-agent:' | grep -qvE '^User-agent:\s*\*'; then
  pass "AI bot User-agent line present"
else
  fail "no AI bot User-agent line"
fi

# 4. Content-Signal directive present.
if printf '%s' "$body" | grep -qiE '^Content-Signal:'; then pass "Content-Signal present"; else fail "no Content-Signal directive"; fi

# 5. Absolute Sitemap URL.
sitemap="$(printf '%s' "$body" | grep -iE '^Sitemap:\s*https?://' | head -n1 | sed -E 's/^[Ss]itemap:\s*//')"
if [ -n "$sitemap" ]; then pass "absolute Sitemap URL: $sitemap"; else fail "no absolute Sitemap URL"; fi

# 6. Sitemap reachable (warn only; full validation is Feature 02).
if [ -n "$sitemap" ]; then
  if curl -sSfL -o /dev/null "$sitemap"; then pass "sitemap reachable"; else warn "sitemap not reachable (Feature 02 will validate)"; fi
fi

if [ "$FAILED" -ne 0 ]; then
  echo "robots.txt verification FAILED" >&2
  exit 1
fi
echo "robots.txt verification passed"
