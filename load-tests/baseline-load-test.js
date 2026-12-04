/**
 * Meyyurai Platform - Baseline / Load Testing Suite
 * --------------------------------------------------
 * Simulates normal expected concurrency (default: 100 virtual users running
 * continuously for 60 seconds) against the running Meyyurai application and
 * prints real-time & final throughput (RPS) and latency (Min, Avg, Max, P50/P90/P95/P99).
 * Also generates an Excel report (.xlsx) and JSON snapshot inside load-tests/reports/.
 *
 * Usage:
 *   node load-tests/baseline-load-test.js
 *
 * Environment Variables (optional):
 *   LOAD_BASE_URL       Primary target URL (default: http://localhost:8080)
 *   LOAD_BACKEND_URL    Optional Flask backend URL (default: http://localhost:5000)
 *   LOAD_VUS            Number of concurrent virtual users (default: 100)
 *   LOAD_DURATION_SEC   Continuous test duration in seconds (default: 60)
 *   LOAD_THINK_MS       Pause per VU iteration in ms (default: 50)
 */

const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const path = require("node:path");

function resolveXlsx() {
  const searchPaths = [
    __dirname,
    path.resolve(__dirname, "../frontend"),
    path.resolve(__dirname, "../frontend/node_modules"),
  ];
  const resolved = require.resolve("xlsx", { paths: searchPaths });
  return require(resolved);
}

const XLSX = resolveXlsx();

const BASE_URL = (process.env.LOAD_BASE_URL || "http://localhost:8080").replace(/\/+$/, "");
const BACKEND_URL = (process.env.LOAD_BACKEND_URL || "http://localhost:5000").replace(/\/+$/, "");
const VIRTUAL_USERS = Math.max(1, Number(process.env.LOAD_VUS || 100));
const DURATION_SEC = Math.max(1, Number(process.env.LOAD_DURATION_SEC || 60));
const THINK_MS = Math.max(0, Number(process.env.LOAD_THINK_MS || 50));

const REPORT_DIR = path.resolve(__dirname, "reports");
const EXCEL_PATH = path.join(REPORT_DIR, "Meyyurai_Baseline_Load_Test_Report.xlsx");
const JSON_PATH = path.join(REPORT_DIR, "Meyyurai_Baseline_Load_Test_Results.json");

const httpAgent = new http.Agent({ keepAlive: true, maxSockets: VIRTUAL_USERS + 50 });
const httpsAgent = new https.Agent({ keepAlive: true, maxSockets: VIRTUAL_USERS + 50 });

function buildRequest(fullUrl, method = "GET") {
  return new Promise((resolve) => {
    const u = new URL(fullUrl);
    const client = u.protocol === "https:" ? https : http;
    const agent = u.protocol === "https:" ? httpsAgent : httpAgent;
    const t0 = process.hrtime.bigint();

    const req = client.request(
      {
        hostname: u.hostname,
        port: u.port || (u.protocol === "https:" ? 443 : 80),
        path: u.pathname + u.search,
        method,
        agent,
        timeout: 10000,
      },
      (res) => {
        let bytes = 0;
        res.on("data", (chunk) => {
          bytes += chunk.length;
        });
        res.on("end", () => {
          const latencyMs = Number(process.hrtime.bigint() - t0) / 1e6;
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 400,
            statusCode: res.statusCode,
            latencyMs,
            bytes,
            error: null,
          });
        });
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error("Request timeout (10s)"));
    });

    req.on("error", (err) => {
      const latencyMs = Number(process.hrtime.bigint() - t0) / 1e6;
      resolve({
        ok: false,
        statusCode: 0,
        latencyMs,
        bytes: 0,
        error: err.code || err.message,
      });
    });

    req.end();
  });
}

function percentile(sortedArr, p) {
  if (sortedArr.length === 0) return 0;
  const idx = Math.min(sortedArr.length - 1, Math.max(0, Math.ceil((p / 100) * sortedArr.length) - 1));
  return sortedArr[idx];
}

