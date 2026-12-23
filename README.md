# CoApexAI — Unified Institutional Automation Platform

A modern, full-stack educational technology management platform built for institutional automation, student tracking, and live RFID gate attendance.

## Key Architecture & Features

- **Dual-Gate Authentication**:
  - **Student Portal**: Student ID / Email + Password (Self-registration strictly restricted).
  - **Mentor & Staff Portal**: Single access door for Teachers, Principals, and System Administrators with dynamic role routing.
- **Strict Role Isolation**:
  - **Teachers**: Scoped strictly to their assigned class and section. Ability to enroll new students and dispatch credentials to parents via WhatsApp with a single click.
  - **Principals**: Complete school-wide oversight across all grades and teaching faculty.
  - **Master Admin / Employees**: Multi-school partner directory, CoRFID hardware deployment pipeline, and corporate operations.
- **Visual Design**: Sleek corporate SaaS aesthetics matching the official CoApexAI electric blue brand identity.

## Getting Started Locally

```bash
# Navigate to project folder
cd edtech

# Install dependencies (already completed)
npm install

# Run the local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Test / Demo Login Profiles

Use the quick-fill buttons on the login screen or test with:

| Portal Door | Role | Identifier | Password | Access Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Student Portal** | Student | `STU-101` | `student123` | Class 10 Student Dashboard |
| **Mentor & Staff** | Teacher | `TCH-101` | `mentor123` | Class 9-A Management & Student Enrollment |
| **Mentor & Staff** | Principal | `principal@school.edu` | `mentor123` | School-Wide (All Classes & Teachers) |
| **Mentor & Staff** | Master Admin | `admin@coapexai.com` | `admin123` | Enterprise Command & Multi-School |

## Deploying to GitHub and Vercel

```bash
# 1. Initialize Git repository
git init
git add .
git commit -m "feat: CoApexAI unified full-stack platform"

# 2. Push to your GitHub repository
git remote add origin https://github.com/YOUR_USERNAME/edtech.git
git branch -M main
git push -u origin main

# 3. Deploy to Vercel
# Import your repository at https://vercel.com/new and click Deploy!
```
