import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { UserRole, DatabaseSchema, AssessmentRecord, AIPrediction } from "./src/types";

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: "10mb" }));

// Persistent File-Based DB Path
const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Dynamic Lazy Initialization for Gemini
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    return null;
  }
  return new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Initial clinical database seed
const INITIAL_DB: DatabaseSchema = {
  users: {
    "admin-root": {
      id: "admin-root",
      firstName: "Admin",
      lastName: "Principal",
      email: "admin@research.org",
      role: UserRole.ADMIN,
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
    "doctor-sophia": {
      id: "doctor-sophia",
      firstName: "Dr. Sophia",
      lastName: "Reed",
      email: "doctor@research.org",
      role: UserRole.DOCTOR,
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    },
    "student-vijay": {
      id: "student-vijay",
      firstName: "Vijay",
      lastName: "Anand",
      email: "vijay@test.com",
      role: UserRole.STUDENT,
      createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
    },
    "student-priya": {
      id: "student-priya",
      firstName: "Priya",
      lastName: "Sharma",
      email: "priya@gmail.com",
      role: UserRole.STUDENT,
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    }
  },
  personalDetails: {
    "student-vijay": {
      userId: "student-vijay",
      name: "Vijay Anand",
      age: 22,
      gender: "Male",
      presentIllness: "Chronic fatigue, mild evening headaches",
      pastIllness: "Seasonal asthma",
      otherIssues: "High desk screen-time (studies 10 hours/day)",
      contactNumber: "+91-9876543210",
      updatedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
    },
    "student-priya": {
      userId: "student-priya",
      name: "Priya Sharma",
      age: 20,
      gender: "Female",
      presentIllness: "Mild sleep onset anxiety",
      pastIllness: "None",
      otherIssues: "Irregular dietary routines",
      contactNumber: "+91-8765432109",
      updatedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    }
  },
  assessmentRecords: [
    // VIJAY RECORD 1 (15 Days Ago)
    {
      id: "rec-vijay-1",
      userId: "student-vijay",
      section: 1,
      createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
      responses: {
        steps: {
          questionnaireId: "steps",
          answers: { steps_1: 4, steps_2: 4, steps_3: 3, steps_4: 4 }, // High tobacco, bad diet, processed food, high family risk
          score: 15,
          maxScore: 16,
          interpretation: "High Risk NCD parameters detected",
          submittedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        },
        ipaq: {
          questionnaireId: "ipaq",
          answers: { ipaq_1: 4, ipaq_2: 4, ipaq_3: 4 }, // No activity, highly sedentary, no walking
          score: 12,
          maxScore: 12,
          interpretation: "Severe Sedentary Behavior",
          submittedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        },
        psqi: {
          questionnaireId: "psqi",
          answers: { psqi_1: 3, psqi_2: 3, psqi_3: 3 }, // Bad quality, slow onset, <5 hours sleep
          score: 9,
          maxScore: 9,
          interpretation: "Severe Schlafstörung / Pathology Risk",
          submittedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        },
        phq9: {
          questionnaireId: "phq9",
          answers: { phq9_1: 2, phq9_2: 2, phq9_3: 3, phq9_4: 3 }, // Moderately severe distress
          score: 10,
          maxScore: 12,
          interpretation: "Moderate Depression Risk",
          submittedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(),
        }
      },
      aiPrediction: {
        riskLevel: "High",
        primaryRisks: ["Cardiovascular strain", "NCD Pre-Hypertension", "Severe Sleep Deprivation", "Somatic Fatigue Syndromes"],
        alertMessage: "HIGH RISK WARNING: Combined sedentary profile and intense sleep deprivation increase metabolic load. Early clinical pre-states likely.",
        systemAnalyses: [
          { system: "Cardiorespiratory System", details: "Potential strain due to zero physical exercise and daily heavy tobacco use.", status: "Critical" },
          { system: "Circadian Rhythm", details: "Average night sleep <5 hours. High risk of clinical sleep apnea and social jetlag.", status: "Critical" },
          { system: "Metabolic Status", details: "Diet loaded with sodium and zero daily fruit servings. Risk of early insulin resistance.", status: "At Risk" },
          { system: "Mental Harmony", details: "Anxious and depressive traits (PHQ-9 = 10) requiring guided relaxation and counselor help.", status: "At Risk" }
        ],
        recommendations: [
          "Urgent lifestyle modifications: halt all immediate smoking and replace with nicotine replacement therapy.",
          "Target at least 150 minutes/week of light, consistent walking (IPAQ optimization).",
          "Ensure screen curfew starts 90 minutes prior to bedtime to boost PSQI latency scores.",
          "Clinical consultation recommended to inspect basic lipid profiles and glycated hemoglobin (HbA1c)."
        ],
        summary: "Primary assessment reveals significant sedentary markers combined with high sodium and tobacco use. These factors amplify overall cardiovascular risk.",
        generatedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
      }
    },
    // VIJAY RECORD 2 (Today - improved conditions following therapy/advice)
    {
      id: "rec-vijay-2",
      userId: "student-vijay",
      section: 1,
      createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      responses: {
        steps: {
          questionnaireId: "steps",
          answers: { steps_1: 2, steps_2: 1, steps_3: 2, steps_4: 4 }, // Reduced tobacco, improved fruits, moderate salt
          score: 9,
          maxScore: 16,
          interpretation: "Moderate NCD Risk Indicators",
          submittedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        },
        ipaq: {
          questionnaireId: "ipaq",
          answers: { ipaq_1: 1, ipaq_2: 1, ipaq_3: 0 }, // Highly active walking, minimal desk sit
          score: 2,
          maxScore: 12,
          interpretation: "Active / Healthy IPAQ scoring",
          submittedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        },
        psqi: {
          questionnaireId: "psqi",
          answers: { psqi_1: 1, psqi_2: 1, psqi_3: 0 }, // Sleep is good, hours > 7
          score: 2,
          maxScore: 9,
          interpretation: "Good Sleep Quality index",
          submittedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        },
        phq9: {
          questionnaireId: "phq9",
          answers: { phq9_1: 1, phq9_2: 1, phq9_3: 1, phq9_4: 1 }, // Low distress
          score: 4,
          maxScore: 12,
          interpretation: "Minimal/Normal Distress index",
          submittedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        }
      },
      aiPrediction: {
        riskLevel: "Moderate",
        primaryRisks: ["Residual vascular risk", "Hereditary risk loading"],
        alertMessage: "MODERATE ALERT: Substantial clinical progression recorded from last 15 days. Active physical scores protect metabolic systems.",
        systemAnalyses: [
          { system: "Cardiorespiratory System", details: "Excellent evolution on physical activity. Residual cardiovascular risk stems from previous habits.", status: "At Risk" },
          { system: "Circadian Rhythm", details: "Sleep duration restored to >7 hours. Normal neural recuperation active.", status: "Healthy" },
          { system: "Metabolic Status", details: "Improved whole fruit consumption. Sodium intake remains moderately high.", status: "Healthy" },
          { system: "Mental Harmony", details: "PHQ-9 score down from 10 to 4. Drastic reductions in cognitive anxiety levels.", status: "Healthy" }
        ],
        recommendations: [
          "Maintain current high physical activity rate (IPAQ active state).",
          "Further reduce sodium bounds to prevent arterial hardening.",
          "Keep screening lipid markers on regular clinical cycles.",
          "Adhere to active stress coping exercises twice weekly."
        ],
        summary: "Excellent lifestyle evolution. Major physical targets achieved with stable psychological profiles. Family history is current primary threat factor.",
        generatedAt: new Date(Date.now() - 5 * 60 * 1000).toISOString()
      }
    }
  ],
  enquiryThreads: {
    "student-vijay": {
      id: "student-vijay",
      studentName: "Vijay Anand",
      studentEmail: "vijay@test.com",
      lastUpdated: new Date().toISOString(),
      messages: [
        {
          id: "m1",
          senderId: "student-vijay",
          senderName: "Vijay Anand",
          text: "Hello, I wanted to ask about the locks. Does the WHO STEPS really lock for 30 days?",
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        },
        {
          id: "m2",
          senderId: "doctor-sophia",
          senderName: "Dr. Sophia Reed",
          text: "Yes, Vijay! Lifestyle assessment standards like WHO STEPS monitor chronic developments. Submitting them more than once a month interferes with epidemiological research consistency.",
          timestamp: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString(),
          isAdminOrDoctorAnswer: true,
        },
        {
          id: "m3",
          senderId: "student-vijay",
          senderName: "Vijay Anand",
          text: "Ah, makes total sense. I will focus on the recommendations. Thank you doctor!",
          timestamp: new Date().toISOString(),
        }
      ]
    }
  }
};

// Database state
let db: DatabaseSchema = { ...INITIAL_DB };

// Load database from file system
function loadDB() {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const content = fs.readFileSync(DB_FILE, "utf-8");
      db = JSON.parse(content);
    } else {
      saveDB();
    }
  } catch (err) {
    console.error("Failed to load local file database. Using fallback.", err);
  }
}

