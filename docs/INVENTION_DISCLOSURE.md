# Invention Disclosure: Closed-Loop Validated Clinical Nutrition Engine

## 1. Title
**Closed-Loop Clinical Nutrition Platform Combining Non-Hallucinogenic Biomarker Extraction, Multi-Constraint Post-Generation Diet Validation, Feasibility Scoring, and Automated Reassessment**

## 2. Technical Problem Solved
Consumer nutrition and generative AI meal-planning systems suffer from four clinical safety failures:
1. **Unverified AI hallucination**: LLM meal planners violate patient allergies, exceed sodium/potassium/glycemic constraints in chronic disease (CKD, hypertension, diabetes), repeat dishes excessively, or misstate nutrition macros.
2. **Fabricated clinical lab extraction**: Naive OCR/LLM document pipelines hallucinate missing blood test numbers when PDFs are noisy or fields read `---`/`Pending`.
3. **Opaque generation provenance**: Systems fail outright when AI providers go offline or mislabel template plans as AI-generated.
4. **Open-loop care without adaptation**: Static diet plans ignore real-world adherence drops, weight shifts, and incoming lab changes.

## 3. Core Architecture & Novel Components

### 3.1 Lab-to-Validated-Plan Pipeline (Strict Non-Fabrication Boundary)
```mermaid
sequenceDiagram
    participant U as Patient / Doctor
    participant E as LabReportParserService (PDFBox + Tess4J)
    participant V as LabVocabularyMapper & LabUnitNormalizer
    participant C as Confirmation Screen (UI)
    participant N as IcmrNinReferenceService & StructuredLabAnalyzer
    participant G as AIMealGenerationService / RuleBasedMealPlanGenerator
    participant P as PlanPostGenerationValidator
    participant D as Dietitian Review

    U->>E: Upload PDF or Image Lab Report
    E->>V: Raw labels & units (LLM strictly barred from numeric supply)
    V-->>C: Normalized units + confidence scores (unparseable = null/empty)
    U->>C: Review, edit & explicitly confirm values
    C->>N: confirmed=true rows only enter calculation
    N->>G: Micro/Macro targets (ICMR-NIN 2020) + Deficiency findings
    G->>P: Candidate multi-day plan (tags source: AI or RULE_BASED)
    P->>P: Validate allergens, macro/calorie tolerance, no-repeat window, CKD/HTN/DM rules
    P-->>G: Regenerate failing days (up to 3x) -> Rule-Based day fallback
    P->>D: Persist Validation Report + Plan (PENDING_REVIEW, never auto-approved)
```

### 3.2 Key Technical Innovations
1. **Honest Hybrid Planner with Deterministic Safety Fallback (`DietPlanService` + `PlanPostGenerationValidator`)**:
   - Explicitly tracks `generationSource` (`AI` | `RULE_BASED`) stored at entity level (`V19`).
   - Validates every generated day independently across 4 orthogonal clinical gates:
     - Hard-block allergen intersection via `AllergenSafetyService`.
     - Daily calorie and macronutrient bounds within configurable percentage tolerances (`PlanValidationProperties`).
     - Rolling `no-repeat-window-days` dish deduplication.
     - Condition-specific dietary safety constraints (CKD, hypertension, diabetes).
   - Repairs failing days locally via bounded retries (`max-regeneration-attempts=3`) and deterministic replacement from `RuleBasedMealPlanGenerator` before clinician review.
2. **Non-Hallucinogenic Two-Stage Biomarker Extraction**:
   - Deterministic text extraction (`PDFBox`) + image OCR (`Tess4J`) coupled with biochemical unit conversion (`LabUnitNormalizer`).
   - Any optional AI normalization (`LabVocabularyMapper`) is architecturally constrained to mapping unknown string labels onto a closed canonical vocabulary whitelist—numeric values are strictly parsed from source bytes or left blank (`UNPARSEABLE`) for human confirmation (`confirmed = true` gate).
3. **Adherence & Feasibility Scoring (`RealityScore`, `AdherenceService`, `BarrierDetectionService`)**:
   - Combines planned-vs-actual nutrient logging, meal deviation reasons, and barrier recurrence to quantify clinical feasibility (`DigitalTwin` dashboard telemetry).
4. **Closed-Loop Scheduled Adaptation (`ReminderAndReassessmentScheduler`)**:
   - `@Scheduled` background evaluators monitor 7-day meal adherence (`reassessment.low_adherence_threshold_pct`), newly confirmed abnormal biomarkers, and `>= 3.0%` body-weight shifts (`reassessment.weight_change_pct_threshold`) to alert both patient and assigned dietitian for plan adaptation.

## 4. Dated Verification & Test Evidence (2026-12-04)
- **Backend Automated Suite** (`./mvnw clean test`, OpenJDK 17, Spring Boot `3.3.4`):
  - Executed `245` tests across unit suites (`PlanValidationReliabilityTest`, `IcmrNinAndLabStructuredTest`, `LabReportExtractionTest`, `PhaseFFeaturesTest`, `AuthServiceTest`, `AllergenSafetyServiceTest`, etc.) and Spring Boot `SecurityMatrixIntegrationTest` (`MockMvc` 401/403 matrix): **245 run, 0 failures, 0 errors**. (`MySqlFlowIntegrationTest` skipped (`1`) locally because Docker daemon is not active in this environment.)
- **Frontend Verification** (`frontend/`, Node `22+`, React `19.2.8`, Vite `8.3.x`):
  - `npm run typecheck` (`tsc --noEmit`): **0 errors**.
  - `npm run lint` (`eslint .`): **0 errors**.
  - `npm run test` (Vitest): **2 test files, 7 tests passed, 0 failed**.
  - `npm run build`: clean production build with code-split route chunks (entry chunk reduced from `1,776.89 kB` pre-split to `340.95 kB` / `108.43 kB` gzip post-Phase F features & i18n).
  - Secret scan across `backend/src`, `frontend/src`, `deployment`, `docker-compose.yml`: **clean** (`0` matches).

## 5. Planned / Future Clinical Extensions
- Execution of Testcontainers MySQL 8.0 full-migration test & `deployment/docker-compose.prod.yml` container smoke tests inside Docker-enabled CI runners.
- Native Tesseract (`eng.traineddata` + regional language packs) container layer validation for scanned handwritten prescriptions.
- Multilingual patient nutrition education content expansion beyond EN/HI/MR UI chrome into localized recipe & counseling text.
