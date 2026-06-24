// Google Sheets Synchronization Utility for lifestyle disease prediction research.
import { initializeApp } from "firebase/app";
import { getAuth, signInWithPopup, GoogleAuthProvider, User } from "firebase/auth";
import firebaseConfig from "../../firebase-applet-config.json";

// Initialize Firebase for OAuth credential flow
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Provider with Sheets & Drive scopes requested by the user
export const googleProvider = new GoogleAuthProvider();
googleProvider.addScope("https://www.googleapis.com/auth/spreadsheets");
googleProvider.addScope("https://www.googleapis.com/auth/drive.file");

let cachedToken: string | null = null;

export const signInWithGoogleSheets = async (): Promise<{ user: User; token: string }> => {
  if (cachedToken) {
    const currentUser = auth.currentUser;
    if (currentUser) {
      return { user: currentUser, token: cachedToken };
    }
  }

  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;

  if (!token) {
    throw new Error("Unable to extract valid Google APIs OAuth access token.");
  }

  cachedToken = token;
  localStorage.setItem("google_sheets_token", token);
  return { user: result.user, token };
};

export const getStoredToken = (): string | null => {
  if (cachedToken) return cachedToken;
  return localStorage.getItem("google_sheets_token");
};

export const clearGoogleToken = () => {
  cachedToken = null;
  localStorage.removeItem("google_sheets_token");
  auth.signOut();
};

export interface SheetCreationResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
}

