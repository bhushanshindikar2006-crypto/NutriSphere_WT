# NutriSphere System Architecture

## 1. Platform Overview
NutriSphere is a role-based clinical nutrition, biomarker analysis, and therapeutic meal management platform built with:
- **Frontend**: React `19.2.8`, Vite `8.3.x`, React Router `7.x`, Recharts, `lucide-react`, `react-i18next` (`en`, `hi`, `mr`), and hybrid TypeScript/JavaScript (`tsconfig.json` with `allowJs: true`). All routes are code-split using `React.lazy` and `Suspense`.
- **Backend**: Spring Boot `3.3.4`, Java `17`, Spring Security (stateless JWT + method-level `@PreAuthorize` + TOTP RFC-6238 2FA), Spring Data JPA, Apache PDFBox `2.0.32`, Tess4J `5.13.0`, Spring Boot Actuator, and `@Scheduled` jobs (`Asia/Kolkata`).
- **Database**: MySQL `8.0` managed via Flyway migrations (`V1` through `V22`). Test suites verify logic via H2 (`MODE=MySQL`) and Testcontainers `MySQLContainer` (`@Testcontainers(disabledWithoutDocker = true)`).

## 2. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["React 19 + Vite SPA (Code-Split Routes + Light/Dark Themes + EN/HI/MR)"]
        P[Patient Portal]
        DR[Doctor Portal]
        DT[Dietitian Portal]
        H[Kitchen / Hotel Portal]
        AD[Admin Portal]
    end

    subgraph Security["Security Filter Chain"]
        RL[AuthRateLimitFilter & X-Request-Id]
        JWT[JwtAuthenticationFilter + RBAC]
        TOTP[TotpService RFC-6238 2FA]
    end

    subgraph Core["Spring Boot Core Services"]
        LAB[LabReportParserService PDFBox + Tess4J + Vocab]
        NUT[IcmrNinReferenceService & RequirementCalculator]
        PLAN[DietPlanService + PlanPostGenerationValidator + RuleBasedMealPlanGenerator]
        ADAPT[Adherence / Feasibility / RealityScore / DigitalTwin]
        PRIV[PrivacyConsentService DPDP Export & Erasure]
        SCHED[ReminderAndReassessmentScheduler]
    end

    subgraph Data["MySQL 8.0 + Flyway V1-V22 + Filesystem"]
        DB[(MySQL 8.0 Schema V22)]
        JSON[(icmr_nin_2020_rda.json)]
        FS[(Uploaded Lab Reports)]
    end

    subgraph External["Optional External Providers"]
        AI[OpenAI-Compatible LLM API]
        SMTP[SMTP Mail Server]
        OCR[Tesseract eng.traineddata]
    end

    Client --> Security --> Core
    Core --> DB
    Core --> JSON
    LAB --> FS
    LAB -. optional image OCR .-> OCR
    LAB -. label mapping only .-> AI
    PLAN -. fallback to rule-based if off .-> AI
    SCHED -. email reminders .-> SMTP
```

## 3. Clinical & Nutritional Data Flows

### 3.1 Lab Report Extraction to Confirmed Biomarker Analysis (Zero Fabrication)
1. Patient or Doctor uploads a lab document (`POST /api/medical/laboratory/extract`, validated by `FileValidationService`).
2. `LabReportParserService` extracts native text with Apache PDFBox (`PDDocument`/`PDFTextStripper`). For image uploads or scanned image-only PDFs, it renders pages and invokes `OcrTextExtractor` (`Tess4jOcrTextExtractor` if Tesseract + `eng.traineddata` are available).
3. `LabVocabularyMapper` deterministically normalizes parameter labels (`HbA1c`, `25(OH) Vit D`, `Fasting Blood Glucose`, etc.) against a fixed canonical vocabulary; an optional LLM call may map unknown labels **only** to canonical keys in that fixed vocabulary and **never** supplies numeric values.
4. `LabUnitNormalizer` converts international units (`mmol/L`, `nmol/L`, `pmol/L`, `g/L`, `umol/L`) to standard clinical units.
5. Any unreadable/missing/pending field stays empty (`numericValue = null`, `needsManualEntry = true`, `confidenceLevel = UNPARSEABLE`).
6. The preview is returned to `LabExtractionConfirmPanel.tsx`. **Only** user-confirmed values submitted via `POST /api/medical/laboratory/{id}/confirm-values` (`confirmed = true`) enter `StructuredLabAnalyzer`, `LaboratoryService.analyzeReport`, and `RequirementService`.

### 3.2 Post-Generation Validated Diet Plan Pipeline
```mermaid
flowchart TD
    REQ[Plan Request] --> CHECK{AI Configured & Enabled?}
    CHECK -- Yes --> AI[AIMealGenerationService]
    CHECK -- No / Error --> RB[RuleBasedMealPlanGenerator]
    AI --> VAL[PlanPostGenerationValidator]
    RB --> VAL
    VAL -->|Check Allergens, Macro/Calorie Tolerance, No-Repeat Window, Condition Rules| OK{All Days Pass?}
    OK -- No: Attempt 1..3 --> REGEN[Regenerate Failed Days]
    REGEN --> VAL
    OK -- Still Failing after Max Retries --> REPLACE[Replace Failed Day via RuleBasedMealPlanGenerator]
    REPLACE --> SAVE[Persist Plan: generationSource = AI | RULE_BASED, status = PENDING_REVIEW, validationReport JSON]
    OK -- Yes --> SAVE
    SAVE --> REVIEW[Mandatory Clinician Review by Dietitian -> APPROVED / REJECTED]
```

## 4. Implemented vs Planned Status
- **Implemented**: Unified role shells with light/dark CSS variable themes, code-split routes, TypeScript service & common layers, PDFBox/Tess4J extraction + confidence review confirmation, `ICMR-NIN-2020-v1.0` & `IFCT-2017-v1` provenance, `PlanPostGenerationValidator` + rule-based fallback, TOTP 2FA (Doctor/Dietitian/Admin), DPDP consent/export/erasure, grocery list + PDFBox diet plan export, adherence streaks, `@Scheduled` reminder & reassessment jobs, Admin audit/health/config views, MockMvc security matrix, Vitest & Playwright suites, Actuator health checks.
- **Environment-Dependent / External Runtime**:
  - Live AI meal generation & AI test-label mapping require `OPENAI_API_KEY` (`AI_ENABLED=true`). Without a key, generation falls back honestly to `RULE_BASED`.
  - Scanned image OCR requires host installation of native `tesseract` + `eng.traineddata` (`TESSDATA_PREFIX`); natively encoded PDFs work out of the box via PDFBox.
  - Real MySQL `MySqlFlowIntegrationTest` & `deployment/docker-compose.prod.yml` execution require a running Docker daemon.
