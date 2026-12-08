import { expect, test } from "@playwright/test";

function buildMockJwt(payload: Record<string, unknown>) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${header}.${body}.sig`;
}

test.describe("NutriSphere Multi-Role Clinical E2E Journeys", () => {
  test.skip(Boolean(process.env.E2E_BASE_URL), "Mocked UI suite skips when E2E_BASE_URL targets a live backend");

  test("Patient register -> profile -> upload/confirm lab report -> diet plan -> progress -> hotel order", async ({ page }) => {
    const patientJwt = buildMockJwt({ role: "PATIENT", userId: 101, sub: "patient@nutrisphere.local" });
    const confirmedReports: any[] = [];

    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.endsWith("/auth/login")) {
        return route.fulfill({
          json: {
            success: true,
            data: { accessToken: patientJwt, userId: 101, role: "PATIENT", firstName: "Aarav", lastName: "Patil" },
          },
        });
      }
      if (url.includes("/patients/profile")) {
        return route.fulfill({
          json: {
            success: true,
            data: {
              userId: 101,
              firstName: "Aarav",
              lastName: "Patil",
              email: "patient@nutrisphere.local",
              gender: "MALE",
              weightKg: 74,
              heightCm: 172,
              dietaryPreference: "VEGETARIAN",
              allergies: "Peanut",
            },
          },
        });
      }
      if (url.includes("/medical/laboratory/extract")) {
        return route.fulfill({
          json: {
            success: true,
            data: {
              extractionMethod: "PDFBOX_TEXT",
              status: "EXTRACTED",
              extractedValues: [
                {
                  rawLabel: "Hemoglobin",
                  canonicalName: "Hemoglobin",
                  numericValue: 11.2,
                  measuredValueText: "11.2",
                  normalizedUnit: "g/dL",
                  normalRange: "12.0 - 16.0",
                  confidence: 0.95,
                  confidenceLevel: "HIGH",
                  needsManualEntry: false,
                },
              ],
            },
          },
        });
      }
      if (url.endsWith("/medical/laboratory") && method === "POST") {
        confirmedReports.push({ id: 88, title: "CBC Lab Panel", status: "CONFIRMED", reportDate: "2026-12-04" });
        return route.fulfill({ json: { success: true, data: { id: 88, title: "CBC Lab Panel", status: "CONFIRMED" } } });
      }
      if (url.includes("/confirm-values")) {
        return route.fulfill({ json: { success: true, data: [{ id: 1, parameterName: "Hemoglobin", value: "11.2", confirmed: true }] } });
      }
      if (url.includes("/medical/laboratory/my")) {
        return route.fulfill({ json: { success: true, data: confirmedReports } });
      }
      if (url.includes("/nutrition/diet-plans/calendar")) {
        return route.fulfill({
          json: {
            success: true,
            data: { year: 2026, month: 12, days: [] },
          },
        });
      }
      if (url.includes("/nutrition/diet-plans/daily-review/")) {
        return route.fulfill({ json: { success: true, data: null } });
      }
      if (url.includes("/nutrition/diet-plans/active") || url.includes("/diet-plans/active")) {
        return route.fulfill({
          json: {
            success: true,
            data: {
              id: 500,
              title: "Generated Clinical Plan",
              status: "APPROVED",
              generationSource: "RULE_BASED",
              targetCalories: 1950,
              targetProteinG: 80,
              targetCarbsG: 240,
              targetFatG: 55,
              meals: [],
            },
          },
        });
      }
      if (url.includes("/food-logs/streak")) {
        return route.fulfill({ json: { success: true, data: { currentStreakDays: 4, longestStreakDays: 9, loggedToday: true } } });
      }
      if (url.includes("/digital-twin")) {
        return route.fulfill({
          json: {
            success: true,
            data: {
              avgDailyCalories: 1650,
              targetCalories: 1950,
              avgDailyProteinG: 65,
              targetProteinG: 80,
              avgDailyWaterMl: 2000,
              targetWaterMl: 2500,
              latestRealityScore: 84,
            },
          },
        });
      }
      if (url.includes("/hotel/meals/available") || url.includes("/hotel/meals/public")) {
        return route.fulfill({
          json: {
            success: true,
            data: [
              { id: 11, name: "High-Protein Quinoa Khichdi", price: 240, calories: 420, proteinG: 24, available: true, hotelName: "Satvik Kitchen" },
            ],
          },
        });
      }
      return route.fulfill({ json: { success: true, data: [] } });
    });

    // 1. Register page
    await page.goto("/register");
    await expect(page.getByRole("button", { name: /Create/i })).toBeVisible();

    // 2. Sign in & Patient Dashboard
    await page.goto("/login");
    await page.getByPlaceholder("doctor@nutrisphere.com").fill("patient@nutrisphere.local");
    await page.getByPlaceholder("••••••••").fill("Password@123");
    await page.getByRole("button", { name: /Sign In/i }).click();
    await expect(page).toHaveURL(/\/patient/);
    await expect(page.getByText(/4 day streak/i)).toBeVisible();

    // 3. Profile page
    await page.goto("/patient/profile");
    await expect(page.getByText(/Aarav Patil/i).first()).toBeVisible();

    // 4. Health Records -> Upload & Confirm modal renders
    await page.goto("/patient/health-records?tab=reports");
    await page.getByRole("button", { name: /Upload/i }).first().click();
    await expect(page.getByText(/never guessed/i)).toBeVisible();

    // 5. Diet Plan page renders approved plan & grocery/PDF controls
    await page.goto("/patient/diet-plan");
    await expect(page.getByRole("button", { name: /Grocery/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Export Printable PDF/i })).toBeVisible();

    // 6. Progress & Food logging page
    await page.goto("/patient/progress");
    await expect(page.getByText(/Progress/i).first()).toBeVisible();

    // 7. Hotel Menu ordering page
    await page.goto("/patient/hotel/menu");
    await expect(page.getByRole("heading").first()).toBeVisible();
  });

  test("Dietitian approval queue and Kitchen orders queue render cleanly", async ({ page }) => {
    const dietJwt = buildMockJwt({ role: "DIETITIAN", userId: 202, sub: "diet@nutrisphere.local" });
    await page.addInitScript((token) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("user", JSON.stringify({ accessToken: token, userId: 202, role: "DIETITIAN", firstName: "Priya", lastName: "K" }));
    }, dietJwt);

    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      if (url.includes("/nutrition/diet-plans/dietitian") || url.includes("/nutrition/diet-plans/pending")) {
        return route.fulfill({
          json: {
            success: true,
            data: [
              { id: 500, title: "Clinical Plan Pending Approval", patientName: "Aarav Patil", status: "PENDING_REVIEW", generationSource: "RULE_BASED", targetCalories: 1950 },
            ],
          },
        });
      }
      return route.fulfill({ json: { success: true, data: [] } });
    });

    await page.goto("/dietitian/plans");
    await expect(page.getByText(/Clinical Plan Pending Approval/i).first()).toBeVisible();
  });

  test("Kitchen order queue shows valid statuses and redirects unknown hotel subroutes", async ({ page }) => {
    const hotelJwt = buildMockJwt({ role: "HOTEL", userId: 303, sub: "kitchen@nutrisphere.local" });
    await page.addInitScript((token) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("user", JSON.stringify({ accessToken: token, userId: 303, role: "HOTEL", firstName: "Satvik" }));
    }, hotelJwt);

    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      if (url.includes("/orders/hotel")) {
        return route.fulfill({
          json: {
            success: true,
            data: [
              {
                id: 901,
                status: "PENDING",
                patientName: "Aarav Patil",
                deliveryAddress: "Pune",
                totalAmount: 320,
                items: [{ mealName: "Jowar Roti Thali", quantity: 1 }],
              },
            ],
          },
        });
      }
      return route.fulfill({ json: { success: true, data: [] } });
    });

    await page.goto("/hotel/orders");
    await expect(page.getByRole("button", { name: "Confirm Order" })).toBeVisible();

    await page.goto("/hotel/unknown-page");
    await expect(page).toHaveURL(/\/hotel$/);
  });

  test("Doctor patients census uses patientUserId for clinical chart and reports routing", async ({ page }) => {
    const doctorJwt = buildMockJwt({ role: "DOCTOR", userId: 404, sub: "doctor@nutrisphere.local" });
    await page.addInitScript((token) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("user", JSON.stringify({ accessToken: token, userId: 404, role: "DOCTOR", firstName: "Rajesh" }));
    }, doctorJwt);

    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      if (url.endsWith("/doctors/patients")) {
        return route.fulfill({
          json: {
            success: true,
            data: [
              {
                id: 999,
                patientUserId: 101,
                patientName: "Aarav Patil",
                status: "ACTIVE",
              },
            ],
          },
        });
      }
      if (url.includes("/medical/reports/patient/101")) {
        return route.fulfill({
          json: {
            success: true,
            data: [{ id: 12, title: "Verified Patient 101 Lipid Report", reportType: "LAB_REPORT", reportDate: "2026-12-01" }],
          },
        });
      }
      return route.fulfill({ json: { success: true, data: [] } });
    });

    await page.goto("/doctor/reports");
    await expect(page.getByText(/Verified Patient 101 Lipid Report/i)).toBeVisible();
  });

  test("Doctor dashboard inbox surfaces patient unread messages and opens patientId thread cleanly", async ({ page }) => {
    const doctorJwt = buildMockJwt({ role: "DOCTOR", userId: 404, sub: "doctor@nutrisphere.local" });
    await page.addInitScript((token) => {
      localStorage.setItem("accessToken", token);
      localStorage.setItem("user", JSON.stringify({ accessToken: token, userId: 404, role: "DOCTOR", firstName: "Rajesh" }));
    }, doctorJwt);

    await page.route("**/api/**", async (route) => {
      const url = route.request().url();
      const method = route.request().method();
      if (url.endsWith("/doctors/dashboard")) {
        return route.fulfill({ json: { success: true, data: { doctorName: "Rajesh Rao", totalPatients: 2, consultationsToday: 1, pendingReports: 0 } } });
      }
      if (url.endsWith("/doctors/patients")) {
        return route.fulfill({
          json: {
            success: true,
            data: [
              { id: 1, patientUserId: 101, patientName: "Aarav Patil", patientEmail: "aarav@test.local", assignedDate: "2026-12-01" },
              { id: 2, patientUserId: 102, patientName: "Meera Joshi", patientEmail: "meera@test.local", assignedDate: "2026-12-02" },
            ],
          },
        });
      }
      if (url.includes("/care-team/inbox")) {
        return route.fulfill({
          json: {
            success: true,
            data: [
              {
                patientUserId: 102,
                patientProfileId: 22,
                patientName: "Meera Joshi",
                patientEmail: "meera@test.local",
                lastMessage: "Doctor, my fasting sugar was 138 mg/dL this morning.",
                lastMessageSenderId: 102,
                lastMessageSenderRole: "PATIENT",
                lastSentAt: "2026-12-08T10:15:00",
                unreadCount: 2,
                totalMessages: 2,
              },
              {
                patientUserId: 101,
                patientProfileId: 11,
                patientName: "Aarav Patil",
                patientEmail: "aarav@test.local",
                lastMessage: "Thank you doctor!",
                lastMessageSenderId: 101,
                lastMessageSenderRole: "PATIENT",
                lastSentAt: "2026-12-07T09:00:00",
                unreadCount: 0,
                totalMessages: 4,
              },
            ],
          },
        });
      }
      if (url.includes("/care-team/messages?targetUserId=102")) {
        return route.fulfill({
          json: {
            success: true,
            data: [
              {
                id: 91,
                patientUserId: 102,
                clinicianUserId: 404,
                senderUserId: 102,
                senderName: "Meera Joshi",
                senderRole: "PATIENT",
                recipientUserId: 404,
                content: "Doctor, my fasting sugar was 138 mg/dL this morning.",
                isRead: false,
                sentAt: "2026-12-08T10:15:00",
              },
            ],
          },
        });
      }
      if (url.endsWith("/care-team/messages") && method === "POST") {
        const body = route.request().postDataJSON();
        return route.fulfill({
          json: {
            success: true,
            data: {
              id: 92,
              patientUserId: 102,
              clinicianUserId: 404,
              senderUserId: 404,
              senderName: "Dr. Rajesh Rao",
              senderRole: "DOCTOR",
              recipientUserId: body.recipientUserId,
              content: body.content,
              isRead: false,
              sentAt: "2026-12-08T10:18:00",
            },
          },
        });
      }
      return route.fulfill({ json: { success: true, data: [] } });
    });

    await page.goto("/doctor");
    await expect(page.getByTestId("doctor-patient-inbox")).toBeVisible();
    await expect(page.getByText(/2 Unread/i).first()).toBeVisible();
    await expect(page.getByText(/fasting sugar was 138 mg\/dL/i).first()).toBeVisible();

    await page.getByRole("link", { name: /Reply Now/i }).first().click();
    await expect(page).toHaveURL(/\/doctor\/care-team\?patientId=102/);
    await expect(page.getByTestId("careteam-inbox-list")).toBeVisible();
    await expect(page.getByText(/Doctor, my fasting sugar was 138 mg\/dL this morning\./i).first()).toBeVisible();
    await expect(page.getByText(/Doctor, my fasting sugar was 138 mg\/dL this morning\./i).last()).toBeVisible();

    await page.getByPlaceholder("Write a clinical follow-up message...").fill("Reduce refined carbs and recheck tomorrow.");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText(/Reduce refined carbs and recheck tomorrow\./i)).toBeVisible();
  });
});
