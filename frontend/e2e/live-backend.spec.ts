import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const LIVE_URL = process.env.E2E_BASE_URL || "";
const API_BASE = process.env.E2E_API_URL || "http://localhost:8080";

function readBackendEnv(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), "../backend/.env");
  const out: Record<string, string> = {};
  if (!fs.existsSync(envPath)) return out;
  for (const raw of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const idx = line.indexOf("=");
    const key = line.slice(0, idx).trim();
    const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    out[key] = val;
  }
  return out;
}

function queryMysqlSingleValue(sql: string): string {
  const env = readBackendEnv();
  const dbUser = env.DB_USERNAME || env.SPRING_DATASOURCE_USERNAME || "root";
  const dbPass = env.DB_PASSWORD || env.SPRING_DATASOURCE_PASSWORD || "";
  const mysqlBin = "/usr/local/mysql-9.3.0-macos15-arm64/bin/mysql";
  const childEnv = { ...process.env };
  if (dbPass) childEnv.MYSQL_PWD = dbPass;
  const out = execFileSync(
    mysqlBin,
    ["-u", dbUser, "-h", "127.0.0.1", "-P", "3306", "-N", "-s", "-D", "nutrisphere", "-e", sql],
    { env: childEnv, encoding: "utf8" }
  );
  return out.trim();
}

