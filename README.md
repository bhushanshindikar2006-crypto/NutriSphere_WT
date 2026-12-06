# NutriSphere — Clinical Nutrition & Dietary Intelligence Platform

![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.4-brightgreen.svg)
![React](https://img.shields.io/badge/React-19.2-blue.svg)
![Vite](https://img.shields.io/badge/Vite-8.3-purple.svg)
![MySQL](https://img.shields.io/badge/MySQL-8.0-orange.svg)
![Java](https://img.shields.io/badge/Java-17-red.svg)

> **Closing the loop between clinical prescription and daily reality.**
> NutriSphere connects Doctors, Dietitians, Patients, and Culinary Kitchens into a unified, intelligence-driven care continuum.

---

## 🌟 Key Features

1. **Reality Score Engine**: Evaluates meal plan feasibility across 6 behavioral dimensions (Food Availability, Affordability, Cooking Complexity, Personal Preference, Schedule Alignment, Historical Adherence) before patient frustration occurs.
2. **Adaptive Diet Engine**: Dynamically analyzes 7-day intake, hydration patterns, and adherence barriers to generate clinical recommendations with built-in Dietitian approval guardrails.
3. **Home Food Mode**: Real-time pantry ingredient matching and meal suggestions without requiring unplanned grocery shopping or plan violations.
4. **Nutrition Digital Twin**: 30-day metabolic projection model tracking caloric intake, macronutrient distributions, weight trajectory, and metabolic health status.
5. **Role Isolation & Collaboration**:
   - **Doctor**: Clinical conditions, diagnostic laboratory reports, consultations.
   - **Dietitian**: Nutritional assessments, requirement calculators, adaptive diet plans, reality score breakdowns.
   - **Patient**: Real-time food/water logging, deviation tracking, home food inventory, digital twin projections.
   - **Hotel / Culinary Kitchen**: Clinically aligned menu curation, allergen tagging, order fulfillment and delivery tracking.

---

## 🏗️ Architecture & Technology Stack

- **Backend**: Spring Boot 3.3.4, Java 17, Spring Security 6 (Stateless JWT + TOTP 2FA), Spring Data JPA, Hibernate 6.5, Flyway Migrations (`V1`–`V24`).
- **Frontend**: React 19.2.8, Vite 8.x, React Router v7 (`react-router-dom` 7.18.x), TypeScript (`allowJs` hybrid migration), CSS Variables Design System (light/dark themes, responsive to 360px).
- **Database**: MySQL 8.0+ with relational integrity managed by Flyway schema migrations (`V1`–`V24`).

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Oracle JDK 17+ installed (`JAVA_HOME` pointing to JDK 17)
- Node.js 18+ and npm 9+
- MySQL 8.0 running on `localhost:3306` with database `nutrisphere`

### 1. Database Setup
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS nutrisphere;"
```

### 2. Backend Server
```bash
cd backend
.\mvnw.cmd spring-boot:run
```
*Backend runs on `http://localhost:8080`. Flyway automatically runs database migrations upon startup.*

### 3. Frontend Application
```bash
cd frontend
npm install
npm run dev
```
*Frontend runs on `http://localhost:5173`.*

---

## 🧪 Running Tests

NutriSphere features a suite of 230+ isolated backend unit tests verifying authentication, security filters, clinical nutrition calculators, plan validation/fallback reliability, adaptive engine decision support, catering safety guards, digital twin projections, and exception handling.

### Run All Backend Tests
```bash
cd backend
mvn test
```
*Or using the Maven Wrapper:*
```powershell
# Windows PowerShell
.\mvnw.cmd test

# Linux / macOS
./mvnw test
```

### Run a Specific Test Class
```bash
cd backend
mvn test -Dtest=AuthServiceTest
```

### Run a Single Test Method
```bash
cd backend
mvn test -Dtest=AuthServiceTest#registerPatient_Success
```

### Run Tests by Domain / Package
```bash
# Nutrition & Requirement Calculators
mvn test -Dtest="com.nutrisphere.nutrition.**.*Test"

# Intelligence (Reality Score, Adaptive Engine, Digital Twin)
mvn test -Dtest="com.nutrisphere.intelligence.**.*Test"

# Security & Authentication
mvn test -Dtest="com.nutrisphere.security.*Test,com.nutrisphere.auth.*Test"

# Hotel Orders & Clinical Safety Checks
mvn test -Dtest="com.nutrisphere.hotel.**.*Test"
```

## 🔐 Authentication and Demo Data

- Public registration always creates a **PATIENT** account.
- New accounts must verify their email before login.
- Configure SMTP variables (`MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`, `FRONTEND_URL`) for email verification and password reset.
- Demo data seeding is **disabled by default**. For a controlled local demonstration only, set `DEMO_DATA_ENABLED=true` before starting the backend. Demo credentials are defined by `DemoDataSeeder` and should not be used as production credentials.

---

## 📂 Project Structure

```
NutriSphere/
├── backend/                   # Spring Boot 3.3.4 API
│   ├── src/main/java/com/nutrisphere/
│   │   ├── ai/                # AI recommendation services
│   │   ├── assignment/        # Doctor-Patient & Dietitian-Patient mappings
│   │   ├── audit/             # Security and access audit logging
│   │   ├── auth/              # JWT authentication & registration
│   │   ├── config/            # Security, Jackson, WebMvc config
│   │   ├── doctor/            # Doctor profile & clinical workflows
│   │   ├── dietitian/         # Dietitian profile & plan management
│   │   ├── file/              # Stored documents & lab files
│   │   ├── hotel/             # Meals, categories, availability, orders
│   │   ├── intelligence/      # Reality Score, Adaptive Engine, Digital Twin, Home Food
│   │   ├── medical/           # Health conditions, lab reports, consultations
│   │   ├── notification/      # Real-time user notifications
│   │   ├── nutrition/         # Diet plans, food logs, water logs, requirements
│   │   ├── patient/           # Patient profile & health records
│   │   └── user/              # User account entity & repositories
│   └── src/main/resources/db/migration/ # Flyway SQL migrations
├── frontend/                  # React 19 + Vite SPA
│   ├── src/
│   │   ├── components/        # Intelligence, nutrition, medical, common UI
│   │   ├── context/           # AuthContext, CartContext, NotificationContext
│   │   ├── layouts/           # Role-based dashboard layouts
│   │   ├── pages/             # Doctor, Dietitian, Patient, Hotel, Public pages
│   │   ├── routes/            # Role-isolated route guards
│   │   └── services/          # Axios API communication clients
├── deployment/                # Production Docker & Nginx orchestration
└── docs/                      # Technical specifications, user manuals, API reference
```

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