// Save database to file system
function saveDB() {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write to file database.", err);
  }
}

// Bootstrap database
loadDB();

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// 1. JWT-like Secure Token Signer and Verifier for Research Security
import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "biopredict_secure_quantum_key_2026";

function generateSecureToken(userId: string, role: string, email: string): string {
  const payload = JSON.stringify({ userId, role, email, exp: Date.now() + 12 * 60 * 60 * 1000 });
  const base64Payload = Buffer.from(payload).toString("base64");
  const signature = crypto.createHmac("sha256", JWT_SECRET).update(base64Payload).digest("hex");
  return `${base64Payload}.${signature}`;
}

interface DecodedToken {
  userId: string;
  role: string;
  email: string;
  exp: number;
}

function verifyToken(token: string | undefined): DecodedToken | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [base64Payload, signature] = parts;
  const expectedSignature = crypto.createHmac("sha256", JWT_SECRET).update(base64Payload).digest("hex");
  if (signature !== expectedSignature) return null;
  
  try {
    const payload = JSON.parse(Buffer.from(base64Payload, "base64").toString("utf-8"));
    if (Date.now() > payload.exp) {
      return null; // Token expired
    }
    return payload;
  } catch (err) {
    return null;
  }
}

const authenticateToken = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.toString().startsWith("Bearer ") ? authHeader.toString().slice(7) : undefined;
  
  if (!token) {
    return res.status(401).json({ error: "Access Denied: Missing cryptographic session token. Access portal is restricted." });
  }
  
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: "Access Denied: Cryptographic token is invalid or expired." });
  }
  
  (req as any).user = decoded;
  next();
};

// 1. Authentication Endpoints
app.post("/api/auth/register", (req, res) => {
  const { firstName, lastName, email, role } = req.body;

  if (!firstName || !lastName || !email || !role) {
    return res.status(400).json({ error: "Missing registration attributes" });
  }

  const existing = Object.values(db.users).find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    const token = generateSecureToken(existing.id, existing.role, existing.email);
    return res.status(200).json({ user: existing, token, message: "User logged in successfully" });
  }

  const newId = `user_${Date.now()}`;
  const newUser = {
    id: newId,
    firstName,
    lastName,
    email: email.toLowerCase(),
    role: role as UserRole,
    createdAt: new Date().toISOString(),
  };

  db.users[newId] = newUser;
  saveDB();

  const token = generateSecureToken(newId, newUser.role, newUser.email);
  res.status(201).json({ user: newUser, token, message: "Registered successfully" });
});

app.post("/api/auth/login", (req, res) => {
  const { email, password, mfaToken, role } = req.body;

  if (!email) {
    return res.status(400).json({ error: "Email or ID is required" });
  }

  const normalizedEmail = email.trim().toLowerCase();

  // 1. Enforce rigorous Role-Based Access Control credential checks
  if (role === UserRole.ADMIN) {
    if (normalizedEmail !== "admin@research.org") {
      return res.status(401).json({ error: "Administrative login failed: Unauthorized email identifier." });
    }
    if (password !== "CRI-Admin#2026") {
      return res.status(401).json({ error: "Administrative login failed: Incorrect secure password." });
    }
    if (mfaToken !== "123456") {
      return res.status(401).json({ error: "Administrative login failed: Invalid secure verification code (MFA token)." });
    }
  } else if (role === UserRole.DOCTOR) {
    if (normalizedEmail !== "doctor@research.org") {
      return res.status(401).json({ error: "Clinical login failed: Unauthorized clinician email identifier." });
    }
    if (password !== "CRI-Doctor#2026") {
      return res.status(401).json({ error: "Clinical login failed: Incorrect secure clinician password." });
    }
  } else {
    // Student login checks
    if (password && password !== "CRI-Student#2026") {
      return res.status(401).json({ error: "Student login failed: Incorrect password." });
    }
  }

  // 2. Resolve user record in DB
  const user = Object.values(db.users).find(u => u.email.toLowerCase() === normalizedEmail);
  if (!user) {
    return res.status(404).json({ error: "User profile not found. Please register." });
  }

  // 3. Prevent role privilege mismatch bypass
  if (role && user.role !== role) {
    return res.status(403).json({ error: `Access Denied: Your account role does not match the requested role portal.` });
  }

  const token = generateSecureToken(user.id, user.role, user.email);
  res.json({ user, token });
});