// Create a Google Spreadsheet with distinct tabs for each primary clinical survey
export const createResearchSpreadsheet = async (token: string, title: string): Promise<SheetCreationResult> => {
  const url = "https://sheets.googleapis.com/v4/spreadsheets";
  const body = {
    properties: {
      title: title || "Clinical Risk Intelligence - Clinical Research Database",
    },
    sheets: [
      { properties: { title: "Executive_Summary" } },
      { properties: { title: "WHO_STEPS" } },
      { properties: { title: "IPAQ_Physical" } },
      { properties: { title: "PSQI_Sleep" } },
      { properties: { title: "PHQ9_Mental" } },
      { properties: { title: "FFQ_Diet" } },
      { properties: { title: "Other_Questionnaires" } },
    ],
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Sheets API Error while creation: ${errText}`);
  }

  const data = await response.json();
  const spreadsheetId = data.spreadsheetId;
  const spreadsheetUrl = data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;

  // Initialize Headers on each tab/sheet
  await initializeSpreadsheetHeaders(token, spreadsheetId);

  return { spreadsheetId, spreadsheetUrl };
};

// Initialize tabular headers
const initializeSpreadsheetHeaders = async (token: string, spreadsheetId: string) => {
  const config = [
    {
      range: "Executive_Summary!A1:J1",
      values: [
        [
          "Participant ID",
          "FullName",
          "Email",
          "Age",
          "Gender",
          "Present Illness",
          "Risk Severity",
          "Alert Triage Message",
          "Diagnostic Date",
          "Full Prediction Summary",
        ],
      ],
    },
    {
      range: "WHO_STEPS!A1:K1",
      values: [
        [
          "Participant ID",
          "FullName",
          "Email",
          "Diagnostic Date",
          "Steps Total Score",
          "Tobacco Daily Usage (steps_1)",
          "Fruit portion daily (steps_2)",
          "Processed High Salt Frequency (steps_3)",
          "Cardio Genetics Family Risk (steps_4)",
          "Diagnosis Interpretation",
          "NCD Status",
        ],
      ],
    },
    {
      range: "IPAQ_Physical!A1:J1",
      values: [
        [
          "Participant ID",
          "FullName",
          "Email",
          "Diagnostic Date",
          "IPAQ Score",
          "Vigorous Exercises Last Week (ipaq_1)",
          "Average Habitual Sit Hours (ipaq_2)",
          "Active Walk Cycles Daily (ipaq_3)",
          "Synthesis Interpretation",
          "Physical Fitness Tier",
        ],
      ],
    },
    {
      range: "PSQI_Sleep!A1:J1",
      values: [
        [
          "Participant ID",
          "FullName",
          "Email",
          "Diagnostic Date",
          "PSQI Quality Index Score",
          "Subjective Sleep Quality Rating (psqi_1)",
          "Onset Latency duration (psqi_2)",
          "Duration of Rest hours (psqi_3)",
          "Sleep Interpretation",
          "Pathology Tier",
        ],
      ],
    },
    {
      range: "PHQ9_Mental!A1:K1",
      values: [
        [
          "Participant ID",
          "FullName",
          "Email",
          "Diagnostic Date",
          "PHQ9 Score",
          "Anhedonia / Zero Pleasure (phq9_1)",
          "Depression Or Hopelessness (phq9_2)",
          "Sleep Disturbance Rating (phq9_3)",
          "Fatigue / Powerless energy (phq9_4)",
          "Score Diagnosis Interpretation",
          "Clincial Triage Urgent Flag",
        ],
      ],
    },
    {
      range: "FFQ_Diet!A1:I1",
      values: [
        [
          "Participant ID",
          "FullName",
          "Email",
          "Diagnostic Date",
          "FFQ Score",
          "Sugar Sweetened Soda Frequency (ffq_1)",
          "Processed Fast Food Intake (ffq_2)",
          "Whole Grain & Nut Balance Rating (ffq_3)",
          "Dietary Profile",
        ],
      ],
    },
    {
      range: "Other_Questionnaires!A1:I1",
      values: [
        [
          "Participant ID",
          "FullName",
          "Email",
          "Diagnostic Date",
          "Questionnaire Type ID",
          "Calculated Total Score",
          "Max Score Possible",
          "Clinical Range Meaning",
          "Raw Collected Answers",
        ],
      ],
    },
  ];

  await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      valueInputOption: "USER_ENTERED",
      data: config,
    }),
  });
};

// Push individual or multiple records to Google Spreadsheet
export const syncRecordsToSpreadsheet = async (
  token: string,
  spreadsheetId: string,
  records: any[],
  personalDetails: Record<string, any>,
  usersMap: Record<string, any>
): Promise<number> => {
  const valuesMap: Record<string, any[][]> = {
    Executive_Summary: [],
    WHO_STEPS: [],
    IPAQ_Physical: [],
    PSQI_Sleep: [],
    PHQ9_Mental: [],
    FFQ_Diet: [],
    Other_Questionnaires: [],
  };

  records.forEach((record) => {
    const uId = record.userId;
    const user = usersMap[uId] || { email: "N/A" };
    const details = personalDetails[uId] || {
      name: "Research Cohort User",
      age: "N/A",
      gender: "N/A",
      presentIllness: "N/A",
    };

    const risk = record.aiPrediction?.riskLevel || "Low";
    const alert = record.aiPrediction?.alertMessage || "No warnings triggered";
    const summary = record.aiPrediction?.summary || "No automated summary";
    const date = new Date(record.createdAt).toLocaleString();

    // 1. Append Executive Summary Rows
    valuesMap.Executive_Summary.push([
      uId,
      details.name,
      user.email,
      details.age,
      details.gender,
      details.presentIllness,
      risk,
      alert,
      date,
      summary,
    ]);

    // 2. Append Questionnaire Results
    const responses = record.responses || {};
    Object.entries(responses).forEach(([qId, val]: [string, any]) => {
      const answers = val.answers || {};
      const score = val.score ?? 0;
      const interpretation = val.interpretation || "Completed";

      if (qId === "steps") {
        valuesMap.WHO_STEPS.push([
          uId,
          details.name,
          user.email,
          date,
          score,
          answers.steps_1 ?? 0,
          answers.steps_2 ?? 0,
          answers.steps_3 ?? 0,
          answers.steps_4 ?? 0,
          interpretation,
          score > 10 ? "High Metabolic Risk" : "Controlled Ranges",
        ]);
      } else if (qId === "ipaq") {
        valuesMap.IPAQ_Physical.push([
          uId,
          details.name,
          user.email,
          date,
          score,
          answers.ipaq_1 ?? 0,
          answers.ipaq_2 ?? 0,
          answers.ipaq_3 ?? 0,
          interpretation,
          score > 7 ? "Severe Sedentary" : "Active / Fit",
        ]);
      } else if (qId === "psqi") {
        valuesMap.PSQI_Sleep.push([
          uId,
          details.name,
          user.email,
          date,
          score,
          answers.psqi_1 ?? 0,
          answers.psqi_2 ?? 0,
          answers.psqi_3 ?? 0,
          interpretation,
          score > 5 ? "Circadian Dysregulation" : "Restorative",
        ]);
      } else if (qId === "phq9") {
        valuesMap.PHQ9_Mental.push([
          uId,
          details.name,
          user.email,
          date,
          score,
          answers.phq9_1 ?? 0,
          answers.phq9_2 ?? 0,
          answers.phq9_3 ?? 0,
          answers.phq9_4 ?? 0,
          interpretation,
          score >= 10 ? "CRITICAL TRIAGE" : "Non-Clinical",
        ]);
      } else if (qId === "ffq") {
        valuesMap.FFQ_Diet.push([
          uId,
          details.name,
          user.email,
          date,
          score,
          answers.ffq_1 ?? 0,
          answers.ffq_2 ?? 0,
          answers.ffq_3 ?? 0,
          interpretation,
        ]);
      } else {
        // Fallback for custom or secondary screening questionnaires (GAD-7, SF-36, DASS-21, etc.)
        valuesMap.Other_Questionnaires.push([
          uId,
          details.name,
          user.email,
          date,
          qId.toUpperCase(),
          score,
          val.maxScore ?? 12,
          interpretation,
          JSON.stringify(answers),
        ]);
      }
    });
  });

  // Construct batch update mapping
  const batchData = Object.entries(valuesMap)
    .filter(([_, valueList]) => valueList.length > 0)
    .map(([sheetName, valueList]) => ({
      range: `${sheetName}!A2`,
      values: valueList,
    }));

  if (batchData.length === 0) return 0;

  // Append new rows starting directly below headers
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      valueInputOption: "USER_ENTERED",
      data: batchData,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Failed to commit rows to sheet: ${errText}`);
  }

  return records.length;
};
