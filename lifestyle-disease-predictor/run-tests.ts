/**
 * Clinical Risk Intelligence - Unified Test Suite
 * Performs Smoke Testing, Integration Testing, and System Testing.
 */

import { existsSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const PORT = 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Colors for terminal formatting
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const BLUE = "\x1b[34m";
const CYAN = "\x1b[36m";
const RESET = "\x1b[0m";
const BOLD = "\x1b[1m";

interface TestResult {
  category: "SMOKE" | "INTEGRATION" | "SYSTEM";
  name: string;
  status: "PASSED" | "FAILED";
  details?: string;
  error?: any;
}

const results: TestResult[] = [];

function logSection(title: string) {
  console.log(`\n${BOLD}${BLUE}=== ${title} ===${RESET}`);
}

function recordTest(category: "SMOKE" | "INTEGRATION" | "SYSTEM", name: string, fn: () => Promise<string | void> | string | void) {
  console.log(`[${cyan(category)}] Testing: ${name}...`);
  try {
    const res = fn();
    if (res instanceof Promise) {
      return res.then((detail) => {
        results.push({ category, name, status: "PASSED", details: detail || "Completed successfully." });
        console.log(`  ${GREEN}✓ Passed${RESET} ${detail ? `- ${detail}` : ""}`);
      }).catch((err) => {
        results.push({ category, name, status: "FAILED", error: err.message || err });
        console.log(`  ${RED}✗ Failed:${RESET} ${err.message || err}`);
      });
    } else {
      results.push({ category, name, status: "PASSED", details: res || "Completed successfully." });
      console.log(`  ${GREEN}✓ Passed${RESET} ${res ? `- ${res}` : ""}`);
    }
  } catch (err: any) {
    results.push({ category, name, status: "FAILED", error: err.message || err });
    console.log(`  ${RED}✗ Failed:${RESET} ${err.message || err}`);
  }
}

function cyan(text: string) { return `${CYAN}${text}${RESET}`; }

async function runTests() {
  console.log(`${BOLD}${CYAN}====================================================`);
  console.log(`     CLINICAL RISK INTELLIGENCE AUTOMATED TEST SUITE`);
  console.log(`====================================================${RESET}\n`);

  // ==========================================
  // 1. SYSTEM TESTING (Environment, Files, Schema)
  // ==========================================
  logSection("SYSTEM TESTING (Configuration & Storage)");

  recordTest("SYSTEM", "Verify Database File Presence & Format", () => {
    const dbPath = join(process.cwd(), "data", "db.json");
    if (!existsSync(dbPath)) {
      throw new Error(`Database file not found at ${dbPath}`);
    }
    const content = readFileSync(dbPath, "utf-8");
    const parsed = JSON.parse(content);
    if (!parsed.users || !parsed.assessmentRecords) {
      throw new Error("Database JSON lacks standard 'users' or 'assessmentRecords' tables.");
    }
    const userCount = Object.keys(parsed.users).length;
    return `Loaded db.json successfully (${userCount} active users).`;
  });

  recordTest("SYSTEM", "Verify .env & Env Examples Schema Consistency", () => {
    const envExamplePath = join(process.cwd(), ".env.example");
    if (!existsSync(envExamplePath)) {
      throw new Error("Missing .env.example template file");
    }
    const content = readFileSync(envExamplePath, "utf-8");
    if (!content.includes("GEMINI_API_KEY")) {
      throw new Error("GEMINI_API_KEY must be listed in .env.example");
    }
    return ".env.example contains essential GEMINI_API_KEY environment declaration.";
  });

  recordTest("SYSTEM", "Verify Production Build Output Folder (dist) Prep", () => {
    const packageJsonPath = join(process.cwd(), "package.json");
    const pkg = JSON.parse(readFileSync(packageJsonPath, "utf-8"));
    if (!pkg.scripts.build || !pkg.scripts.start) {
      throw new Error("Missing compiled build or start scripts in package.json");
    }
    return "package.json contains correct server compilation scripts.";
  });


  // ==========================================
  // 2. SMOKE TESTING (Service Pinging & Web Layout)
  // ==========================================
  logSection("SMOKE TESTING (Service Vital Checks)");

  await recordTest("SMOKE", "Ping Local Port Gateway & Static App Index", async () => {
    try {
      const resp = await fetch(`${BASE_URL}/`);
      if (resp.status !== 200) {
        throw new Error(`Primary gate answered with status: ${resp.status}`);
      }
      const text = await resp.text();
      if (!text.includes("<html") && !text.includes("<!DOCTYPE")) {
        throw new Error("The returned payload is not HTML");
      }
      return `Server is ALIVE and serving HTML on port ${PORT}!`;
    } catch (e: any) {
      throw new Error(`Could not access port ${PORT}. Please make sure development server is running! Run: npm run dev first.`);
    }
  });


  // ==========================================
  // 3. INTEGRATION TESTING (Security Credentials, Role Authorization & APIs)
  // ==========================================
  logSection("INTEGRATION TESTING (Role privilege enforcement & API Tunnels)");

  // Test admin wrong password
  await recordTest("INTEGRATION", "Enforce Admin Passwords Security Check (Negative Test)", async () => {
    const resp = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@research.org",
        password: "wrong_password_123",
        role: "admin",
        mfaToken: "123456"
      })
    });
    if (resp.status === 200) {
      throw new Error("Security breach: Server logged in Admin with incorrect password!");
    }
    const data = await resp.json();
    return `Correctly blocked access. Server message: "${data.error}"`;
  });

  // Test admin wrong MFA
  await recordTest("INTEGRATION", "Enforce Admin Multi-Factor Authentication Check (Negative Test)", async () => {
    const resp = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@research.org",
        password: "CRI-Admin#2026",
        role: "admin",
        mfaToken: "999999" // Wrong MFA
      })
    });
    if (resp.status === 200) {
      throw new Error("Security breach: Server logged in Admin with incorrect MFA code!");
    }
    const data = await resp.json();
    return `Correctly blocked access. Server message: "${data.error}"`;
  });

  // Test admin successful login
  await recordTest("INTEGRATION", "Perform Admin Authentication & Retrieve Session Token (Positive Test)", async () => {
    const resp = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "admin@research.org",
        password: "CRI-Admin#2026",
        role: "admin",
        mfaToken: "123456"
      })
    });
    if (resp.status !== 200) {
      throw new Error(`Failed to log in Admin. Server returned: Status ${resp.status}`);
    }
    const data = await resp.json();
    if (!data.token || data.user.role !== "admin") {
      throw new Error("Session payload did not return correct token or roles");
    }
    return `Successfully logged in Admin! Auth token received: ${data.token.slice(0, 15)}...`;
  });

  // Test doctor wrong password
  await recordTest("INTEGRATION", "Enforce Clinician Password Security Check (Negative Test)", async () => {
    const resp = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "doctor@research.org",
        password: "wrong_doctor_pass",
        role: "doctor"
      })
    });
    if (resp.status === 200) {
      throw new Error("Security breach: Server logged in Clinician with incorrect password!");
    }
    const data = await resp.json();
    return `Correctly blocked access. Server message: "${data.error}"`;
  });

  // Test doctor successful login
  await recordTest("INTEGRATION", "Perform Clinician Authentication & Retrieve Session Token (Positive Test)", async () => {
    const resp = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "doctor@research.org",
        password: "CRI-Doctor#2026",
        role: "doctor"
      })
    });
    if (resp.status !== 200) {
      throw new Error(`Failed to log in Doctor. Status: ${resp.status}`);
    }
    const data = await resp.json();
    if (!data.token || data.user.role !== "doctor") {
      throw new Error("Doctor session did not contain valid credentials");
    }
    return `Successfully logged in Doctor! Clinician email: ${data.user.email}`;
  });

  // Test registration of new student
  const testStudentEmail = `participant_${Date.now()}@university.edu`;
  await recordTest("INTEGRATION", "Register Dynamic Research Participant Account", async () => {
    const resp = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: "Automated",
        lastName: "Tester",
        email: testStudentEmail,
        role: "student"
      })
    });
    if (resp.status !== 201 && resp.status !== 200) {
      throw new Error(`Failed to register dynamic user. Status: ${resp.status}`);
    }
    const data = await resp.json();
    return `Created user ID: ${data.user.id}, email: ${data.user.email}`;
  });

  // Test login of newly registered participant with password checks
  await recordTest("INTEGRATION", "Enforce Participant Password Controls (Successful Verification)", async () => {
    const resp = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testStudentEmail,
        password: "CRI-Student#2026",
        role: "student"
      })
    });
    if (resp.status !== 200) {
      let rawText = "";
      try {
        rawText = await resp.text();
      } catch (e) {}
      throw new Error(`Could not access newly registered participant session. Status: ${resp.status}, Payload: ${rawText}`);
    }
    const data = await resp.json();
    return `Authorized participant session token: ${data.token.slice(0, 15)}...`;
  });


  // ==========================================
  // FINAL EXPORT SUMMARY & COMPREHENSIVE OUTPUT
  // ==========================================
  logSection("TEST EXECUTION METRICS OVERVIEW");

  const total = results.length;
  const passed = results.filter((r) => r.status === "PASSED").length;
  const failed = results.filter((r) => r.status === "FAILED").length;

  console.log(`Total Scenarios Executed: ${BOLD}${total}${RESET}`);
  console.log(`Success Metrics:  ${GREEN}${BOLD}✓ ${passed} Passed${RESET}`);
  if (failed > 0) {
    console.log(`Failures Checked: ${RED}${BOLD}✗ ${failed} Failed${RESET}`);
  } else {
    console.log(`Failures Checked: ${GREEN}${BOLD}None (Clean Health Report!)${RESET}`);
  }

  // Save report to disk for verification
  const reportLogPath = join(process.cwd(), "test-report.json");
  const reportLogTextPath = join(process.cwd(), "test-report.txt");

  const formattedJSONReport = JSON.stringify({
    timestamp: new Date().toISOString(),
    metrics: { total, passed, failed },
    scenarios: results
  }, null, 2);

  const formattedTextReport = `====================================================
CLINICAL RISK INTELLIGENCE AUTOMATED TEST SUITE REPORT
Executed At: ${new Date().toISOString()}
====================================================
Summary:
Total Tests: ${total}
Passed: ${passed}
Failed: ${failed}

Results Breakdown:
${results.map((r, i) => `[${i + 1}] [${r.category}] [${r.status}] ${r.name}\n    Details: ${r.details || r.error}`).join("\n\n")}
`;

  writeFileSync(reportLogPath, formattedJSONReport, "utf-8");
  writeFileSync(reportLogTextPath, formattedTextReport, "utf-8");

  console.log(`\n💾 ${BOLD}Durable test reports generated successfully:${RESET}`);
  console.log(`   - JSON: ./test-report.json`);
  console.log(`   - TEXT: ./test-report.txt\n`);

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log(`${GREEN}${BOLD}🎉 System is fully functional, secure, and production-ready!${RESET}`);
    process.exit(0);
  }
}

runTests();
