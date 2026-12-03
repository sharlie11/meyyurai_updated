// Root orchestrator to run both frontend and backend concurrently
const { spawn } = require("child_process");
const path = require("path");

console.log("\x1b[36m%s\x1b[0m", "==================================================");
console.log("\x1b[36m%s\x1b[0m", "   Starting Meyyurai (Frontend + Backend) Stack   ");
console.log("\x1b[36m%s\x1b[0m", "==================================================");

const isWindows = process.platform === "win32";
const npmCmd = isWindows ? "npm.cmd" : "npm";
const pythonCmd = isWindows ? "python" : "python3";

// Start Backend
const backendProcess = spawn(pythonCmd, ["app.py"], {
  cwd: path.join(__dirname, "backend"),
  stdio: "inherit",
  shell: true,
});

// Start Frontend
const frontendProcess = spawn(npmCmd, ["run", "dev"], {
  cwd: path.join(__dirname, "frontend"),
  stdio: "inherit",
  shell: true,
});

const cleanup = () => {
  console.log("\nShutting down Meyyurai services...");
  try {
    backendProcess.kill();
  } catch (e) {}
  try {
    frontendProcess.kill();
  } catch (e) {}
  process.exit(0);
};

process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);

