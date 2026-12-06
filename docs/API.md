# NutriSphere REST API Reference

Base URL: `/api` (plus `/actuator` observability endpoints). All protected endpoints use stateless Bearer JWT (`Authorization: Bearer <token>`).

## 1. Authentication & TOTP 2FA (`/api/auth`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public (rate-limited) | Register Patient, Doctor, Dietitian, or Hotel account |
| `POST` | `/api/auth/login` | Public (rate-limited) | Sign in; returns `requires2fa: true` if TOTP enabled and `totpCode` omitted |
| `POST` | `/api/auth/refresh` | Public | Rotate refresh & access JWT |
| `POST` | `/api/auth/verify-email` | Public | Verify email token |
| `POST` | `/api/auth/resend-verification` | Public | Re-send verification link |
| `POST` | `/api/auth/forgot-password` / `/reset-password` | Public (rate-limited) | Password recovery flow |
| `GET` | `/api/auth/me` | Authenticated | Current user summary (`totpEnabled`, `role`, `status`) |
| `POST` | `/api/auth/logout` | Authenticated | Invalidate refresh token |
| `POST` | `/api/auth/2fa/setup` | `DOCTOR`, `DIETITIAN`, `ADMIN` | Generate Base32 TOTP secret and `otpauth://` URI |
| `POST` | `/api/auth/2fa/enable` | `DOCTOR`, `DIETITIAN`, `ADMIN` | Verify 6-digit code and activate 2FA |
| `POST` | `/api/auth/2fa/disable` | `DOCTOR`, `DIETITIAN`, `ADMIN` | Verify code and disable 2FA |

## 2. Laboratory Reports & Extraction (`/api/medical/laboratory`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/medical/laboratory/my` | `PATIENT` | List patient's lab reports |
| `GET` | `/api/medical/laboratory/patient/{patientUserId}` | `DOCTOR`, `DIETITIAN`, `PATIENT`, `ADMIN` | Patient lab reports (enforces assignment + consent) |
| `GET` | `/api/medical/laboratory/{id}/values` | `DOCTOR`, `DIETITIAN`, `PATIENT` | List biomarker values for a report |
| `POST` | `/api/medical/laboratory` | `PATIENT`, `DOCTOR`, `ADMIN` | Create lab report metadata container |
| `POST` | `/api/medical/laboratory/extract` | `PATIENT`, `DOCTOR`, `ADMIN` | Multipart file upload -> PDFBox/Tess4J draft preview (unconfirmed) |
| `POST` | `/api/medical/laboratory/{id}/confirm-values` | `PATIENT`, `DOCTOR`, `ADMIN` | Save human-reviewed values (`confirmed=true`), skipping blanks |
| `GET` | `/api/medical/laboratory/vocabulary` | `PATIENT`, `DOCTOR`, `DIETITIAN`, `ADMIN` | Return fixed canonical test name vocabulary |
| `POST` | `/api/medical/laboratory/{id}/analyze` | `PATIENT`, `DOCTOR`, `DIETITIAN`, `ADMIN` | Analyze **confirmed** values only for nutritional deficiencies |
| `POST` | `/api/medical/laboratory/{id}/verify` | `DOCTOR`, `DIETITIAN` | Clinician sign-off (`VERIFIED`) |

## 3. Nutrition Requirements, Plans, Grocery & PDF (`/api/nutrition`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `POST` | `/api/nutrition/requirements/calculate` | `PATIENT`, `DIETITIAN`, `DOCTOR`, `ADMIN` | Compute targets from `ICMR-NIN-2020-v1.0` + structured lab findings |
| `GET` | `/api/nutrition/requirements/my` | `PATIENT` | Latest saved nutrient breakdown & "insufficient data" flags |
| `POST` | `/api/nutrition/diet-plans/generate` | `PATIENT`, `DIETITIAN`, `DOCTOR`, `ADMIN` | Generate validated plan (AI primary -> Rule-Based fallback, always `PENDING_REVIEW`) |
| `POST` | `/api/nutrition/diet-plans/generate-rule-based` | `PATIENT`, `DIETITIAN`, `DOCTOR`, `ADMIN` | Explicitly generate deterministic `RULE_BASED` validated plan |
| `POST` | `/api/nutrition/diet-plans/{id}/approve` | `DIETITIAN`, `DOCTOR`, `ADMIN` | Approve plan after clinician review |
| `POST` | `/api/nutrition/diet-plans/{id}/reject` | `DIETITIAN`, `DOCTOR`, `ADMIN` | Reject plan with clinical comments |
| `GET` | `/api/nutrition/diet-plans/{id}/grocery-list?days=7` | `PATIENT`, `DIETITIAN`, `DOCTOR`, `ADMIN` | Categorized grocery aggregation across plan days |
| `GET` | `/api/nutrition/diet-plans/{id}/export-pdf` | `PATIENT`, `DIETITIAN`, `DOCTOR`, `ADMIN` | Download printable A4 PDF generated via PDFBox |