app.get("/api/auth/guest-token/:guestId", (req, res) => {
  const { guestId } = req.params;
  const token = generateSecureToken(guestId, UserRole.STUDENT, "guest@biopredict.local");
  res.json({ token });
});

// 2. Personal Details Collection
app.get("/api/student/personal-details/:userId", authenticateToken, (req, res) => {
  const requester = (req as any).user;
  if (requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR && requester.userId !== req.params.userId) {
    return res.status(403).json({ error: "Access Denied: You are not authorized to view this participant's private records." });
  }
  const details = db.personalDetails[req.params.userId];
  if (!details) {
    return res.status(404).json({ error: "Personal details not filled yet" });
  }
  res.json({ details });
});

app.post("/api/student/personal-details", authenticateToken, (req, res) => {
  const { userId, name, age, gender, presentIllness, pastIllness, otherIssues, contactNumber } = req.body;
  const requester = (req as any).user;

  if (requester.userId !== userId) {
    return res.status(403).json({ error: "Access Denied: Cannot modify records of another participant." });
  }

  if (!userId || !name || !age || !gender || !contactNumber) {
    return res.status(400).json({ error: "Missing mandatory profile fields" });
  }

  const details = {
    userId,
    name,
    age: Number(age),
    gender,
    presentIllness: presentIllness || "None",
    pastIllness: pastIllness || "None",
    otherIssues: otherIssues || "None",
    contactNumber,
    photoUrl: req.body.photoUrl || "",
    updatedAt: new Date().toISOString(),
  };

  db.personalDetails[userId] = details;
  saveDB();

  res.json({ details, message: "Profile registered successfully" });
});

// 3. Edit student details (Doctor or Admin)
app.post("/api/assessment/edit-student-details", authenticateToken, (req, res) => {
  const requester = (req as any).user;
  if (requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR) {
    return res.status(403).json({ error: "Access Denied: Restricted to clinical and administrative personnel." });
  }
  const { studentId, data } = req.body;
  const editorRole = requester.role;

  if (!studentId || !editorRole) {
    return res.status(400).json({ error: "Missing required editing params" });
  }

  const studentDetails = db.personalDetails[studentId];
  if (!studentDetails) {
    return res.status(404).json({ error: "Student profile not found" });
  }

  if (editorRole === UserRole.ADMIN) {
    db.personalDetails[studentId] = {
      ...studentDetails,
      ...data,
      updatedAt: new Date().toISOString(),
    };
  } else if (editorRole === UserRole.DOCTOR) {
    db.personalDetails[studentId] = {
      ...studentDetails,
      presentIllness: data.presentIllness ?? studentDetails.presentIllness,
      pastIllness: data.pastIllness ?? studentDetails.pastIllness,
      otherIssues: data.otherIssues ?? studentDetails.otherIssues,
      contactNumber: data.contactNumber ?? studentDetails.contactNumber,
      updatedAt: new Date().toISOString(),
    };
  }

  saveDB();
  res.json({ details: db.personalDetails[studentId], message: "Student records modified successfully" });
});

// 4. Assessment endpoints
app.get("/api/assessment/get-all", authenticateToken, (req, res) => {
  const requester = (req as any).user;
  const { userId, role } = req.query;

  if (role === "admin" || role === "doctor" || requester.role === UserRole.ADMIN || requester.role === UserRole.DOCTOR) {
    if (requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR) {
      return res.status(403).json({ error: "Access Denied: Insufficient authorization." });
    }
    return res.json({
      records: db.assessmentRecords,
      personalDetails: db.personalDetails,
      users: db.users
    });
  }

  if (userId) {
    if (requester.userId !== userId) {
      return res.status(403).json({ error: "Access Denied: You cannot view foreign assessment sessions." });
    }
    const records = db.assessmentRecords.filter(r => r.userId === userId);
    return res.json({
      records,
      personalDetails: db.personalDetails[userId as string] || null
    });
  }

  res.status(400).json({ error: "UserId context or Privileged credentials are required" });
});

// 4b. Add or append notes/observations to a specific patient's assessment record (Doctor or Admin)
app.post("/api/assessment/add-notes", authenticateToken, (req, res) => {
  const requester = (req as any).user;
  if (requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR) {
    return res.status(403).json({ error: "Access Denied: Restricted to licensed clinical and administrative advisors." });
  }

  const { recordId, doctorNotes } = req.body;
  if (!recordId) {
    return res.status(400).json({ error: "Missing required parameter recordId." });
  }

  const record = db.assessmentRecords.find(r => r.id === recordId);
  if (!record) {
    return res.status(404).json({ error: "Selected assessment record was not found in the database." });
  }

  record.doctorNotes = doctorNotes || "";
  saveDB();

  res.json({ message: "Clinical observations appended and stored securely.", record });
});

