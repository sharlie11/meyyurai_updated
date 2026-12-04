/**
 * One-shot Security Assessment Runner
 * Runs backend discovery, SAST, dependency audit, non-destructive DAST,
 * and generates Markdown + Excel deliverables in Vulnerability Test Results/.
 *
 * Usage:
 *   node security-scripts/run-security-audit.js [--fail-on-critical]
 */

const { main: runScan } = require("./discover-and-scan");
const { main: generateReports } = require("./generate-reports");

async function run() {
  await runScan();
  generateReports();
}

run().catch((err) => {
  console.error("Security audit failed:", err);
  process.exit(1);
});
