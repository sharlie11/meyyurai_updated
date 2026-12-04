const { main } = require("./tests/app-tests");

main().catch((err) => {
  console.error("Fatal Appium test runner error:", err);
  process.exit(1);
});
