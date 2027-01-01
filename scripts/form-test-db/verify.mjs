import { readFileSync } from "node:fs";
import { relative } from "node:path";

export function verify(report) {
  const required = new Map([
    ["booking-balance.pg.test.ts", 21],
    ["form-test-route.pg.test.ts", 6],
    ["info-request.integration.test.ts", 17],
  ]);
  const allowed = new Set(
    JSON.parse(readFileSync(new URL("./http-exceptions.json", import.meta.url), "utf8")),
  );
  if (!report.success || report.numPassedTests < 1490)
    throw new Error("Onvolledige websitecontrole");
  for (const suite of report.testResults) {
    const name = relative("src/lib", suite.name);
    let passed = 0;
    for (const test of suite.assertionResults) {
      if (test.status === "passed") passed++;
      else if (
        name !== "info-request.integration.test.ts" ||
        test.status !== "skipped" ||
        !allowed.delete(test.fullName)
      )
        throw new Error("Onverwachte uitzondering in " + name + ": " + test.fullName);
    }
    if (passed >= required.get(name)) required.delete(name);
  }
  if (required.size || allowed.size)
    throw new Error("Ontbrekende databaseproef of gewijzigde HTTP-uitzondering");
  console.log(
    "Websitecontrole geslaagd met " +
      report.numPassedTests +
      " tests en 5 bekende HTTP-uitzonderingen.",
  );
}