// Deterministic fallback clinical prediction engine focusing on all 4 questionnaire sections with genuine medical lifestyle recommendations
function runDeterministicClinicalEngine(
  age: number,
  gender: string,
  presentIllness: string,
  responses: Record<string, any>
): AIPrediction {
  const primaryRisks: string[] = [];
  const systemAnalyses: { system: string; details: string; status: "Healthy" | "At Risk" | "Critical" }[] = [];
  const recommendations: string[] = [];
  
  // Custom evaluator helper
  const evalQuiz = (qId: string) => {
    if (!responses[qId]) return null;
    const { score, maxScore } = responses[qId];
    return maxScore > 0 ? score / maxScore : 0;
  };
  
  // --- Section 1: Lifestyle / Cardiorespiratory / Metabolic (steps, gpaq, ffq, audit, ftnd) ---
  const stepsRatio = evalQuiz("steps");
  const gpaqRatio = evalQuiz("gpaq");
  const ffqRatio = evalQuiz("ffq");
  const auditRatio = evalQuiz("audit");
  const ftndRatio = evalQuiz("ftnd");
  
  let metabolicCritical = false;
  let metabolicDetails: string[] = [];
  
  if (stepsRatio !== null) {
    if (stepsRatio >= 0.7) {
      metabolicCritical = true;
      metabolicDetails.push("High tobacco/sodium intake, bad diet ratio (WHO STEPS Criteria).");
      primaryRisks.push("Cardiovascular Endothelial Hardening", "Essential Hypertension Pre-state");
      recommendations.push("Initiate prompt clinical counseling for complete tobacco cessation.");
      recommendations.push("Decrease sodium consumption to under 1,500mg/day and add 4+ fresh clinical fruit portions.");
    } else if (stepsRatio >= 0.4) {
      metabolicDetails.push("Moderate sodium exposure and sub-optimal intake of whole fruits.");
      recommendations.push("Enhance daily organic fruit portions and manage sodium dietary fractions.");
    }
  }
  if (auditRatio !== null) {
    if (auditRatio >= 0.6) {
      metabolicCritical = true;
      metabolicDetails.push("Elevated AUDIT alcohol consumption score indicates risk of fatty liver changes.");
      primaryRisks.push("Alcoholic Metabolic Dysfunction", "Hepatic Steatosis Risk");
      recommendations.push("Reduce weekly alcohol servings; monitor transaminase liver enzymes (ALT/AST).");
    }
  }
  if (ftndRatio !== null) {
    if (ftndRatio >= 0.5) {
      metabolicCritical = true;
      metabolicDetails.push("Significant FTND nicotine dependence index detected.");
      primaryRisks.push("Ischemic Coronary Disease Pathway");
      recommendations.push("Consider clinical Nicotine Replacement Therapy (NRT) to control sympathetic spikes.");
    }
  }
  if (gpaqRatio !== null && gpaqRatio >= 0.6) {
    metabolicCritical = true;
    metabolicDetails.push("High occupational sedentary profile (GPAQ sitting hours > 8 hrs).");
    primaryRisks.push("Metabolic Insulin Resistance Syndrome");
    recommendations.push("Implement active ergonomic desk standing protocols and walking meetings.");
  }
  if (ffqRatio !== null && ffqRatio >= 0.6) {
    metabolicDetails.push("High processed carbohydrates and high trans-fat intake identified on FFQ scale.");
    recommendations.push("Pivot nutrition structure toward complex fibers, rich lipids (olive oil), and whole legumes.");
  }
  
  if (metabolicDetails.length > 0) {
    systemAnalyses.push({
      system: "Cardiorespiratory System",
      details: metabolicDetails.join(" "),
      status: metabolicCritical ? "Critical" : "At Risk"
    });
  } else {
    systemAnalyses.push({
      system: "Cardiorespiratory System",
      details: "Nutritional, circulatory, and cardiovascular indices present normal parameters.",
      status: "Healthy"
    });
  }
  
  // --- Section 2: Physical Mobility & Functional Capacity (ipaq, fss) ---
  const ipaqRatio = evalQuiz("ipaq");
  const fssRatio = evalQuiz("fss");
  
  let physicalCritical = false;
  let physicalDetails: string[] = [];
  
  if (ipaqRatio !== null) {
    if (ipaqRatio >= 0.7) {
      physicalCritical = true;
      physicalDetails.push("Highly sedentary profile with zero weekly moderate/vigorous exercise steps.");
      primaryRisks.push("Peripheral Musculoskeletal Sarcopenia", "Deep Venous Congestion");
      recommendations.push("Integrate at least 150 minutes of structured aerobic exercises weekly.");
    } else if (ipaqRatio >= 0.4) {
      physicalDetails.push("Mild-to-moderate physical inactivity; long desk hours without walking.");
      recommendations.push("Incorporate daily dynamic walking intervals (30 mins minimum).");
    }
  }
  if (fssRatio !== null && fssRatio >= 0.6) {
    physicalCritical = true;
    physicalDetails.push("Elevated Fatigue Severity Scale values indicate significant peripheral asthenia.");
    recommendations.push("Monitor clinical metabolic markers for mitochondrial/thyroid fatigue profiles.");
  }
  
  if (physicalDetails.length > 0) {
    systemAnalyses.push({
      system: "Vascular Status & Mobility",
      details: physicalDetails.join(" "),
      status: physicalCritical ? "Critical" : "At Risk"
    });
  } else {
    systemAnalyses.push({
      system: "Vascular Status & Mobility",
      details: "Adequate physical exertion, regular walking, and normal muscle tone reported.",
      status: "Healthy"
    });
  }
  
  // --- Section 3: Circadian Sleep Quality (psqi, ess, isi, mctq, shi, kss) ---
  const psqiRatio = evalQuiz("psqi");
  const essRatio = evalQuiz("ess");
  const isiRatio = evalQuiz("isi");
  const mctqRatio = evalQuiz("mctq");
  
  let sleepCritical = false;
  let sleepDetails: string[] = [];
  
  if (psqiRatio !== null) {
    if (psqiRatio >= 0.7) {
      sleepCritical = true;
      sleepDetails.push("Severe sleep duration deficit (<5 hours) and high onset latency (PSQI Pathology).");
      primaryRisks.push("Severe Circadian Dysrhythmia", "Sympathetic Autonomic Overdrive");
      recommendations.push("Adopt a strict screen curfew starting 90 minutes before scheduled bedtime.");
      recommendations.push("Limit nighttime caffeine and ensure complete pitch-dark sleep hygiene standard.");
    } else if (psqiRatio >= 0.4) {
      sleepDetails.push("Sub-optimal sleeping quality. Latency exceeds 30 minutes frequently.");
      recommendations.push("Anchor waking times evenly across weekends and study days.");
    }
  }
  if (essRatio !== null && essRatio >= 0.6) {
    sleepCritical = true;
    sleepDetails.push("Excessive physical daytime sleepiness (Epworth Sleepiness Scale) detected.");
    primaryRisks.push("Obstructive Sleep Apnea risk profile");
    recommendations.push("Seek specialist sleep study screening (Polysomnography) for obstructive issues.");
  }
  if (isiRatio !== null && isiRatio >= 0.6) {
    sleepDetails.push("Insolent insomnia triggers detected with significant waking worries.");
    recommendations.push("Implement brief cognitive behavioral therapy for insomnia (CBT-I) exercises.");
  }
  
  if (sleepDetails.length > 0) {
    systemAnalyses.push({
      system: "Circadian Sleep Rhythm",
      details: sleepDetails.join(" "),
      status: sleepCritical ? "Critical" : "At Risk"
    });
  } else {
    systemAnalyses.push({
      system: "Circadian Sleep Rhythm",
      details: "Restorative sleeping cycles, normal latency, and minimal daytime fatigue logged.",
      status: "Healthy"
    });
  }
  
  // --- Section 4: Cognitive & Emotional Harmony (phq9, gad7, pss, dass21, bdiii, stai) ---
  const phq9Ratio = evalQuiz("phq9");
  const gad7Ratio = evalQuiz("gad7");
  const pssRatio = evalQuiz("pss");
  const dassRatio = evalQuiz("dass21");
  
  let psychologicalCritical = false;
  let psychologicalDetails: string[] = [];
  
  if (phq9Ratio !== null) {
    if (phq9Ratio >= 0.7) {
      psychologicalCritical = true;
      psychologicalDetails.push("Critical PHQ-9 score indicators. Somatic or severe mood strain registered.");
      primaryRisks.push("Severe Depressive Episode Risk", "Burnout Syndrome with Somatic Deficits");
      recommendations.push("Initiate direct, face-to-face consultation with a certified institutional counsellor.");
    } else if (phq9Ratio >= 0.4) {
      psychologicalDetails.push("Moderate depressive symptoms or situational academic distress.");
      recommendations.push("Incorporate guided somatic breathing and mindfulness sequences twice daily.");
    }
  }
  if (gad7Ratio !== null && gad7Ratio >= 0.6) {
    psychologicalDetails.push("Elucidated generalized anxiety scores (GAD-7) indicating nervous stress loads.");
    recommendations.push("Engage in regular somatic relaxation and high-tempo cardio intervals to release stress.");
  }
  if (pssRatio !== null && pssRatio >= 0.6) {
    psychologicalDetails.push("High perceived stress ratings. Overloaded clinical appraisal.");
  }
  if (dassRatio !== null && dassRatio >= 0.6) {
    psychologicalCritical = true;
    psychologicalDetails.push("Substantial emotional tension, anxiety, and mild dysphoria (DASS-21).");
  }
  
  // Yoga & Physiotherapy Recommendations (Ayurveda, Naturopathy, Physiotherapy based on active conditions)
  if (physicalCritical || metabolicCritical) {
    recommendations.push("Ayurvedic & Yoga Rec: Implement daily Surya Namaskara (12 counts) and Kapalabhati Pranayama to boost metabolic fire (Agni).");
    recommendations.push("Physiotherapy Rec: Adopt thoracic extension stretches and active core bracing to neutralize continuous sitting strain.");
  }
  if (sleepCritical || psychologicalCritical) {
    recommendations.push("Ayurvedic & Yoga Rec: Integrate Nadi Shodhana (channel balancing breath) and Shavasana before sleeping.");
    recommendations.push("Naturopathy Rec: Apply a warm foot sole massage with sesame oil (Pada Abhyanga) to calm the nervous wind.");
  }
  
  // Ensure we always have at least 2 genuine recommendations
  if (recommendations.length === 0) {
    recommendations.push("Continue maintaining your balanced, healthy nutrition and sleeping hygiene parameters.");
    recommendations.push("Participate in regular 30-day monitoring cycles to verify steady bio-parameter profiles.");
  }
  
  // Final composite severity scoring
  let riskLevel: AIPrediction["riskLevel"] = "Low";
  let alertMessage = "All clinical indicators are within highly supportive envelopes. Keep up your active lifestyle!";
  
  const totalCriticals = systemAnalyses.filter(s => s.status === "Critical").length;
  const totalAtRisks = systemAnalyses.filter(s => s.status === "At Risk").length;
  
  if (totalCriticals >= 2) {
    riskLevel = "Severe";
    alertMessage = "CRITICAL MULTI-SYSTEM WARNING: Extreme physiological and lifestyle loads detected across vital parameters. Clinical support strongly indicated.";
  } else if (totalCriticals === 1 || totalAtRisks >= 2) {
    riskLevel = "High";
    alertMessage = "HIGH CLINICAL ALERT: Heavy chronic strain. Disordered sleep or cardiorespiratory risks require active intervention.";
  } else if (totalAtRisks === 1) {
    riskLevel = "Moderate";
    alertMessage = "MODERATE REVERSIBILITY NOTICE: Early parameter shifts detected. Minor lifestyle and circadian adjustments can prevent progression.";
  }
  
  const parsedIllness = presentIllness && presentIllness !== "None" ? `influenced by comorbid indicators: "${presentIllness}"` : "following lifestyle assessment";
  
  return {
    riskLevel,
    primaryRisks: primaryRisks.length > 0 ? primaryRisks : ["Minor transient metabolic fatigue"],
    alertMessage,
    systemAnalyses,
    recommendations,
    summary: `Comprehensive clinical lifestyle assessment has evaluated multiple health vectors. Patient exhibits [${riskLevel}] warning profiles ${parsedIllness}. Priority correction metrics have been generated focusing on active circadian restoration, physiotherapy, and Ayurvedic agni-balancing.`,
    generatedAt: new Date().toISOString()
  };
}