test.describe("NutriSphere Non-Mocked Live Stack E2E (React + Vite -> Spring Boot :8080 -> MySQL)", () => {
  test.skip(!LIVE_URL, "Set E2E_BASE_URL=http://localhost:5173 to run against the live stack");

  test("Live backend health & unauthenticated RBAC guards respond accurately", async ({ request }) => {
    const health = await request.get(`${API_BASE}/actuator/health`);
    expect(health.status()).toBe(200);
    const healthBody = await health.json();
    expect(healthBody.status).toBe("UP");

    const auditRes = await request.get(`${API_BASE}/api/admin/audit-logs`);
    expect(auditRes.status()).toBe(401);

    const pendingPlansRes = await request.get(`${API_BASE}/api/nutrition/diet-plans/pending`);
    expect(pendingPlansRes.status()).toBe(401);

    const exportRes = await request.get(`${API_BASE}/api/privacy/export`);
    expect(exportRes.status()).toBe(401);

    const meRes = await request.get(`${API_BASE}/api/auth/me`);
    expect(meRes.status()).toBe(401);
  });

  test("Full real patient flow: register -> email verify -> wrong & valid login -> nutrition targets & diet plan empty states -> water log persistence -> settings preferences -> DPDP export & erasure", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const suffix = Date.now();
    const testEmail = `e2e-live-${suffix}@nutrisphere.test`;
    const testPassword = `LivePass!${suffix % 10000}`;

    // 1. Real Patient Registration UI -> MySQL
    await page.goto("/register");
    await expect(page.getByRole("heading", { name: /Create Your Account/i })).toBeVisible();
    await page.getByPlaceholder("e.g. Marcus").fill("E2E");
    await page.getByPlaceholder("e.g. Sterling").fill("LivePatient");
    await page.getByPlaceholder("user@nutrisphere.com").fill(testEmail);
    const pwInputs = page.locator('input[type="password"]');
    await pwInputs.nth(0).fill(testPassword);
    await pwInputs.nth(1).fill(testPassword);

    const [regResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/auth/register") && r.request().method() === "POST"),
      page.getByRole("button", { name: "Create Patient Account" }).click(),
    ]);
    expect(regResponse.status()).toBe(201);
    await expect(page.getByText(/Check Your Email/i)).toBeVisible();

    // Fetch verification token ONLY for our synthetic e2e-live test user
    const escapedEmail = testEmail.replace(/'/g, "''");
    const verifyToken = queryMysqlSingleValue(
      `SELECT email_verify_token FROM users WHERE email = '${escapedEmail}' LIMIT 1;`
    );
    expect(verifyToken.length).toBeGreaterThan(10);

    // 2. Real Email Verification UI -> MySQL
    await page.goto(`/verify-email?token=${encodeURIComponent(verifyToken)}`);
    await expect(page.getByText(/Email Verified!/i)).toBeVisible();
    await page.getByRole("link", { name: /Continue to Sign In/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    // 3. Real Login UI: invalid password -> 401 error, then valid credentials -> dashboard
    await page.getByPlaceholder("doctor@nutrisphere.com").fill(testEmail);
    await page.locator('input[type="password"]').fill("WrongPassword!1");
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page.getByText(/Invalid email or password/i)).toBeVisible();

    await page.locator('input[type="password"]').fill(testPassword);
    const [loginResponse] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/auth/login") && r.request().method() === "POST"),
      page.getByRole("button", { name: /Sign In/i }).click(),
    ]);
    expect(loginResponse.status()).toBe(200);
    await expect(page).toHaveURL(/\/patient/);
    await expect(page.getByRole("heading", { name: /Your Clinical Nutrition Command Center/i })).toBeVisible();

    // 4. Nutrition Targets & Profile Completeness Gate -> Unified Health Analysis -> Real 30-Day Plan Persistence
    await page.goto("/patient/nutrition-targets");
    await expect(page.getByRole("heading", { name: /Nutrition Targets/i })).toBeVisible();

    await page.goto("/patient/profile");
    await expect(page.getByRole("heading", { name: /E2E LivePatient/i }).first()).toBeVisible();
    await expect(page.getByText(/Complete Critical Profile Fields Before AI Diet Plan Generation/i)).toBeVisible();
    await page.getByRole("button", { name: /Edit Profile/i }).first().click();
    await page.locator('input[name="dateOfBirth"]').fill("1993-05-12");
    await page.locator('select[name="gender"]').selectOption("FEMALE");
    await page.locator('input[name="heightCm"]').fill("164");
    await page.locator('input[name="weightKg"]').fill("62");
    await page.locator('select[name="activityLevel"]').selectOption("MODERATELY_ACTIVE");
    await page.locator('select[name="dietaryPreference"]').selectOption("VEGETARIAN");
    await page.locator('select[name="diabetesType"]').selectOption("TYPE_2");
    await page.locator('input[name="regionalFoodPreferences"]').fill("Maharashtrian");
    const [profileSaveRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/patients/profile") && r.request().method() === "PUT"),
      page.getByRole("button", { name: /Save Profile Changes/i }).click(),
    ]);
    expect(profileSaveRes.status()).toBe(200);
    await expect(page.getByText(/Complete Critical Profile Fields Before AI Diet Plan Generation/i)).toHaveCount(0);

    // Unified Health Analysis tab renders real calculated requirements & formula transparency
    await page.goto("/patient/health-records?tab=analysis");
    await expect(page.getByTestId("unified-health-assessment-panel")).toBeVisible();
    await expect(page.getByText(/Mifflin-St Jeor/i).first()).toBeVisible();

    // Diet Plan: Strict AI fails honestly (503) when OPENAI_API_KEY is unset; Explicit Rule-Based 30-day catalog persists across reload
    await page.goto("/patient/diet-plan");
    await expect(page.getByRole("heading", { name: /Nutrition Plan/i })).toBeVisible();
    await page.getByRole("button", { name: /Generate My 30-Day Diet Plan/i }).first().click();
    const [strictAiRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/nutrition/diet-plans/generate-ai") && r.request().method() === "POST"),
      page.getByRole("button", { name: /Generate 30-Day AI Plan/i }).click(),
    ]);
    expect(strictAiRes.status()).toBe(503);
    await expect(page.getByText(/Plan Generation Error:/i)).toBeVisible();

    await page.getByRole("button", { name: /Generate My 30-Day Diet Plan/i }).first().click();
    await page.locator("select").filter({ hasText: /Rule-Based ICMR-NIN/i }).first().selectOption("RULE_BASED");
    const [rbPlanRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/nutrition/diet-plans/generate-rule-based") && r.request().method() === "POST"),
      page.getByRole("button", { name: /Generate Rule-Based Plan/i }).click(),
    ]);
    expect(rbPlanRes.status()).toBe(200);
    await expect(page.getByTestId("pending-approval-preview-banner")).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("pending-approval-preview-banner")).toBeVisible();
    await expect(page.getByText(/kcal/i).first()).toBeVisible();

    // 5. Real Hydration Logging & Reload Persistence against MySQL
    await page.goto("/patient/water-logging");
    await expect(page.getByRole("heading", { name: /Hydration Tracker/i })).toBeVisible();
    const [waterLogRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/water-logs") && r.request().method() === "POST"),
      page.getByRole("button", { name: "Add one glass" }).first().click(),
    ]);
    expect(waterLogRes.status()).toBe(200);
    await expect(page.getByText(/1\s*\/\s*8\s*cups/i).first()).toBeVisible();

    await page.reload();
    await expect(page.getByText(/1\s*\/\s*8\s*cups/i).first()).toBeVisible();

    // 6. Real Progress page loads from MySQL without client crash
    await page.goto("/patient/progress");
    await expect(page.getByRole("heading", { name: /Progress/i }).first()).toBeVisible();

    // 7. Settings: Real preferences save, DPDP Export & DPDP Erasure -> Login blocked afterwards
    await page.goto("/patient/settings");
    await expect(page.getByRole("heading", { name: /Account & Clinical Settings/i })).toBeVisible();

    const [prefRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/users/preferences") && r.request().method() === "PUT"),
      page.getByText("Daily Meal Logging Reminders").click(),
    ]);
    expect(prefRes.status()).toBe(200);
    await expect(page.getByText(/Preferences saved!/i)).toBeVisible();

    const [exportRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/privacy/export") && r.request().method() === "GET"),
      page.getByRole("button", { name: /Download My Personal & Clinical Data/i }).click(),
    ]);
    expect(exportRes.status()).toBe(200);

    await page.getByPlaceholder("Type DELETE").fill("DELETE");
    const [deleteRes] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/privacy/account") && r.request().method() === "DELETE"),
      page.getByRole("button", { name: /Erase Account & Data/i }).click(),
    ]);
    expect(deleteRes.status()).toBe(200);

    // Confirm anonymized account cannot sign back in
    await page.goto("/login");
    await page.getByPlaceholder("doctor@nutrisphere.com").fill(testEmail);
    await page.locator('input[type="password"]').fill(testPassword);
    const [postEraseLogin] = await Promise.all([
      page.waitForResponse((r) => r.url().includes("/api/auth/login") && r.request().method() === "POST"),
      page.getByRole("button", { name: /Sign In/i }).click(),
    ]);
    expect(postEraseLogin.status()).toBe(401);
  });
});
