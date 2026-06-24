/**
 * Research-Grade Lifestyle Diseases & Disorders Prediction system type system.
 */

export enum UserRole {
  STUDENT = "student",
  DOCTOR = "doctor",
  ADMIN = "admin"
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface PersonalDetails {
  userId: string;
  name: string; // Combined check
  age: number;
  gender: string;
  presentIllness: string;
  pastIllness: string;
  otherIssues: string;
  contactNumber: string;
  photoUrl?: string; // profile photo base64
  updatedAt: string;
}

// Questionnaire configuration structure
export interface ClinicalQuestion {
  id: string;
  text: string;
  options: { value: number; label: string }[];
  category?: string;
  mandatory: boolean;
}

export interface QuestionnaireMeta {
  id: string;
  name: string;
  section: 1 | 2;
  category: "Lifestyle" | "Sleep" | "Psychological" | "Physiological" | "Screening" | "Mental" | "QoL";
  lockDurationDays: number; // Duration to lock after submission (e.g., 7 or 30 days)
  description: string;
  uses: string;
  questions: ClinicalQuestion[];
}

// Responses from questionnaires
export interface QuestionnaireResponse {
  questionnaireId: string;
  answers: Record<string, number>; // questionId -> chosen value/score
  score: number;
  maxScore: number;
  interpretation: string;
  submittedAt: string;
}

export interface AssessmentRecord {
  id: string;
  userId: string;
  section: 1 | 2;
  responses: Record<string, QuestionnaireResponse>; // questionnaireId -> Response
  aiPrediction?: AIPrediction;
  createdAt: string;
  doctorNotes?: string;
}

export interface AIPrediction {
  riskLevel: "Low" | "Moderate" | "High" | "Severe";
  primaryRisks: string[];
  alertMessage: string;
  systemAnalyses: {
    system: string;
    details: string;
    status: "Healthy" | "At Risk" | "Critical";
  }[];
  recommendations: string[];
  summary: string;
  generatedAt: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isAdminOrDoctorAnswer?: boolean;
}

export interface EnquiryThread {
  id: string; // matches studentId
  studentName: string;
  studentEmail: string;
  messages: ChatMessage[];
  lastUpdated: string;
}

// Full schema representing the stored server state
export interface DatabaseSchema {
  users: Record<string, User>;
  personalDetails: Record<string, PersonalDetails>;
  assessmentRecords: AssessmentRecord[];
  enquiryThreads: Record<string, EnquiryThread>;
}