// 5. AI Prediction Endpoint (Gemini integrated)
app.post("/api/gemini/predict", async (req, res) => {
  const { userId, responses, section } = req.body;

  if (!userId || !responses) {
    return res.status(400).json({ error: "Missing predictive context parameters" });
  }

  // Get student personal clinical profile to enrich prompt
  const profile = db.personalDetails[userId] || {
    name: "Anonymous User",
    age: 21,
    gender: "Unspecified",
    presentIllness: "None",
    pastIllness: "None",
    otherIssues: "None",
    contactNumber: "Unspecified"
  };

  const formattedResponsesString = Object.entries(responses)
    .map(([key, value]: [string, any]) => {
      const answersStr = Object.entries(value.answers || {})
        .map(([qId, val]) => `${qId}: Rating ${val}`).join(", ");
      return `[${key.toUpperCase()}] Category: ${value.questionnaireId}, Calculated Score: ${value.score}/${value.maxScore}. Answers: {${answersStr}}`;
    })
    .join("\n");

  const gemini = getGeminiClient();

  if (!gemini) {
    // Falls back gracefully
    const fallbackVal = runDeterministicClinicalEngine(profile.age, profile.gender, profile.presentIllness, responses);
    return res.json({ prediction: fallbackVal, configStatus: "simulation" });
  }

  try {
    const prompt = `
      You are a clinical artificial intelligence specialized in epidemiology and predictive lifestyle diagnostics.
      Generate a research-grade, exhaustive clinical prediction analysis for the participant.

      --- PARTICIPANT PROFILE ---
      - Name: ${profile.name}
      - Age: ${profile.age}
      - Gender: ${profile.gender}
      - Present Illness: ${profile.presentIllness}
      - Past Illness: ${profile.pastIllness}
      - Other lifestyle Issues: ${profile.otherIssues}

      --- STANDARDIZED ASSESSMENT RESULTS ---
      ${formattedResponsesString}

      Evaluate cardiorespiratory, physical mobility, circadian/sleep, and cognitive stress axes.
      Generate your response in standard JSON format following this structural schema (Type.OBJECT):
      {
        "riskLevel": "Low" | "Moderate" | "High" | "Severe",
        "primaryRisks": ["string"],
        "alertMessage": "A professional clinical warning message explaining risk triggers",
        "systemAnalyses": [
          { "system": "System Name", "details": "Pathophysiological explanation of score correlation", "status": "Healthy" | "At Risk" | "Critical" }
        ],
        "recommendations": ["Clear clinically-sound intervention directions involving steps, sleep hygiene limits, psychological adjustments"],
        "summary": "An executive research summary of the lifestyle disease prediction indicators"
      }
    `;

    const response = await gemini.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            riskLevel: { type: Type.STRING, enum: ["Low", "Moderate", "High", "Severe"] },
            primaryRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
            alertMessage: { type: Type.STRING },
            systemAnalyses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  system: { type: Type.STRING },
                  details: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ["Healthy", "At Risk", "Critical"] }
                },
                required: ["system", "details", "status"]
              }
            },
            recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            summary: { type: Type.STRING }
          },
          required: ["riskLevel", "primaryRisks", "alertMessage", "systemAnalyses", "recommendations", "summary"]
        }
      }
    });

    const outputText = response.text || "{}";
    const prediction: AIPrediction = JSON.parse(outputText.trim());
    prediction.generatedAt = new Date().toISOString();

    res.json({ prediction, configStatus: "live" });
  } catch (err) {
    console.error("Gemini live prediction failed. Yielding fallback prediction.", err);
    const fallbackVal = runDeterministicClinicalEngine(profile.age, profile.gender, profile.presentIllness, responses);
    res.json({ prediction: fallbackVal, configStatus: "failed" });
  }
});