function summarizeLatencies(latencies) {
  if (latencies.length === 0) {
    return { count: 0, min: 0, avg: 0, max: 0, p50: 0, p90: 0, p95: 0, p99: 0 };
  }
  const sorted = [...latencies].sort((a, b) => a - b);
  let sum = 0;
  for (const v of sorted) sum += v;
  return {
    count: sorted.length,
    min: Number(sorted[0].toFixed(2)),
    avg: Number((sum / sorted.length).toFixed(2)),
    max: Number(sorted[sorted.length - 1].toFixed(2)),
    p50: Number(percentile(sorted, 50).toFixed(2)),
    p90: Number(percentile(sorted, 90).toFixed(2)),
    p95: Number(percentile(sorted, 95).toFixed(2)),
    p99: Number(percentile(sorted, 99).toFixed(2)),
  };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function discoverEndpoints() {
  const frontendProbe = await buildRequest(`${BASE_URL}/login`);
  if (frontendProbe.statusCode === 0) {
    throw new Error(`Primary target ${BASE_URL} is not reachable (${frontendProbe.error}). Start the server first.`);
  }

  const targets = [
    { name: "Web /login (SSR)", url: `${BASE_URL}/login` },
    { name: "Web /register (SSR)", url: `${BASE_URL}/register` },
    { name: "Web /forgot-password (SSR)", url: `${BASE_URL}/forgot-password` },
    { name: "Web /auth (SSR)", url: `${BASE_URL}/auth` },
    { name: "Nitro API /api/search?q=wages", url: `${BASE_URL}/api/search?q=wages` },
    { name: "Nitro API /api/laws/category/women/sections", url: `${BASE_URL}/api/laws/category/women/sections` },
    { name: "Nitro API /api/emergency/geocode?q=Chennai", url: `${BASE_URL}/api/emergency/geocode?q=Chennai` },
    { name: "Nitro API /api/ai/quota", url: `${BASE_URL}/api/ai/quota` },
  ];

  // Also include Flask backend endpoints if running on BACKEND_URL
  const backendProbe = await buildRequest(`${BACKEND_URL}/api/rights`);
  if (backendProbe.statusCode > 0 && backendProbe.statusCode < 500) {
    targets.push(
      { name: "Flask API /api/rights", url: `${BACKEND_URL}/api/rights` },
      { name: "Flask API /api/laws/categories", url: `${BACKEND_URL}/api/laws/categories` },
      { name: "Flask API /api/laws/category/women/sections", url: `${BACKEND_URL}/api/laws/category/women/sections` },
      { name: "Flask API /api/constitution/articles", url: `${BACKEND_URL}/api/constitution/articles` }
    );
  }

  // Warm-up 1 pass sequentially so cold JIT/bundler compilation isn't counted
  for (const t of targets) {
    await buildRequest(t.url);
  }

  return targets;
}

function writeReports(report) {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ["MEYYURAI BASELINE / LOAD TEST REPORT", "", "", ""],
    ["Primary Target URL", report.baseUrl, "Virtual Users (VUs)", report.virtualUsers],
    ["Duration Configured", `${report.durationSec}s`, "Actual Elapsed", `${report.elapsedSec}s`],
    ["Started At (ISO)", report.startedAt, "Completed At (ISO)", report.completedAt],
    [],
    ["THROUGHPUT & RESPONSE TIME METRICS", "Value", "Meaning / Interpretation", ""],
    ["Total Requests Sent", report.totalRequests, "Total HTTP requests completed in test window", ""],
    ["Requests Per Second (RPS)", `${report.rps} req/sec`, `System handled ~${report.rps} requests every second`, ""],
    ["Average Response Time", `${report.overall.avg} ms`, "Mean response time across all requests", ""],
    ["Min Response Time", `${report.overall.min} ms`, "Fastest observed response time", ""],
    ["Max Response Time", `${report.overall.max} ms`, "Slowest observed response time", ""],
    ["Median (P50)", `${report.overall.p50} ms`, "50% of requests completed within this latency", ""],
    ["90th Percentile (P90)", `${report.overall.p90} ms`, "90% of requests completed within this latency", ""],
    ["95th Percentile (P95)", `${report.overall.p95} ms`, "95% of requests completed within this latency", ""],
    ["99th Percentile (P99)", `${report.overall.p99} ms`, "99% of requests completed within this latency", ""],
    ["Total Data Transferred", `${(report.totalBytes / (1024 * 1024)).toFixed(2)} MB`, "Total response payload bytes received", ""],
    ["HTTP 2xx/3xx Responses", report.successCount, "Successful HTTP responses", ""],
    ["HTTP 429 Rate Limited", report.rateLimitedCount, "Enforced IP rate limit responses from /api/* guard", ""],
    ["Other 4xx / 5xx / Network Errors", report.errorCount, "Unexpected HTTP errors or dropped connections", ""],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary["!cols"] = [{ wch: 32 }, { wch: 24 }, { wch: 46 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, "Load Summary");

  const endpointRows = [
    ["Endpoint", "Total Requests", "RPS", "2xx/3xx OK", "429 Rate Limit", "Errors", "Min (ms)", "Avg (ms)", "P95 (ms)", "Max (ms)"],
    ...report.endpoints.map((e) => [
      e.name,
      e.total,
      e.rps,
      e.okCount,
      e.rateLimitedCount,
      e.errorCount,
      e.latency.min,
      e.latency.avg,
      e.latency.p95,
      e.latency.max,
    ]),
  ];
  const wsEndpoints = XLSX.utils.aoa_to_sheet(endpointRows);
  wsEndpoints["!cols"] = [
    { wch: 42 },
    { wch: 16 },
    { wch: 12 },
    { wch: 12 },
    { wch: 16 },
    { wch: 10 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsEndpoints, "Endpoint Breakdown");

  const timelineRows = [
    ["Second #", "Requests in Second", "Cumulative Requests", "Avg Latency (ms)", "Max Latency (ms)", "2xx OK", "429 Limited", "Errors"],
    ...report.timeline.map((t) => [
      t.second,
      t.requests,
      t.cumulativeRequests,
      t.avgLatencyMs,
      t.maxLatencyMs,
      t.okCount,
      t.rateLimitedCount,
      t.errorCount,
    ]),
  ];
  const wsTimeline = XLSX.utils.aoa_to_sheet(timelineRows);
  wsTimeline["!cols"] = [
    { wch: 10 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 18 },
    { wch: 12 },
    { wch: 14 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTimeline, "Per-Second Timeline");

  XLSX.writeFile(wb, EXCEL_PATH);
  fs.writeFileSync(JSON_PATH, JSON.stringify(report, null, 2));
}

async function main() {
  console.log("==============================================================");
  console.log("  MEYYURAI BASELINE / LOAD TEST (100 VUs x 60 SECONDS)");
  console.log("==============================================================");
  console.log(`Primary URL     : ${BASE_URL}`);
  console.log(`Virtual Users   : ${VIRTUAL_USERS}`);
  console.log(`Duration        : ${DURATION_SEC}s`);
  console.log(`Think Time / VU : ${THINK_MS}ms\n`);

  const targets = await discoverEndpoints();
  console.log(`Discovered & warmed ${targets.length} endpoints:`);
  for (const t of targets) console.log(`  - ${t.name} -> ${t.url}`);
  console.log("\nRunning load test...\n");

  const startedAt = new Date();
  const startMs = Date.now();
  const endMs = startMs + DURATION_SEC * 1000;

  const allLatencies = [];
  const statusCounts = {};
  let totalBytes = 0;
  let successCount = 0;
  let rateLimitedCount = 0;
  let errorCount = 0;

  const endpointStats = targets.map((t) => ({
    name: t.name,
    url: t.url,
    latencies: [],
    okCount: 0,
    rateLimitedCount: 0,
    errorCount: 0,
  }));

  const perSecondBuckets = new Map();

  const vuWorker = async (vuIndex) => {
    let iter = vuIndex;
    while (Date.now() < endMs) {
      const targetIdx = iter % endpointStats.length;
      iter += 1;
      const stat = endpointStats[targetIdx];
      const res = await buildRequest(stat.url);

      const now = Date.now();
      const sec = Math.min(DURATION_SEC, Math.max(1, Math.ceil((now - startMs) / 1000)));
      if (!perSecondBuckets.has(sec)) {
        perSecondBuckets.set(sec, { sumMs: 0, maxMs: 0, count: 0, ok: 0, limited: 0, err: 0 });
      }
      const b = perSecondBuckets.get(sec);
      b.count += 1;
      b.sumMs += res.latencyMs;
      if (res.latencyMs > b.maxMs) b.maxMs = res.latencyMs;

      allLatencies.push(res.latencyMs);
      stat.latencies.push(res.latencyMs);
      totalBytes += res.bytes;

      const scKey = String(res.statusCode);
      statusCounts[scKey] = (statusCounts[scKey] || 0) + 1;

      if (res.ok) {
        successCount += 1;
        stat.okCount += 1;
        b.ok += 1;
      } else if (res.statusCode === 429) {
        rateLimitedCount += 1;
        stat.rateLimitedCount += 1;
        b.limited += 1;
      } else {
        errorCount += 1;
        stat.errorCount += 1;
        b.err += 1;
      }

      if (THINK_MS > 0 && Date.now() < endMs) {
        await sleep(THINK_MS);
      }
    }
  };

  // Progress logger every 10 seconds
  const progressInterval = setInterval(() => {
    const elapsedSec = Math.round((Date.now() - startMs) / 1000);
    const curRps = elapsedSec > 0 ? (allLatencies.length / elapsedSec).toFixed(1) : "0.0";
    console.log(
      `[t=${String(elapsedSec).padStart(2, "0")}s] Sent: ${allLatencies.length} | Live RPS: ${curRps} req/s | 2xx: ${successCount} | 429: ${rateLimitedCount} | Err: ${errorCount}`
    );
  }, 10000);

  await Promise.all(Array.from({ length: VIRTUAL_USERS }, (_, idx) => vuWorker(idx)));
  clearInterval(progressInterval);

  httpAgent.destroy();
  httpsAgent.destroy();

  const completedAt = new Date();
  const elapsedSec = Number(((Date.now() - startMs) / 1000).toFixed(2));
  const totalRequests = allLatencies.length;
  const rps = Number((totalRequests / elapsedSec).toFixed(2));
  const overall = summarizeLatencies(allLatencies);

  const timeline = [];
  let cumulative = 0;
  for (let s = 1; s <= DURATION_SEC; s += 1) {
    const b = perSecondBuckets.get(s) || { sumMs: 0, maxMs: 0, count: 0, ok: 0, limited: 0, err: 0 };
    cumulative += b.count;
    timeline.push({
      second: s,
      requests: b.count,
      cumulativeRequests: cumulative,
      avgLatencyMs: b.count > 0 ? Number((b.sumMs / b.count).toFixed(2)) : 0,
      maxLatencyMs: Number(b.maxMs.toFixed(2)),
      okCount: b.ok,
      rateLimitedCount: b.limited,
      errorCount: b.err,
    });
  }

  const endpoints = endpointStats.map((st) => ({
    name: st.name,
    url: st.url,
    total: st.latencies.length,
    rps: Number((st.latencies.length / elapsedSec).toFixed(2)),
    okCount: st.okCount,
    rateLimitedCount: st.rateLimitedCount,
    errorCount: st.errorCount,
    latency: summarizeLatencies(st.latencies),
  }));

  const report = {
    baseUrl: BASE_URL,
    virtualUsers: VIRTUAL_USERS,
    durationSec: DURATION_SEC,
    elapsedSec,
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    totalRequests,
    rps,
    totalBytes,
    successCount,
    rateLimitedCount,
    errorCount,
    statusCounts,
    overall,
    endpoints,
    timeline,
  };

  writeReports(report);

  console.log("\n==============================================================");
  console.log("  BASELINE / LOAD TEST RESULTS");
  console.log("==============================================================");
  console.log(`Virtual Users        : ${VIRTUAL_USERS}`);
  console.log(`Elapsed Duration     : ${elapsedSec}s`);
  console.log(`Total Requests       : ${totalRequests}`);
  console.log(`Requests / Second    : ${rps} req/sec`);
  console.log(`Average Response     : ${overall.avg} ms`);
  console.log(`Min Response         : ${overall.min} ms`);
  console.log(`Max Response         : ${overall.max} ms`);
  console.log(`P50 / P90 / P95 / P99: ${overall.p50}ms / ${overall.p90}ms / ${overall.p95}ms / ${overall.p99}ms`);
  console.log(`HTTP Status Counts   : ${JSON.stringify(statusCounts)}`);
  console.log(`Excel Report         : ${EXCEL_PATH}`);
  console.log(`JSON Report          : ${JSON_PATH}`);
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Load test failed:", err);
    process.exit(1);
  });
}
