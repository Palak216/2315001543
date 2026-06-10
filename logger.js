const axios = require("axios");

const LOG_API_URL = "http://4.224.186.213/evaluation-service/logs";

const VALID_STACKS   = ["backend", "frontend"];
const VALID_LEVELS   = ["debug", "info", "warn", "error", "fatal"];
const VALID_PACKAGES = [
  "cache", "controller", "cron_job", "db", "domain",
  "handler", "repository", "route", "service",
  "auth", "config", "middleware", "utils",
];

/**
 * Log(stack, level, package, message)
 * Sends a log entry to the Affordmed test server.
 *
 * @param {string} stack   - "backend" | "frontend"
 * @param {string} level   - "debug" | "info" | "warn" | "error" | "fatal"
 * @param {string} pkg     - e.g. "controller", "db", "service", etc.
 * @param {string} message - descriptive log message
 */
async function Log(stack, level, pkg, message) {
  
  if (!VALID_STACKS.includes(stack)) {
    console.error(`[Logger] Invalid stack: "${stack}"`);
    return;
  }
  if (!VALID_LEVELS.includes(level)) {
    console.error(`[Logger] Invalid level: "${level}"`);
    return;
  }
  if (!VALID_PACKAGES.includes(pkg)) {
    console.error(`[Logger] Invalid package: "${pkg}"`);
    return;
  }

  const token = process.env.AUTH_TOKEN;
  if (!token) {
    console.error("[Logger] AUTH_TOKEN is not set in environment variables.");
    return;
  }

  try {
    const response = await axios.post(
      LOG_API_URL,
      { stack, level, package: pkg, message },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );
    const { logID } = response.data;
    console.log(`[Logger] ${level.toUpperCase()} | ${pkg} | ${message} | logID: ${logID}`);
  } catch (err) {
    // Never crash the app due to a logging failure
    console.error(`[Logger] Failed to send log: ${err.message}`);
  }
}
const logger = {
  debug: (pkg, message) => Log("backend", "debug", pkg, message),
  info:  (pkg, message) => Log("backend", "info",  pkg, message),
  warn:  (pkg, message) => Log("backend", "warn",  pkg, message),
  error: (pkg, message) => Log("backend", "error", pkg, message),
  fatal: (pkg, message) => Log("backend", "fatal", pkg, message),
};

module.exports = { Log, logger };