// 6. Save Assessment and AI Prediction
app.post("/api/assessment/submit", authenticateToken, (req, res) => {
  const { userId, section, responses, aiPrediction } = req.body;
  const requester = (req as any).user;

  if (requester.userId !== userId && requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR) {
    return res.status(403).json({ error: "Access Denied: Cannot submit assessment resources on behalf of another user." });
  }

  if (!userId || !section || !responses) {
    return res.status(400).json({ error: "Missing submission items" });
  }

  const record: AssessmentRecord = {
    id: `rec_${Date.now()}`,
    userId,
    section: Number(section) as 1 | 2,
    responses,
    aiPrediction,
    createdAt: new Date().toISOString(),
  };

  db.assessmentRecords.push(record);
  saveDB();

  res.status(201).json({ record, message: "Assessment record logged successfully" });
});

// 7. AI chatbot copilot inside assessment
app.post("/api/gemini/chatbot", authenticateToken, (req, res) => {
  const { prompt, currentQuestionnaire, contextAnswers } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: "Empty query prompt not accepted" });
  }

  const gemini = getGeminiClient();
  const systemInstruction = `
    You are an expert research clinical research tutor and assistant helping students understand complex lifestyle disease questionnaires.
    Explain complex clinical terminology simply and professionally.
    Available Context:
    - Current Active Questionnaire: ${currentQuestionnaire || "General Screening Tools"}
    - Temporary Answers filled so far: ${JSON.stringify(contextAnswers || {})}
    Support the student with brief, reassuring answers. Keep answers under 120 words.
  `;

  if (!gemini) {
    const mockAns = `[Medical Copilot Context Assistant]: Under standard protocols like the PSQI (Pittsburgh Sleep Quality Index) or DASS-21, these questionnaires are formatted to track physiological circadian consistency or emotional response triggers. Rest assured, all variables are mandatory for clinical research. Please answer precisely. Let me know if you need any specific term definitions!`;
    return res.json({ text: mockAns });
  }

  try {
    gemini.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction
      }
    }).then(response => {
      res.json({ text: response.text || "Consult with a clinical coordinator for precise survey terms." });
    }).catch(err => {
      console.error("Co-pilot chat failed inline", err);
      res.json({ text: "Our AI server is slightly congested, but please consult clinical glossaries. Answer objectively based on your frequency over the last 14 days." });
    });
  } catch (err) {
    console.error("Co-pilot chat failed", err);
    res.json({ text: "Our AI server is slightly congested, but please consult clinical glossaries. Answer objectively based on your frequency over the last 14 days." });
  }
});
// 8. WhatsApp-like Enquiry Message Integration
app.get("/api/enquiry/:studentId", authenticateToken, (req, res) => {
  const requester = (req as any).user;
  if (requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR && requester.userId !== req.params.studentId) {
    return res.status(403).json({ error: "Access Denied: Restrict access to participant's own communication line." });
  }

  let thread = db.enquiryThreads[req.params.studentId];
  if (!thread) {
    const studentNameVal = requester.userId === req.params.studentId ? `${requester.firstName || "Student"} ${requester.lastName || "Participant"}` : "Student Participant";
    const studentFirstName = requester.userId === req.params.studentId ? (requester.firstName || "Participant") : "Participant";
    
    thread = {
      id: req.params.studentId,
      studentName: studentNameVal,
      studentEmail: requester.email || "student@biopredict.local",
      lastUpdated: new Date().toISOString(),
      messages: [
        {
          id: `msg_welcome_${Date.now()}`,
          senderId: "ai-copilot",
          senderName: "AI Study Copilot",
          text: `Hello ${studentFirstName}! Welcome to the Clinical Risk Intelligence Enquiry & doubt-clearance line. I am your automated AI Study Copilot. If you have any clinical, technical, or questionnaire scoring questions, feel free to ask here. I will answer you immediately. Dr. Sophia Reed is also active on this thread to review your longitudinal disease profiles. How can I support your studies today?`,
          timestamp: new Date().toISOString(),
          isAdminOrDoctorAnswer: true
        }
      ]
    };
    db.enquiryThreads[req.params.studentId] = thread;
    saveDB();
  }
  res.json(thread);
});

