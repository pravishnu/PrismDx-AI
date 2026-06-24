# Lifestyle Disease Predictor (BioPredict) — Technical & Clinical Documentation

Welcome to the comprehensive, official system documentation for the **Lifestyle Disease Predictor** (clinical prototype **BioPredict**). This document outlines the complete system design, architectural stack, operational manuals, questionnaire datasets, and step-by-step production guides for deploying to **Render**.

---

## Table of Contents
1. [Project Overview & Title](#1-project-overview--title)
2. [Clinical Questionnaire Index (25 Standards)](#2-clinical-questionnaire-index-25-standards)
3. [System Architecture & Stack](#3-system-architecture--stack)
4. [User Manual & Portal Workflows](#4-user-manual--portal-workflows)
   - [Student & Researcher Participant Flow](#student--researcher-participant-flow)
   - [Clinician & Doctor Dashboard Portal](#clinician--doctor-dashboard-portal)
   - [Direct WhatsApp Integration Pipeline](#direct-whatsapp-integration-pipeline)
   - [Clinical Export Framework](#clinical-export-framework)
5. [Step-by-Step Render Deployment Guide](#5-step-by-step-render-deployment-guide)
   - [Prerequisites](#prerequisites)
   - [Deployment Options (GitHub vs. Manual Zip)](#deployment-options)
   - [Render Service Configurations](#render-service-configurations)
   - [Resolving the "Not Found / 404" React Routing Pitfall](#resolving-the-not-found--404-react-routing-pitfall)
6. [Required Environment Variables & API Keys](#6-required-environment-variables--api-keys)

---

## 1. Project Overview & Title

*   **Project Name:** Lifestyle Disease Predictor
*   **Scientific Name:** BioPredict Clinical Risk Assessment & Data Exchange Portal
*   **Purpose:** A modern, clinical-grade predictive platform designed to monitor, track, and score lifestyle-induced chronic conditions. It evaluates physical activity, nutrition habits, sleep hygiene, circadian consistency, and stress distress indices using **25 internationally validated medical screening tools** while incorporating a server-side Gemini AI risk-prediction engine and instant WhatsApp-direct clinical sharing vectors.

---

## 2. Clinical Questionnaire Index (25 Standards)

The platform hosts an authoritative repository of **25 validated clinical scales** structured across two progressive sections:

### Section A: Lifestyle, Activity, & Habits
1.  **WHO STEPS NCD Surveillance:** WHO's standard surveillance instrument measuring tobacco consumption, alcohol rates, low portion diets (fruit/vegetable levels), and ancestral cardiovascular conditions.
2.  **IPAQ (International Physical Activity Questionnaire):** Maps active energy consumption (MET minutes/week) categorizing participants into sedentary, moderately active, or highly active.
3.  **Food Frequency Questionnaire (FFQ):** Investigates high-sodium processed foods, inflammatory sugar-sweetened beverages (SSBs), and fast foods.
4.  **Global Physical Activity (GPAQ):** WHO standard evaluating sedentary duration, active transportation, and leisure-time physical habits.
5.  **AUDIT (Alcohol Use Disorders Identification Test):** Determines heavy episodic alcohol consumption patterns and potential dependence risks.
6.  **FTND (Fagerström Test for Nicotine Dependence):** Measures physiological dependence on nicotine through morning smoke frequency and habit intensity.

### Section B: Sleep, Circadian, & Chronotype Markers
7.  **PSQI (Pittsburgh Sleep Quality Index):** The gold standard for measuring sleep efficiency, latency, duration, and disturbances over a 30-day recall period.
8.  **Epworth Sleepiness Scale (ESS):** Evaluates sleep propensity and daytime somnolence tendencies across eight everyday situations.
9.  **Insomnia Severity Index (ISI):** Evaluates subjective insomnia impacts, cognitive worries, and sleep-initiation stressors.
10. **Munich Chronotype Questionnaire (MCTQ):** Contrasts sleep schedules on workdays versus free days to map biological sleep phase boundaries and social jetlag parameters.
11. **Sleep Hygiene Index (SHI):** Formulates behavioral habits (e.g., eating late, caffeine timings) and sleep environment disturbances.
12. **Karolinska Sleepiness Scale (KSS):** A transient, multi-state sleepiness rating capturing real-time circadian fluctuations.

### Section C: Medical Distress & Well-being
13. **PHQ-9 (Patient Health Questionnaire):** Evaluates dynamic, multi-criteria depressive severity mapping corresponding to DSM-5 diagnostics.
14. **GAD-7 (Generalized Anxiety Disorder):** Measures generalized apprehension, worry control, and somatic anxiety symptoms.
15. **Perceived Stress Scale (PSS):** Determines daily stress triggers, loss of personal control, and perceived coping limits.
16. **DASS-21 (Depression, Anxiety, and Stress Scale):** A triple-axis clinical evaluation mapping independent distress pathways.
17. **Beck Depression Inventory (BDI-II):** Captures dynamic self-esteem loops and emotional vulnerabilities.
18. **STAI (State-Trait Anxiety Inventory):** Separates brief situational anxiety (State) from genetic, long-term anxiety patterns (Trait).

### Section D: Comprehensive Quality of Life & Somatosensory Measures
19. **SF-36 Health Survey:** Reviews core domains of physical limitations, pain indices, daily energy, and emotional robustness.
20. **WHOQOL-BREF:** Simplifies physical, psychological, social relationships, and environment parameters into four index domain scores.
21. **Fatigue Severity Scale (FSS):** Evaluates severe fatigue interferences on work, social interactions, and domestic obligations.
22. **Visual Analog Scale for Pain (VAS):** Quantifies pain intensity from no physical discomfort up to unbearable pain limits.
23. **General Health Questionnaire (GHQ-12):** Detects psychological strain, inability to concentrate, and immediate somatic distress.
24. **Kessler Distress Scale (K10):** Measures non-specific mental distress based on anxiety and depressive symptoms over recent weeks.
25. **Hospital Anxiety and Depression Scale (HADS):** Focuses on anxiety and depression indicators, purposefully excluding physical somatoform symptoms for accurate clinical evaluation.

---

## 3. System Architecture & Stack

BioPredict is built on a high-craft, robust **Full-Stack (Vite + Express + TypeScript)** architecture:

*   **Frontend Engine:** Designed using **React 18** and compiled with **Vite**. Micro-interactions and animated card transitions are managed using **`motion`** (imported from `motion/react`).
*   **Design Framework:** Clean, accessible **Tailwind CSS**. Features high-contrast dark and light modes, typography utilizing **Inter** and monospace details.
*   **Visualization Layer:** Interactive radar grids, risk trendlines, and bar charts powered by **Recharts** and **lucide-react** indicators.
*   **Server Engine:** Fast, standalone **Node.js** container layer written in **Express** and driven directly by TypeScript.
*   **Database Schema:** A persistent, transaction-backed, disk-synchronized key-value database schema (`db.json` target), safeguarding participant information, cumulative clinical profiles, assessment records, dynamic lock timers, and live medical threads.

---

## 4. User Manual & Portal Workflows

### Student & Researcher Participant Flow
1.  **Welcome Landing:** Users access study summaries, institutional credentials, and start details.
2.  **Identity Entry:** Fill out standard participant demographic parameters (Name, Age, Gender, Emergency Contact, and Active Present Illnesses).
3.  **Active Questionnaires:** Answer chosen clinical questionnaires. Interactive, fully localized **Gemini Diagnostic Chat Copilots** are embedded directly inside active panels to clarify medical terminology.
4.  **Score Diagnostics:** Immediate feedback displays computed clinical scores against international medical benchmarks.

### Clinician & Doctor Dashboard Portal
1.  **Secure Login:** Doctors log in with secure clinical keys to view the collective patient database.
2.  **Cohort Directory:** A secure list displaying participant names, background illnesses, calculated risk predictions, and recent assessment dates.
3.  **Detailed Diagnostic View:** View radar chart overlays and risk profiles by clicking on any participant record.
4.  **Personalized Demographics Adjustment:** Doctors can modify a participant's emergency contacts, illnesses, stressors, and therapeutic guidance directly while locking core demographic variables for database integrity.
5.  **Secure Observational Notes (NEW):** Doctors can securely append, edit, and store real-time clinician observation notes directly onto individual assessment records inside the AI Analysis Deck. Patients can securely see these notes in their personal Dashboard as locked, officially verified medical guidance.

### Direct WhatsApp Integration Pipeline
*   **Assessment Report Sharing:** Generates a professional dynamic clinical snapshot (including Patient Name, Risk Profile, primary warnings, and summary). Users or doctors can instantly click **"Share with Doctor (WhatsApp)"** to auto-compose and launch a WhatsApp thread targeting Dr. Sophia Reed (`+91 7416364981`).
*   **Instant Chat Link:** The "Enquiry Message Chatbot" includes an immediate WhatsApp button for students to launch instant clinical questions to the coordinators.

### Clinical Export Framework
Admins can download the entire study cohort with a single click:
*   **CSV Exports:** Generates fully standard, spreadsheet-compliant comma-separated files mapping scores, answers, and indicators.
*   **XML Science Datasets:** Produces schema-compliant scientific datasets featuring complete responses, sub-questionnaire scores, and calculated categories for processing in biological programs.

---

## 5. Step-by-Step Render Deployment Guide

Follow these steps to deploy **Lifestyle Disease Predictor** permanently on Render's Web Services.

### Prerequisites
*   A free or paid **Render Platform Account** ([render.com](https://render.com)).
*   Your application code uploaded to a Git repository (GitHub or GitLab) or prepared as a `.zip` export.

---

### Deployment Options

#### Option A: Connected GitHub Deployment (Recommended)
This approach triggers automatic rebuilds and deployments every time you push changes to your GitHub repository.
1.  Connect your GitHub account inside the Render dashboard.
2.  Click **"New +"** and choose **"Web Service"**.
3.  Select your repository under the **"Connect a repository"** list.

#### Option B: Drag-and-Drop ZIP Deployment
If you prefer not to connect to GitHub, you can upload the folder directly using Render's manual triggers:
1.  Compress your project files (excluding `node_modules` and any build files like `dist`).
2.  In Render, create a new Web Service and select the manual file upload option.

---

### Render Service Configurations

Use these precise configuration parameters in Render to ensure your service compiles and starts successfully:

| Configuration Field | Recommended Production Value |
| :--- | :--- |
| **Language** | `Node` |
| **Environment** | `Node` |
| **Region** | Choose the region closest to your main user base |
| **Branch** | `main` (or your active default branch) |
| **Root Directory** | Leave blank (root `.`) |
| **Build Command** | `npm run build` |
| **Start Command** | `npm run start` |
| **Plan Type** | Free or Starter |

> **Note on Build Mechanics:** Under our production compilation architecture, `npm run build` compiles all frontend assets into static files inside the `dist` directory, and bundles the server-side TypeScript code using `esbuild` into `dist/server.cjs`. This handles all TypeScript compilation beforehand, preventing runtime errors.

---

### Resolving the "Not Found / 404" React Routing Pitfall

**The Issue:** On standard single-page applications, reloading pages or navigating to deep URLs directly causes the web server to throw a "Not Found" error because it looks for static files that don't exist on disk.

**The Solution:** BioPredict includes built-in fallbacks inside `server.ts` to solve this cleanly. When running in production (`NODE_ENV=production`), the Express server intercepts all incoming requests and routes them back to the compiled React single-page app (`dist/index.html`), allowing React Router to handle page routing dynamically.

Make sure you set the **`NODE_ENV`** environment variable! (See details below).

---

## 6. Required Environment Variables & API Keys

Before starting your Render application, click the **"Environment"** tab on your Render dashboard and register these variables.

### How Many API Keys do I need?
You need **1 Primary API Key** for full capabilities.

1.  **`GEMINI_API_KEY` (Required for AI features):**
    *   **Role:** Powers clinical diagnostic summaries, risk assessments, and embedded copilot assistants.
    *   **How to obtain:** Visit [Google AI Studio](https://aistudio.google.com/) and click **"Get API key"**.
    *   **Fallback Behavior:** If not provided, BioPredict will automatically fallback to secure, pre-computed diagnostic assessments and structured copilot suggestions to ensure the app continues to run smoothly.

2.  **`NODE_ENV` (Required for production routing):**
    *   **Key Name:** `NODE_ENV`
    *   **Value:** `production`
    *   **Role:** Instructs the application to compile the static folder and use standard, secure routing rules instead of the development server.

3.  **`PORT` (Optimized fallback):**
    *   **Key Name:** `PORT`
    *   **Value:** `10000` (or leave blank)
    *   **Role:** Render automatically sets a dynamic port environment variable, which BioPredict reads to direct and bind the Express engine to the assigned port.

---

*Compiled under Institutional Data Exchange Protocols & WHO STEPS guidelines.*
