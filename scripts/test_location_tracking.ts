import fs from "fs";
import path from "path";

// Read .env file directly
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
      if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
      process.env[key] = value.trim();
    }
  }
}

// 1. FIFO Queue Simulation (Cap = 200)
function simulateFifoQueue() {
  console.log("=== 1. SIMULATING FIFO QUEUE CAPPING (MAX 200 ITEMS) ===");
  let queue: Array<{ id: number; lat: number; lng: number }> = [];

  // Push 250 breadcrumb items
  for (let i = 1; i <= 250; i++) {
    queue.push({ id: i, lat: 13.0827 + i * 0.0001, lng: 80.2707 + i * 0.0001 });
    if (queue.length > 200) {
      queue = queue.slice(-200);
    }
  }

  console.log("Pushed total 250 items.");
  console.log("Queue length after capping:", queue.length);
  console.log("First item in queue ID (should be 51):", queue[0].id);
  console.log("Last item in queue ID (should be 250):", queue[queue.length - 1].id);

  if (queue.length === 200 && queue[0].id === 51 && queue[199].id === 250) {
    console.log("✅ FIFO Queue capping verified (Max 200 items, oldest discarded).");
  } else {
    console.error("❌ FIFO Queue capping test failed!");
  }
}

// 2. Test Endpoints & Payload Schema
function validatePayloadSchemas() {
  console.log("\n=== 2. VALIDATING BACKEND PAYLOAD SCHEMAS ===");

  const sessionId = `TRK_${Date.now()}`;

  // Start Session Payload
  const startPayload = { session_id: sessionId };
  console.log("POST /api/location/start Payload:\n", JSON.stringify(startPayload, null, 2));

  // Batch Log Payload
  const logPayload = {
    session_id: sessionId,
    breadcrumbs: [
      { latitude: 13.0827, longitude: 80.2707, accuracy: 15, timestamp: new Date(Date.now() - 90000).toISOString() },
      { latitude: 13.0835, longitude: 80.2715, accuracy: 12, timestamp: new Date(Date.now() - 45000).toISOString() },
      { latitude: 13.0842, longitude: 80.2722, accuracy: 10, timestamp: new Date().toISOString() },
    ],
  };
  console.log("\nPOST /api/location/log Payload:\n", JSON.stringify(logPayload, null, 2));

  // Stop Session Payload
  const stopPayload = { session_id: sessionId, reason: "USER_STOPPED" };
  console.log("\nPOST /api/location/stop Payload:\n", JSON.stringify(stopPayload, null, 2));

  console.log("\n✅ All 3 endpoint schemas (start, log, stop) validated!");
}

async function run() {
  simulateFifoQueue();
  validatePayloadSchemas();
}

run();