app.get("/api/enquirymgr/threads", authenticateToken, (req, res) => {
  const requester = (req as any).user;
  if (requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR) {
    return res.status(403).json({ error: "Access Denied: Unapproved portal access." });
  }
  res.json(Object.values(db.enquiryThreads));
});

app.post("/api/enquiry/send", authenticateToken, async (req, res) => {
  const requester = (req as any).user;
  const { studentId, studentName, studentEmail, text, senderId, senderName, isAdminOrDoctor } = req.body;

  if (requester.userId !== senderId && requester.role !== UserRole.ADMIN && requester.role !== UserRole.DOCTOR) {
    return res.status(403).json({ error: "Access Denied: Spoofing messaging entities is forbidden." });
  }

  if (!studentId || !text || !senderId || !senderName) {
    return res.status(400).json({ error: "Missing message payload fields" });
  }

  if (!db.enquiryThreads[studentId]) {
    db.enquiryThreads[studentId] = {
      id: studentId,
      studentName: studentName || "Student Participant",
      studentEmail: studentEmail || "test@test.com",
      lastUpdated: new Date().toISOString(),
      messages: []
    };
  }

  const newMessage = {
    id: `msg_${Date.now()}`,
    senderId,
    senderName,
    text,
    timestamp: new Date().toISOString(),
    isAdminOrDoctorAnswer: !!isAdminOrDoctor
  };

  db.enquiryThreads[studentId].messages.push(newMessage);
  db.enquiryThreads[studentId].lastUpdated = new Date().toISOString();
  saveDB();

  // Automated AI reply for student doubts if not explicitly replied by an admin or doctor
  if (!isAdminOrDoctor) {
    const gemini = getGeminiClient();
    let aiResponseText = "";

    if (gemini) {
      try {
        const threadMessages = db.enquiryThreads[studentId].messages || [];
        const contextHistory = threadMessages
          .slice(-6)
          .map((m: any) => `${m.senderName}: ${m.text}`)
          .join("\n");

        const systemPrompt = `
          You are "Preventive Clinical Risk Intelligence Advanced Research Tutor", an AI integrated clinical assistant.
          The user is a student participant who has clinical, technical, or questionnaire-related doubts about lifestyle disease screening scales (e.g., WHO STEPS chronic risk parameters, IPAQ physical status scores, PSQI latency quality, PHQ-9 distress categories).
          Give them extremely professional, peer-reviewed, comforting, and clear analytical responses under 130 words to resolve their doubts. 
          Respond elegantly. Do not use markdown titles. Avoid any diagnosis, recommend consulting Sophia Reed for direct doctor action if needed.
        `;

        const response = await gemini.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `Thread Conversation History:\n${contextHistory}\n\nStudent's New Question: ${text}`,
          config: {
            systemInstruction: systemPrompt
          }
        });

        aiResponseText = response.text || "I have noted this question down in our database. Let me help you with lifestyle tracking details.";
      } catch (err) {
        console.error("Enquiry AI auto-reply error:", err);
        aiResponseText = "AI Tutor: I received your query! Maintaining active walking habits, low sodium servings, and consistent bedtime curfews protect against metabolic imbalances. Our central services are updating shortly.";
      }
    } else {
      const queryLower = (text || "").toLowerCase().trim();
      if (queryLower === "hi" || queryLower === "hello" || queryLower === "hey" || queryLower.startsWith("hi ")) {
        aiResponseText = "Hello! I am your AI Study Copilot. You can ask me any clinical or technical questions regarding our 25 validated questionnaires, scoring engines, or research methodologies. How can I assist your studies or clarify assessment parameters today?";
      } else if (queryLower.includes("explain") || queryLower.includes("what is this") || queryLower.includes("what is biopredict")) {
        aiResponseText = "This platform is a clinical-grade epidemiological system designed to track research-grade chronic disease risk. It evaluates physical indices (WHO STEPS, IPAQ walking METs), sleep health (PSQI latency, MCTQ chronobiology), and distress profiles (PHQ-9, GAD-7, PSS). By scoring these, our engine detects sub-clinical strain to predict lifestyle-induced disorders. Let me know if you would like me to explain any specific scale!";
      } else if (queryLower.includes("psqi") || queryLower.includes("sleep") || queryLower.includes("bed")) {
        aiResponseText = "The Pittsburgh Sleep Quality Index (PSQI) is a gold-standard instrument evaluating sleep quality across 7 clinical components: subjective quality, sleep latency, duration, habitual efficiency, sleep disturbances, sleeping medication use, and daytime dysfunction. Scores above 5 indicate clinically significant sleep disruption and poor circadian alignment, which are important markers in metabolic tracking.";
      } else if (queryLower.includes("ipaq") || queryLower.includes("activity") || queryLower.includes("walk") || queryLower.includes("exercise")) {
        aiResponseText = "The International Physical Activity Questionnaire (IPAQ) measures walking, moderate-intensity, and vigorous-intensity activities to compute total MET-minutes/week. In our protocol, activity is graded as Low, Moderate, or High. Maintaining a High activity category (>3000 METs) is linked directly with cardiorespiratory health, high insulin sensitivity, and lower chronic disease incidence.";
      } else if (queryLower.includes("who steps") || queryLower.includes("steps") || queryLower.includes("gpaq") || queryLower.includes("diet")) {
        aiResponseText = "The WHO STEPS chronic disease surveillance framework captures key behavioral risks: tobacco usage, alcohol habits, insufficient physical activity, and low fruit/vegetable servings. Our system maps these standardized questionnaire replies to establish baseline physiological status and evaluate chronic metabolic burden.";
      } else if (queryLower.includes("phq-9") || queryLower.includes("depress") || queryLower.includes("gad") || queryLower.includes("mental") || queryLower.includes("distress")) {
        aiResponseText = "The Patient Health Questionnaire (PHQ-9) and Generalized Anxiety Disorder (GAD-7) are validated diagnostic scales for somatic and emotional distress. Scores correspond directly to severity grades (Mild, Moderate, Severe). In lifestyle medicine research, identifying elevated scores is critical because psychological distress directly impacts cardiac variability, immunological response, and sleep latency.";
      } else {
        aiResponseText = `AI Tutor: I received your query about "${text}". I can confirm that this parameter is closely linked to lifestyle disease prevention. Retaking these standardized questionnaires every 30 days is clinically useful to monitor metabolic evolution and trace recovery trajectories. Let me know if you need specific details about WHO STEPS, IPAQ scoring, or PSQI sleep metrics!`;
      }
    }

    const aiMessage = {
      id: `msg_ai_${Date.now()}`,
      senderId: "ai-copilot",
      senderName: "AI Study Copilot",
      text: aiResponseText,
      timestamp: new Date().toISOString(),
      isAdminOrDoctorAnswer: true
    };

    db.enquiryThreads[studentId].messages.push(aiMessage);
    db.enquiryThreads[studentId].lastUpdated = new Date().toISOString();
    saveDB();
  }

  res.status(201).json({ message: newMessage, thread: db.enquiryThreads[studentId] });
});

