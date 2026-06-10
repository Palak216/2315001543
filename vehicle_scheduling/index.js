const axios = require("axios");
const fs = require("fs");
const path = require("path");
const { logger } = require("../logger");

const BASE_URL = "http://4.224.186.213/evaluation-service";

const headers = {
  Authorization: `Bearer ${process.env.AUTH_TOKEN}`,
};
function knapsack(capacity, tasks) {
  const n = tasks.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(capacity + 1).fill(0));

  for (let i = 1; i <= n; i++) {
    const { Duration, Impact } = tasks[i - 1];
    for (let w = 0; w <= capacity; w++) {
      dp[i][w] = dp[i - 1][w];
      if (Duration <= w) {
        dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - Duration] + Impact);
      }
    }
  }

  const selectedTasks = [];
  let w = capacity;
  for (let i = n; i > 0; i--) {
    if (dp[i][w] !== dp[i - 1][w]) {
      selectedTasks.push(tasks[i - 1]);
      w -= tasks[i - 1].Duration;
    }
  }

  return {
    selectedTasks,
    totalImpact: dp[n][capacity],
    totalDuration: selectedTasks.reduce((sum, t) => sum + t.Duration, 0),
  };
}
async function main() {
  try {
    logger.info("service", "Starting vehicle maintenance scheduler");

    logger.info("service", "Fetching depots from API");
    const depotsRes = await axios.get(`${BASE_URL}/depots`, { headers });
    const depots = depotsRes.data.depots;
    logger.info("service", `Successfully fetched ${depots.length} depots`);

    logger.info("service", "Fetching vehicles from API");
    const vehiclesRes = await axios.get(`${BASE_URL}/vehicles`, { headers });
    const vehicles = vehiclesRes.data.vehicles;
    logger.info("service", `Successfully fetched ${vehicles.length} vehicles`);

    const results = [];

    for (const depot of depots) {
      logger.info("domain", `Running knapsack for Depot ${depot.ID} | Budget: ${depot.MechanicHours} hrs`);

      const { selectedTasks, totalImpact, totalDuration } = knapsack(depot.MechanicHours, vehicles);

      logger.info("domain", `Depot ${depot.ID}: ${selectedTasks.length} tasks | Impact: ${totalImpact} | Hours: ${totalDuration}/${depot.MechanicHours}`);

      results.push({
        depotID: depot.ID,
        mechanicHoursBudget: depot.MechanicHours,
        totalDurationScheduled: totalDuration,
        totalImpactScore: totalImpact,
        scheduledTasks: selectedTasks.map((t) => ({
          TaskID: t.TaskID,
          Duration: t.Duration,
          Impact: t.Impact,
        })),
      });
    }

    const outputPath = path.join(__dirname, "scheduling_results.json");
    fs.writeFileSync(outputPath, JSON.stringify({ results }, null, 2));
    logger.info("service", `Results saved to ${outputPath}`);

    console.log("\n=== VEHICLE SCHEDULING RESULTS ===");
    results.forEach((r) => {
      console.log(`\nDepot ${r.depotID}:`);
      console.log(`  Budget        : ${r.mechanicHoursBudget} hrs`);
      console.log(`  Hours Used    : ${r.totalDurationScheduled} hrs`);
      console.log(`  Impact Score  : ${r.totalImpactScore}`);
      console.log(`  Tasks Selected: ${r.scheduledTasks.length}`);
      r.scheduledTasks.forEach((t) =>
        console.log(`    - ${t.TaskID}  [Duration: ${t.Duration}h, Impact: ${t.Impact}]`)
      );
    });

    logger.info("service", "Vehicle maintenance scheduling completed successfully");
  } catch (err) {
    logger.error("service", `Vehicle scheduler failed: ${err.message}`);
    console.error(err);
    process.exit(1);
  }
}

main();