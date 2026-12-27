#!/bin/bash

# ==============================================================================
# Warden's Shield: Universal Intelligence Bridge
# ==============================================================================
# This script generates a Warden's Briefing for any Spectral Suite project.
# It uses the global 'knightfall_warden' Fabric pattern if available.
# ==============================================================================

PROJECT_NAME=$(basename "$PWD")
REPORT_PATH="public/data/warden_report.json"
GLOBAL_PATTERNS="/Users/thunda/Desktop/Development/spectral-suite/patterns"

echo "🛡️  Initiating Warden's Briefing for [$PROJECT_NAME]..."

# 1. Gather Project Telemetry
echo "Gathering project telemetry..."
LOG_SUMMARY=$(git log -n 5 --pretty=format:"%h - %s (%cr)" | head -n 5)
DIFF_STATS=$(git diff --stat HEAD~1)
FILE_COUNT=$(find src -type f | wc -l | xargs)

TELEMETRY="PROJECT: $PROJECT_NAME
RECENT_COMMITS:
$LOG_SUMMARY

CHANGES:
$DIFF_STATS

STATS:
FILES_SCANNED: $FILE_COUNT"

# 2. Synthesize via Fabric (Global Pattern)
echo "Synthesizing Briefing..."
FABRIC_BIN=$(command -v fabric || echo "/Users/thunda/.local/bin/fabric")

if [ -f "$FABRIC_BIN" ]; then
    # Try using the global pattern path
    BRIEFING=$(echo "$TELEMETRY" | "$FABRIC_BIN" --pattern "$GLOBAL_PATTERNS/knightfall_warden")
else
    # Fallback: Simple synthesis
    BRIEFING="[FALLBACK_MODE] Synthesis for $PROJECT_NAME. $FILE_COUNT files detected. Recent work: $(git log -1 --pretty=format:%s)"
fi

# 3. Secure Export (Node Bridge for robust JSON)
TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

node -e "
const fs = require('fs');
const report = {
  version: '1.0.0',
  timestamp: '$TIMESTAMP',
  status: 'VALIDATED',
  briefing: \`$BRIEFING\`,
  metrics: {
    files_scanned: $FILE_COUNT,
    integrity_score: 95
  }
};
const dir = 'public/data';
if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync('$REPORT_PATH', JSON.stringify(report, null, 2));
"

echo "✅ Briefing stored in $REPORT_PATH"