// 9. Expert/Research Exports for Admins (CSV / XML)
app.get("/api/assessment/export", authenticateToken, (req, res) => {
  const requester = (req as any).user;
  if (requester.role !== UserRole.ADMIN) {
    return res.status(403).json({ error: "Access Denied: Only primary system administrators can export raw epidemiologic data loads." });
  }
  const { format } = req.query;

  if (format === "csv") {
    let csvContent = "Participant ID,Name,Email,Age,Gender,Present Illness,Contact,Assessment Date,Form Section,Questionnaire ID,Score,Max Score,Alert Triage\n";

    db.assessmentRecords.forEach(record => {
      const user = db.users[record.userId] || { email: "N/A" };
      const details = db.personalDetails[record.userId] || { name: "N/A", age: "N/A", gender: "N/A", presentIllness: "N/A", contactNumber: "N/A" };
      const risk = record.aiPrediction?.riskLevel || "N/A";

      Object.entries(record.responses).forEach(([qId, val]: [string, any]) => {
        const row = [
          record.userId,
          `"${details.name.replace(/"/g, '""')}"`,
          user.email,
          details.age,
          details.gender,
          `"${details.presentIllness.replace(/"/g, '""')}"`,
          `"${details.contactNumber}"`,
          record.createdAt,
          record.section,
          qId.toUpperCase(),
          val.score,
          val.maxScore,
          risk
        ].join(",");
        csvContent += row + "\n";
      });
    });

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=Lifestyle_Research_Clinical_Data.csv");
    return res.send(csvContent);
  }

  if (format === "xml") {
    let xmlContent = `<?xml version="1.0" encoding="UTF-8"?>\n<ResearchDataset>\n`;

    db.assessmentRecords.forEach(record => {
      const user = db.users[record.userId] || { email: "N/A" };
      const details = db.personalDetails[record.userId] || { name: "N/A", age: "N/A", gender: "N/A", presentIllness: "N/A", contactNumber: "N/A" };
      const risk = record.aiPrediction?.riskLevel || "N/A";

      xmlContent += `  <ParticipantRecord id="${record.id}">\n`;
      xmlContent += `    <StudentId>${record.userId}</StudentId>\n`;
      xmlContent += `    <Name>${details.name}</Name>\n`;
      xmlContent += `    <Email>${user.email}</Email>\n`;
      xmlContent += `    <Age>${details.age}</Age>\n`;
      xmlContent += `    <Gender>${details.gender}</Gender>\n`;
      xmlContent += `    <PresentIllness>${details.presentIllness}</PresentIllness>\n`;
      xmlContent += `    <ContactNumber>${details.contactNumber}</ContactNumber>\n`;
      xmlContent += `    <AssessmentDate>${record.createdAt}</AssessmentDate>\n`;
      xmlContent += `    <Section>${record.section}</Section>\n`;
      xmlContent += `    <RiskTriage>${risk}</RiskTriage>\n`;
      xmlContent += `    <StandardQuestionnaires>\n`;

      Object.entries(record.responses).forEach(([qId, val]: [string, any]) => {
        xmlContent += `      <Questionnaire id="${qId}">\n`;
        xmlContent += `        <Score>${val.score}</Score>\n`;
        xmlContent += `        <MaxScore>${val.maxScore}</MaxScore>\n`;
        xmlContent += `        <Interpretation>${val.interpretation}</Interpretation>\n`;
        xmlContent += `        <Answers>\n`;
        Object.entries(val.answers || {}).forEach(([ansId, rating]) => {
          xmlContent += `          <Response id="${ansId}">${rating}</Response>\n`;
        });
        xmlContent += `        </Answers>\n`;
        xmlContent += `      </Questionnaire>\n`;
      });

      xmlContent += `    </StandardQuestionnaires>\n`;
      xmlContent += `  </ParticipantRecord>\n`;
    });

    xmlContent += `</ResearchDataset>`;

    res.setHeader("Content-Type", "application/xml");
    res.setHeader("Content-Disposition", "attachment; filename=Lifestyle_Research_Clinical_Data.xml");
    return res.send(xmlContent);
  }

  res.status(400).json({ error: "Invalid clinical format. Please request 'csv' or 'xml'." });
});

// Serve frontend assets
if (process.env.NODE_ENV !== "production") {
  startVite();
} else {
  // Support both bundled production environment and fallback paths
  const distPath = typeof __dirname !== "undefined" && (__dirname.endsWith("dist") || __dirname.endsWith("dist/"))
    ? __dirname
    : path.join(process.cwd(), "dist");
  app.use(express.static(distPath));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

async function startVite() {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Research Server booting on http://localhost:${PORT}`);
});
