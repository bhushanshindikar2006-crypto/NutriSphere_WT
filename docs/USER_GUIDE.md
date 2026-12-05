# NutriSphere User Guide

## 1. Patient Portal Guide
- **Language Switching**: Select **English (`EN`)**, **Hindi (`हिन्दी`)**, or **Marathi (`मराठी`)** from the top header bar or inside **Settings** (`/patient/settings`).
- **Uploading & Confirming Lab Reports** (`/patient/health-records?tab=reports`):
  1. Click **Upload & Extract Blood Report** and attach a PDF or lab image.
  2. Review every extracted biomarker row alongside its confidence badge (`High Confidence`, `Review Suggested`, `Low Confidence`, or `Enter Manually`).
  3. Empty fields indicate values that could not be parsed cleanly — **NutriSphere never guesses missing numbers**. Enter or edit known values, then click **Confirm & Save Values**.
- **Nutrition Targets** (`/patient/nutrition-targets`): View per-nutrient **ICMR-NIN 2020** reference values, personalized patient targets, estimated actual intake (or `"Insufficient data"` when no plan meals exist), rationale, food sources, and confirmed abnormal lab findings.
- **Diet Plan, Grocery List & PDF Export** (`/patient/diet-plan`):
  - Generate a 30-day plan (`AI` with automatic validation, or deterministic `RULE_BASED`).
  - Plans remain in **Pending Review** until your dietitian approves them.
  - Export a **7/14/30-Day Grocery List** or **Printable PDF** directly from the Nutrition Plan header.
- **Dashboard Quick-Log & Streaks** (`/patient`): Track your active daily logging streak (`day streak`) and log **Favorite** or **Recent** foods in one click.
- **Consent & DPDP Privacy Rights** (`/patient/settings`): Control Doctor/Dietitian lab access, Culinary Kitchen meal log sharing, AI processing, and reminder emails, or download/erase your data under the DPDP Act 2023.

## 2. Doctor & Dietitian Guide
- **Two-Factor Authentication (2FA)**: Enable TOTP 2FA under **Settings** using any RFC-6238 authenticator app (Secret Key + `otpauth://` URI). Future sign-ins will prompt for the 6-digit code.
- **Doctor Reports Workspace** (`/doctor/reports`): Inspect assigned patients' medical documents, longitudinal lab comparisons, and extract/confirm lab panels (`Add Lab Panel` tab) when patient consent allows.
- **Dietitian Review & Validation Report** (`/dietitian/plans` -> Review): Every generated plan displays its **Generation Source** (`AI` vs `RULE_BASED`) and a day-by-day **Validation Report** covering allergens, calorie/macro tolerance, no-repeat checks, and chronic-condition compliance before final approval.

## 3. Culinary Kitchen (Hotel) & Admin Guide
- **Kitchen Orders & Menu** (`/hotel/orders`, `/hotel/menu`): Prepare curated meals strictly adhering to assigned nutrition constraints.
- **Administrator Console** (`/admin`):
  - Verify Doctor, Dietitian, and Kitchen license applications (`/admin/verifications`).
  - Inspect immutable audit logs (`/admin/audit-logs`), manage IFCT/USDA foods (`/admin/food-database`), check DB/JVM/scheduler status (`/admin/system-health`), and tune reminder/reassessment thresholds (`/admin/config`).