## 4. Food Composition & Logging (`/api/food`, `/api/food-logs`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/food` | Authenticated | Search food catalog (`source` + `sourceVersion` provenance) |
| `POST` / `PUT` | `/api/food`, `/api/food/{id}` | `ADMIN`, `DIETITIAN` | Create / update food entries |
| `DELETE` | `/api/food/{id}` | `ADMIN` | Deactivate catalog entry |
| `GET` / `POST` / `DELETE` | `/api/food/favorites`, `/api/food/{id}/favorite` | Authenticated | Manage saved favorite foods |
| `POST` | `/api/food-logs` | `PATIENT` | Log daily food intake |
| `GET` | `/api/food-logs/recent` | `PATIENT`, `DIETITIAN`, `DOCTOR`, `ADMIN` | Recently logged meals for quick-log |
| `GET` | `/api/food-logs/streak` | `PATIENT`, `DIETITIAN`, `DOCTOR`, `ADMIN` | Active, longest, and 30-day logging streak stats |

## 5. Privacy & DPDP Act 2023 (`/api/privacy`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` / `PUT` | `/api/privacy/consents` | Authenticated | View and toggle role/AI/email consent flags |
| `GET` | `/api/privacy/export` | Authenticated | Download full JSON personal & clinical data export |
| `DELETE` | `/api/privacy/account` | Authenticated | Anonymize identity & erase clinical logs under DPDP Act 2023 |

## 6. Administration & Observability (`/api/admin`, `/actuator`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/admin/stats`, `/pending-verifications`, `/users` | `ADMIN` | Platform overview, provider verification queue, and user directory |
| `PUT` | `/api/admin/users/{userId}/status`, `/role` | `ADMIN` | Activate/suspend accounts or reassign user role |
| `GET` | `/api/admin/audit-logs?page=0&size=30` | `ADMIN` | Paginated filterable audit trail (`userId`, `action`, `entityType`, `from`, `to`) |
| `GET` | `/api/admin/system-health` | `ADMIN` | DB status, JVM memory, datasets, scheduled job telemetry |
| `GET` / `PUT` | `/api/admin/config` | `ADMIN` | Manage `platform_configs` policies & thresholds |
| `GET` | `/actuator/health`, `/api/health` | Public | Container & load-balancer health probes |
| `GET` | `/actuator/metrics` | `ADMIN` | Spring Boot Actuator runtime metrics |

## 7. Care Team Coordination & User Preferences (`/api/care-team`, `/api/users`)
| Method | Endpoint | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/care-team/overview`, `/overview/{patientUserId}` | `PATIENT`, `DOCTOR`, `DIETITIAN`, `ADMIN` | Assigned doctor/dietitian, unread counts, next appointments |
| `GET` / `POST` | `/api/care-team/messages` | `PATIENT`, `DOCTOR`, `DIETITIAN` | Read or send patient-clinician care messages |
| `GET` / `POST` / `PUT` | `/api/care-team/appointments` | `PATIENT`, `DOCTOR`, `DIETITIAN` | Schedule, cancel, or reschedule clinical appointments |
| `GET` / `POST` | `/api/care-team/instructions` | `PATIENT`, `DOCTOR`, `DIETITIAN`, `ADMIN` | View or issue clinical patient instructions |
| `GET` / `PUT` | `/api/users/preferences` | Authenticated | Persist notification toggles and unit system (`metric`/`imperial`) |
