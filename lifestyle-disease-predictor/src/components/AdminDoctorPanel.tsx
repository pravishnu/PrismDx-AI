import React, { useState, useEffect } from "react";
import { User, PersonalDetails, UserRole } from "../types";
import { Users, FileEdit, Download, MessageSquare, ShieldAlert, Heart, Calendar, ArrowLeft, CheckCircle, Smartphone, Key, RefreshCw, Layers, Database, RefreshCcw, ExternalLink, HelpCircle, Play } from "lucide-react";
import {
  signInWithGoogleSheets,
  getStoredToken,
  clearGoogleToken,
  createResearchSpreadsheet,
  syncRecordsToSpreadsheet
} from "../utils/googleSheets";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, LineChart, Line } from "recharts";
import { generatePDFReport } from "../utils/pdfGenerator";
import { exportCohortToExcel } from "../utils/excelExporter";
import { ClinicalReportModal } from "./ClinicalReportModal";

function getDetailedFailures(studentId: string, records: any[]) {
  const studentRecords = records.filter(r => r.userId === studentId);
  const failures: { question: string; response: string; score: number; limit: string; category: string }[] = [];
  
  if (studentRecords.length === 0) return failures;
  
  const newestRecord = [...studentRecords].sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  
  if (newestRecord && newestRecord.responses) {
    Object.entries(newestRecord.responses).forEach(([qId, resp]: [string, any]) => {
      if (resp && resp.answers) {
        Object.entries(resp.answers).forEach(([key, val]: [string, any]) => {
          const scoreNum = Number(val);
          let failed = false;
          let questionText = `Question ID: ${key}`;
          let chosenLabel = `Score: ${scoreNum}`;
          let limitDesc = "Normal Range";
          let category = qId.toUpperCase();
          
          if (qId === "phq9" || key.startsWith("phq")) {
            category = "Psychological";
            const phqQuestions: Record<string, string> = {
              phq1: "Little interest or pleasure in doing things",
              phq2: "Feeling down, depressed, or hopeless",
              phq3: "Trouble falling or staying asleep, or sleeping too much",
              phq4: "Feeling tired or having little energy",
              phq5: "Poor appetite or overeating",
              phq6: "Feeling bad about yourself — or that you are a failure",
              phq7: "Trouble concentrating on things, such as reading or TV",
              phq8: "Moving or speaking so slowly or being too fidgety",
              phq9: "Thoughts that you would be better off dead or hurting yourself"
            };
            questionText = phqQuestions[key] || "PHQ-9 Distress Indicator";
            limitDesc = "Score < 1";
            if (scoreNum >= 2) failed = true;
            chosenLabel = scoreNum === 3 ? "Nearly Every Day" : scoreNum === 2 ? "More Than Half the Days" : scoreNum === 1 ? "Several Days" : "Not at all";
          } else if (qId === "psqi" || key.startsWith("psqi")) {
            category = "Sleep Latency";
            const psqiQuestions: Record<string, string> = {
              psqi1: "Overall subjective sleep quality rating",
              psqi2: "Inability to fall asleep within 30 minutes",
              psqi3: "Frequent nocturnal awakenings/breathing issues",
              psqi4: "Subjective daytime sleepiness/fatigue during study hours",
              psqi5: "Use of sleeping medication to induce rest"
            };
            questionText = psqiQuestions[key] || "PSQI Sleep Index Component";
            limitDesc = "Score < 1";
            if (scoreNum >= 1.5) failed = true;
            chosenLabel = scoreNum === 3 ? "Very Severe Issue" : scoreNum === 2 ? "Moderate Disturbance" : scoreNum === 1 ? "Mild Disturbance" : "No issue";
          } else if (qId === "ipaq" || key.startsWith("ipaq")) {
            category = "Physical Activity";
            const ipaqQuestions: Record<string, string> = {
              ipaq1: "Vigorous activity (days per week of high-intensity load)",
              ipaq2: "Vigorous weekly duration",
              ipaq3: "Moderate activity (days per week of light intensity)",
              ipaq4: "Moderate weekly duration",
              ipaq5: "Walking days per week (minimum active transport)",
              ipaq6: "Walking daily duration",
              ipaq7: "Daily sedentary sitting hours (lectures, computer screens)"
            };
            questionText = ipaqQuestions[key] || "IPAQ Activity Parameter";
            if (key === "ipaq1" || key === "ipaq3" || key === "ipaq5") {
              limitDesc = "Days >= 3";
              if (scoreNum < 3) failed = true;
              chosenLabel = `${scoreNum} days/week`;
            } else if (key === "ipaq7") {
              limitDesc = "Sitting < 6 hours";
              if (scoreNum > 6) failed = true;
              chosenLabel = `${scoreNum} hours sitting/day`;
            }
          } else if (qId === "steps" || key.startsWith("steps") || key.startsWith("step")) {
            category = "WHO STEPS Chronic Metabolic";
            const stepsQuestions: Record<string, string> = {
              step1: "Daily tobacco or cigarette use",
              step2: "Alcohol intake frequency and drinking patterns",
              step3: "Servings of fruit/vegetables daily (nutritional shield)",
              step4: "High dietary salt or sodium addition",
              step5: "Diagnosed hypertension or elevated blood pressure history"
            };
            questionText = stepsQuestions[key] || "WHO STEPS Metabolic Parameter";
            if (key === "step1" || key === "step2" || key === "step4" || key === "step5") {
              limitDesc = "Normo-physiological";
              if (scoreNum >= 1) failed = true;
              chosenLabel = scoreNum >= 1 ? "Positive Risk Habit" : "Negative / Healthy range";
            } else if (key === "step3") {
              limitDesc = "Servings >= 5";
              if (scoreNum < 5) failed = true;
              chosenLabel = `${scoreNum} servings daily`;
            }
          }
          
          if (failed) {
            failures.push({
              question: questionText,
              response: chosenLabel,
              score: scoreNum,
              limit: limitDesc,
              category
            });
          }
        });
      }
    });
  }
  
  return failures;
}

interface AdminDoctorPanelProps {
  currentUser: User;
  onBack: () => void;
  portalMode: "doctor" | "admin";
  theme?: "light" | "dark";
}

export default function AdminDoctorPanel({ currentUser, onBack, portalMode, theme = "dark" }: AdminDoctorPanelProps) {
  const [activeCenterTab, setActiveCenterTab] = useState<"cohort" | "security">("cohort");
  const [activeDossierStudentId, setActiveDossierStudentId] = useState<string | null>(null);
  const [selectedReportDetails, setSelectedReportDetails] = useState<any>(null);

  // Dynamic filter and clinical trajectory tabs
  const [cohortFilter, setCohortFilter] = useState<'all' | 'submitted'>('all');
  const [dossierTab, setDossierTab] = useState<'details' | 'graphs'>('details');
  const [dossierSessionAId, setDossierSessionAId] = useState<string>("");
  const [dossierSessionBId, setDossierSessionBId] = useState<string>("");

  const [users, setUsers] = useState<Record<string, User>>({});
  const [personalDetails, setPersonalDetails] = useState<Record<string, PersonalDetails>>({});
  const [assessmentRecords, setAssessmentRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // Sync session selections upon choosing a participant dossier
  useEffect(() => {
    if (activeDossierStudentId) {
      setDossierTab('details');
      const studentRecords = assessmentRecords
        .filter(r => r.userId === activeDossierStudentId)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      if (studentRecords.length >= 2) {
        setDossierSessionAId(studentRecords[0].id);
        setDossierSessionBId(studentRecords[studentRecords.length - 1].id);
      } else if (studentRecords.length === 1) {
        setDossierSessionAId(studentRecords[0].id);
        setDossierSessionBId("");
      } else {
        setDossierSessionAId("");
        setDossierSessionBId("");
      }
    }
  }, [activeDossierStudentId, assessmentRecords]);

  // Editing Student details states
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [editedName, setEditedName] = useState<string>("");
  const [editedAge, setEditedAge] = useState<string>("");
  const [editedGender, setEditedGender] = useState<string>("Male");
  const [editedPresentIllness, setEditedPresentIllness] = useState<string>("");
  const [editedPastIllness, setEditedPastIllness] = useState<string>("");
  const [editedOtherIssues, setEditedOtherIssues] = useState<string>("");
  const [editedContactNumber, setEditedContactNumber] = useState<string>("");
  const [editSuccess, setEditSuccess] = useState<string>("");
  const [editing, setEditing] = useState<boolean>(false);

  // Enquiry/WhatsApp Queue States
  const [enquiryThreads, setEnquiryThreads] = useState<any[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>("");

  // Google Sheets state
  const [gToken, setGToken] = useState<string | null>(getStoredToken());
  const [spreadsheetId, setSpreadsheetId] = useState<string>(localStorage.getItem("google_sheets_spreadsheet_id") || "");
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string>(localStorage.getItem("google_sheets_spreadsheet_url") || "");
  const [autoSync, setAutoSync] = useState<boolean>(localStorage.getItem("google_sheets_autosync") !== "false");
  const [sheetsLoading, setSheetsLoading] = useState<boolean>(false);
  const [sheetsSuccess, setSheetsSuccess] = useState<string>("");
  const [sheetsError, setSheetsError] = useState<string>("");

  // Sync Google Sign-In helper triggers
  const handleGoogleSignIn = async () => {
    setSheetsLoading(true);
    setSheetsError("");
    setSheetsSuccess("");
    try {
      const { token } = await signInWithGoogleSheets();
      setGToken(token);
      setSheetsSuccess("Successfully connected to Google account! Scopes approved.");
    } catch (err: any) {
      setSheetsError(err.message || "Failed Google sign-in. Check popup block configurations.");
    } finally {
      setSheetsLoading(false);
    }
  };

  // Google Sheets clean-up
  const handleGoogleDisconnect = () => {
    clearGoogleToken();
    setGToken(null);
    setSpreadsheetId("");
    setSpreadsheetUrl("");
    localStorage.removeItem("google_sheets_spreadsheet_id");
    localStorage.removeItem("google_sheets_spreadsheet_url");
    setSheetsSuccess("Disconnected Google Sheets authentication credential scope from browser.");
  };

  // Google Creation Triggers
  const handleCreateSpreadsheet = async () => {
    const token = gToken || getStoredToken();
    if (!token) {
      setSheetsError("Authentication credentials missing. Sign in with Google account.");
      return;
    }

    setSheetsLoading(true);
    setSheetsError("");
    setSheetsSuccess("");

    try {
      const title = `Clinical Risk Intelligence - Lifestyle Research Database - ${new Date().toLocaleDateString()}`;
      const { spreadsheetId: newId, spreadsheetUrl: newUrl } = await createResearchSpreadsheet(token, title);
      
      setSpreadsheetId(newId);
      setSpreadsheetUrl(newUrl);
      
      localStorage.setItem("google_sheets_spreadsheet_id", newId);
      localStorage.setItem("google_sheets_spreadsheet_url", newUrl);
      // Auto-set sync on creation
      localStorage.setItem("google_sheets_autosync", "true");
      setAutoSync(true);

      setSheetsSuccess("Excellent! Spreadsheets generated and successfully compiled into Google Drive.");
    } catch (err: any) {
      setSheetsError(err.message || "Google compilation failed. Token may be expired.");
    } finally {
      setSheetsLoading(false);
    }
  };

  // Re-sync active dataset trigger (scores/answers according to category)
  const handleSyncAll = async () => {
    const token = gToken || getStoredToken();
    if (!token) {
      setSheetsError("Authentication expired. Re-authenticate Google Account.");
      return;
    }
    if (!spreadsheetId) {
      setSheetsError("Research spreadsheet missing. Formulate a Sheet first.");
      return;
    }

    setSheetsLoading(true);
    setSheetsError("");
    setSheetsSuccess("");

    try {
      const count = await syncRecordsToSpreadsheet(token, spreadsheetId, assessmentRecords, personalDetails, users);
      setSheetsSuccess(`Successfully synchronized ${count} assessment records across all dedicated tabs!`);
    } catch (err: any) {
      setSheetsError(err.message || "Manual synchronize failed. Check connectivity.");
    } finally {
      setSheetsLoading(false);
    }
  };

  const handleToggleAutoSync = (checked: boolean) => {
    setAutoSync(checked);
    localStorage.setItem("google_sheets_autosync", checked ? "true" : "false");
  };

  const loadPanelData = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/assessment/get-all?role=${portalMode}`);
      if (!res.ok) {
        throw new Error("Unable to fetch privileged epidemiological dataset");
      }
      const data = await res.json();
      setUsers(data.users || {});
      setPersonalDetails(data.personalDetails || {});
      setAssessmentRecords(data.records || []);

      // Fetch Enquiry threads
      const thRes = await fetch("/api/enquirymgr/threads");
      if (thRes.ok) {
        const thData = await thRes.json();
        setEnquiryThreads(thData);
      }
    } catch (err: any) {
      setError(err.message || "Failed synchronization.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPanelData();
  }, [currentUser, portalMode]);

  // Trigger download endpoints
  const handleBulkExport = (format: "csv" | "xml") => {
    window.open(`/api/assessment/export?format=${format}`);
  };

  // Local Excel multi-sheet export integration
  const handleExcelExport = () => {
    try {
      exportCohortToExcel(assessmentRecords, personalDetails, users);
    } catch (err: any) {
      console.error("Local Excel export failed:", err);
    }
  };

  // Open Edit student Modal
  const openEditModal = (studentId: string) => {
    const details = personalDetails[studentId] || {
      name: "", age: 20, gender: "Male", presentIllness: "", pastIllness: "", otherIssues: "", contactNumber: ""
    };
    setSelectedStudentId(studentId);
    setEditedName(details.name);
    setEditedAge(details.age.toString());
    setEditedGender(details.gender);
    setEditedPresentIllness(details.presentIllness);
    setEditedPastIllness(details.pastIllness);
    setEditedOtherIssues(details.otherIssues);
    setEditedContactNumber(details.contactNumber);
    setEditSuccess("");
  };

  // Submit Edited student Details
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId) return;

    setEditing(true);
    setEditSuccess("");

    try {
      const payload = {
        editorRole: portalMode,
        studentId: selectedStudentId,
        data: {
          name: editedName,
          age: Number(editedAge),
          gender: editedGender,
          presentIllness: editedPresentIllness,
          pastIllness: editedPastIllness,
          otherIssues: editedOtherIssues,
          contactNumber: editedContactNumber
        }
      };

      const res = await fetch("/api/assessment/edit-student-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed modification");
      }

      setPersonalDetails((prev) => ({
        ...prev,
        [selectedStudentId]: data.details
      }));

      setEditSuccess("Student record saved successfully!");
      setTimeout(() => setSelectedStudentId(null), 1000);
    } catch (err: any) {
      setError(err.message || "Edit failed.");
    } finally {
      setEditing(false);
    }
  };

  // SEND WhatsApp enquiry reply text
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThreadId || !replyText.trim()) return;

    const activeThread = enquiryThreads.find(t => t.id === selectedThreadId);
    if (!activeThread) return;

    try {
      const res = await fetch("/api/enquiry/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedThreadId,
          text: replyText.trim(),
          senderId: currentUser.id,
          senderName: `${currentUser.firstName} ${currentUser.lastName}`,
          isAdminOrDoctor: true
        })
      });

      if (res.ok) {
        setReplyText("");
        // Reload queues
        const thRes = await fetch("/api/enquirymgr/threads");
        if (thRes.ok) {
          const thData = await thRes.json();
          setEnquiryThreads(thData);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const selectedThread = enquiryThreads.find(t => t.id === selectedThreadId);

  return (
    <div className="min-h-screen bg-slate-950 py-12 px-6 text-white relative bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
      
      {/* Decorative ambient background mesh */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-12 right-1/4 w-[30rem] h-[30rem] bg-indigo-650/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header Panel */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/10 mb-8 gap-4 relative z-10">
        <div>
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white mb-2 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to Student Portal</span>
          </button>
          
          <div className="flex items-center gap-2">
            <span className={`text-[10px] font-mono uppercase px-2.5 py-1 rounded font-bold border ${
              portalMode === "admin" 
                ? "bg-indigo-500/10 text-indigo-300 border-indigo-500/20" 
                : "bg-teal-500/10 text-teal-300 border-teal-500/20"
            }`}>
              {portalMode.toUpperCase()} PORTAL ACTIVE
            </span>
            <span className="text-xs text-slate-400 font-mono">
              {portalMode === "admin" ? "Administrative Central Console" : "Authorized Clinician Console"}
            </span>
          </div>
          
          <h2 className="text-3xl font-extrabold text-white mt-1.5 flex items-center gap-2 font-sans tracking-tight">
            <Users className="w-8 h-8 text-indigo-400" />
            <span>Lifestyle Epidemiology Control Database</span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadPanelData}
            className="p-2.5 bg-slate-900 border border-white/10 hover:border-white/20 text-slate-350 rounded-xl transition tooltip cursor-pointer shadow-xl"
            title="Reload dataset"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Premium Multi-Sheet Excel Cohort Downloader - Available to both Doctors and Admins */}
          <button
            onClick={handleExcelExport}
            className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-extrabold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-lg hover:shadow-teal-500/10 active:scale-95"
            title="Export all 25 clinical questionnaires responses as a multi-sheet Excel spreadsheet"
          >
            <Layers className="w-4 h-4 text-emerald-100" />
            <span>Download Cohort Excel (Multi-Sheet) 📊</span>
          </button>

          {portalMode === "admin" && (
            <>
              <button
                onClick={() => handleBulkExport("csv")}
                className="px-4 py-2 bg-slate-900 border border-white/10 hover:border-indigo-400 text-slate-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xl"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                <span>Export ALL responses (CSV)</span>
              </button>

              <button
                onClick={() => handleBulkExport("xml")}
                className="px-4 py-2 bg-slate-900 border border-white/10 hover:border-indigo-400 text-slate-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xl"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                <span>Export ALL responses (XML)</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tab Switcher - Strictly for Administrator to reference roles dossier */}
      {portalMode === "admin" && (
        <div className="max-w-7xl mx-auto flex gap-2 border-b border-white/10 mb-6">
          <button
            onClick={() => setActiveCenterTab("cohort")}
            className={`px-5 py-3 font-sans font-extrabold text-xs uppercase tracking-wider rounded-t-2xl transition-all border-t border-x cursor-pointer ${
              activeCenterTab === "cohort"
                ? "bg-slate-900 border-white/10 text-indigo-400 -mb-[1px] relative z-10 font-extrabold"
                : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            📊 Active Cohort & Epidemiological Data
          </button>
          <button
            onClick={() => setActiveCenterTab("security")}
            className={`px-5 py-3 font-sans font-extrabold text-xs uppercase tracking-wider rounded-t-2xl transition-all border-t border-x cursor-pointer ${
              activeCenterTab === "security"
                ? "bg-slate-900 border-white/10 text-indigo-400 -mb-[1px] relative z-10 font-extrabold"
                : "border-transparent text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            🔐 Security Roles & Credentials Dossier
          </button>
        </div>
      )}

      {activeCenterTab === "security" && portalMode === "admin" ? (
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Security Reference Desk Panel */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-8 rounded-[2rem] shadow-2xl text-left relative overflow-hidden">
            <div className="absolute right-0 top-0 w-32 h-32 bg-indigo-550/10 rounded-full blur-3xl -translate-y-12 translate-x-12 opacity-50"></div>
            
            <div className="border-b border-white/10 pb-5 mb-6">
              <span className="text-[10px] font-mono tracking-widest text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded font-extrabold uppercase">
                RESEARCH SECURITY PROTOCOLS (RBAC)
              </span>
              <h3 className="text-2xl font-extrabold text-white mt-2">Clinical Reference & Cryptographic Role Dossier</h3>
              <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                This secure panel contains restricted security role credentials and architecture guidelines for epidemiologists and database administrators. Keep these credentials offline and distribute them exclusively to verified personnel.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-sans">
              {/* Doctor credential card */}
              <div className="p-6 bg-slate-950/80 border border-white/5 rounded-2xl relative flex flex-col justify-between">
                <div>
                  <div className="absolute right-4 top-4 text-xs font-bold text-slate-500 font-mono">ROLE: DOCTOR</div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-teal-500/10 text-teal-300 rounded-xl flex items-center justify-center border border-teal-500/20 font-bold">⚕️</div>
                    <div>
                      <h4 className="text-sm font-bold text-white">Doctor Registry Access Key</h4>
                      <p className="text-[10px] text-teal-400 font-mono font-bold uppercase tracking-wider">clinical_read_write_privilege</p>
                    </div>
                  </div>
                         <div className="space-y-3 bg-slate-900/60 p-4 rounded-xl border border-white/10 text-xs font-mono mb-4 text-slate-300">
                    <div className="flex justify-between items-center h-6">
                      <span className="text-slate-500 font-bold">EMAIL:</span>
                      <span className="text-white font-extrabold tracking-tight">
                        [REDACTED_SECURE_OFFLINE_KEY]
                      </span>
                    </div>
                    <div className="flex justify-between items-center border-t border-white/5 pt-3 h-6">
                      <span className="text-slate-500 font-bold">PASSWORD:</span>
                      <span className="text-white font-extrabold tracking-widest">
                        [REDACTED_PRIVACY_COMPLIANT]
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="w-full text-center py-2.5 bg-slate-900/40 border border-teal-500/10 text-teal-400 text-xs font-mono font-bold rounded-xl select-none uppercase tracking-wide">
                    🛡️ SECURE KEY REGISTER DIRECTIVE ACTIVE
                  </div>
                  <p className="text-[10px] text-slate-400 mt-3 leading-relaxed">
                    💡 Enables doctors to read questionnaire responses and write customized clinical diagnostic notes, present conditions, or emergency parameters. Basic physical metrics (Age, name) remain frozen to maintain baseline study fidelity.
                  </p>
                </div>
              </div>

              {/* Admin credential card */}
              <div className="p-6 bg-slate-950/80 border border-white/5 rounded-2xl relative flex flex-col justify-between">
                <div>
                  <div className="absolute right-4 top-4 text-xs font-bold text-slate-500 font-mono">ROLE: ADMIN</div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-purple-50/10 text-purple-300 rounded-xl flex items-center justify-center border border-purple-50/20 font-bold">🔐</div>
                    <div>
                      <h4 className="text-sm font-bold text-white">System Administrator Access Key</h4>
                      <p className="text-[10px] text-purple-400 font-mono font-bold uppercase tracking-wider">root_administrative_authority</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3 bg-slate-900/60 p-4 rounded-xl border border-white/10 text-xs font-mono mb-4 text-slate-300">
                    <div className="flex justify-between items-center h-6">
                      <span className="text-slate-500 font-bold">EMAIL:</span>
                      <span className="text-white font-extrabold tracking-tight">
                        [REDACTED_SECURE_OFFLINE_KEY]
                      </span>
                    </div>
                    <div className="flex justify-between items-center border-t border-white/5 pt-3 h-6">
                      <span className="text-slate-500 font-bold">PASSWORD:</span>
                      <span className="text-white font-extrabold tracking-widest">
                        [REDACTED_PRIVACY_COMPLIANT]
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="w-full text-center py-2.5 bg-slate-900/40 border border-purple-500/10 text-purple-400 text-xs font-mono font-bold rounded-xl select-none uppercase tracking-wide">
                    🛡️ SECURE KEY REGISTER DIRECTIVE ACTIVE
                  </div>
                  <p className="text-[10px] text-slate-400 mt-3 leading-relaxed">
                    ⚡ Grants absolute authority to view entire student databases, alter physical, demographic and illness metrics, and synchronize multi-tab sheets with Google Drive for public research reporting.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 bg-indigo-500/10 border border-indigo-500/20 p-5 rounded-2xl">
              <h4 className="text-xs font-bold text-indigo-300 uppercase tracking-widest font-mono flex items-center gap-1.5 mb-2">
                <span>🛡️ Threat Vector Prevention Research Report</span>
              </h4>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                By housing this reference registry securely inside the Administrator Dashboard rather than exposing credentials publically, unauthorized scrapers or student accounts are strictly prevented from intercepting sensitive keys. All sessions require secure institutional verification.
              </p>
            </div>
          </div>
        </div>
      ) : (

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* PRIVILEGED STATISTICS SUMMARY */}
        <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-4 gap-6 select-none animate-fadeIn">
          <div
            onClick={() => setCohortFilter('all')}
            className={`p-6 rounded-2xl shadow-xl transition-all duration-300 cursor-pointer bg-slate-900/40 backdrop-blur-md border ${
              cohortFilter === 'all'
                ? "border-teal-400 ring-2 ring-teal-400/20 bg-slate-905"
                : "border-white/10 hover:border-white/20 hover:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Total Registered Cohort</span>
              {cohortFilter === 'all' && <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>}
            </div>
            <p className="text-3xl font-extrabold font-sans text-white mt-2">
              {(Object.values(users) as User[]).filter(u => u.role === UserRole.STUDENT).length}
            </p>
            <span className="text-[10px] text-teal-300 font-mono block mt-1">Click to view all { (Object.values(users) as User[]).filter(u => u.role === UserRole.STUDENT).length } students</span>
          </div>

          <div
            onClick={() => setCohortFilter('submitted')}
            className={`p-6 rounded-2xl shadow-xl transition-all duration-300 cursor-pointer bg-slate-900/40 backdrop-blur-md border ${
              cohortFilter === 'submitted'
                ? "border-indigo-400 ring-2 ring-indigo-400/20 bg-slate-905"
                : "border-white/10 hover:border-white/20 hover:bg-slate-900/60"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Collected Submissions</span>
              {cohortFilter === 'submitted' && <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>}
            </div>
            <p className="text-3xl font-extrabold font-sans text-indigo-400 mt-2">
              {(Object.values(users) as User[]).filter(u => u.role === UserRole.STUDENT && assessmentRecords.some(r => r.userId === u.id)).length}
            </p>
            <span className="text-[10px] text-indigo-305 font-mono block mt-1">Click to filter submitted students only</span>
          </div>

          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-xl">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Critical Warnings Active</span>
            <p className="text-3xl font-extrabold font-sans text-rose-455 mt-2">
              {assessmentRecords.filter(r => r.aiPrediction?.riskLevel === "Severe" || r.aiPrediction?.riskLevel === "High").length}
            </p>
            <span className="text-[10px] text-rose-300 font-mono block mt-1">Triage risk level = Severe / High</span>
          </div>

          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-xl">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">Assigned Inquiries</span>
            <p className="text-3xl font-extrabold font-sans text-indigo-300 mt-2">{enquiryThreads.length}</p>
            <span className="text-[10px] text-slate-400 font-mono block mt-1">Open support messaging channels</span>
          </div>
        </div>
        {portalMode === "admin" && (
          <div className="lg:col-span-12 bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 md:p-8 rounded-[2rem] shadow-2xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500"></div>
            
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/10 pb-4 gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Database className="w-5 h-5 text-teal-400" />
                  <h3 className="text-base font-extrabold text-white font-sans flex items-center gap-2">Research Google Sheets Sync Engine</h3>
                  <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full font-bold uppercase border ${gToken ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20" : "bg-slate-900 text-slate-400 border-white/5"}`}>
                    {gToken ? "🟢 Authenticated" : "⚪ Off-Line"}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Automate real-time archival of patient scores and questionnaire items into formatted Google Spreadsheet tabs. Ideal for cohort calculations.
                </p>
              </div>

              {gToken && (
                <button
                  onClick={handleGoogleDisconnect}
                  className="text-xs text-slate-400 hover:text-rose-400 font-semibold cursor-pointer transition flex items-center gap-1.5 self-start md:self-center"
                >
                  <span>Revoke Credentials</span>
                </button>
              )}
            </div>

            {sheetsSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs rounded-xl font-bold flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>{sheetsSuccess}</span>
              </div>
            )}

            {sheetsError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs rounded-xl font-semibold">
                {sheetsError}
              </div>
            )}

            {!gToken ? (
              <div className="flex flex-col md:flex-row md:items-center justify-between p-6 bg-slate-950/60 border border-white/5 rounded-2xl gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white">Ready for Data Extraction & Synchronization?</h4>
                  <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
                    Connect your Google Drive and Spreadsheet scopes to format, compile, and stream epidemiology results into multi-tab cloud tables.
                  </p>
                </div>

                <button
                  onClick={handleGoogleSignIn}
                  disabled={sheetsLoading}
                  className="px-5 py-3.5 bg-white hover:bg-slate-100 text-slate-950 text-xs font-extrabold rounded-2xl flex items-center justify-center gap-3 transition shadow-lg hover:shadow-indigo-500/10 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#EA4335"
                      d="M5.266 9.765A7.077 7.077 0 0 1 12 4.909c1.69 0 3.218.6 4.418 1.582l3.51-3.41C17.745 1.055 14.99 0 12 0 7.354 0 3.307 2.68 1.285 6.614l3.981 3.151z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.275c0-.825-.075-1.62-.213-2.385H12v4.515h6.447a5.51 5.51 0 0 1-2.39 3.615l3.712 2.877c2.172-2.003 3.421-4.954 3.421-8.622z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.266 14.235A7.013 7.013 0 0 1 4.91 12c0-.795.135-1.558.356-2.268L1.285 6.582A11.93 11.93 0 0 0 0 12c0 2.01.495 3.91 1.378 5.61l3.888-3.375z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.955-1.077 7.94-2.912l-3.712-2.877c-1.03.69-2.345 1.099-4.228 1.099-3.266 0-6.035-2.205-7.019-5.182H1.055v3.195C3.077 21.32 7.123 24 12 24z"
                    />
                  </svg>
                  <span>Authorize & Connect Google Sheets</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/60 border border-white/5 p-6 rounded-2xl">
                
                {/* Left Column: Database Status & Linkage */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400 block">Connected Spreadsheets Resource</label>
                    {spreadsheetId ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 bg-slate-900 border border-white/5 p-3 rounded-xl shadow-xs">
                          <div className="flex-1 min-w-0 pr-2">
                            <p className="text-xs font-mono text-slate-300 truncate">{spreadsheetId}</p>
                            <p className="text-[10px] font-semibold text-emerald-400 mt-0.5 uppercase tracking-wide">Status: Active & Linked</p>
                          </div>
                          {spreadsheetUrl && (
                            <a
                              href={spreadsheetUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2.5 bg-indigo-500/15 hover:bg-indigo-500/30 text-indigo-300 rounded-lg transition"
                              title="Open Google Sheet in new tab"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 bg-amber-955/20 border border-amber-500/20 text-amber-200 rounded-xl space-y-3">
                        <p className="text-xs font-semibold leading-relaxed">
                          No active spreadsheet registry database linked yet. Let the sync engine format and build a brand-new multisection research workspace for you.
                        </p>
                        <button
                          onClick={handleCreateSpreadsheet}
                          disabled={sheetsLoading}
                          className="px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold rounded-xl transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-md"
                        >
                          {sheetsLoading ? "Assembling database tabs..." : "⚡ Generate Research Spreadsheet"}
                        </button>
                      </div>
                    )}
                  </div>
 
                  {spreadsheetId && (
                    <div className="pt-2">
                      <label className="flex items-center gap-2.5 cursor-pointer bg-slate-900 hover:bg-slate-850 p-3 rounded-xl border border-white/5 shadow-xs transition">
                        <input
                          type="checkbox"
                          checked={autoSync}
                          onChange={(e) => handleToggleAutoSync(e.target.checked)}
                          className="rounded text-indigo-550 focus:ring-indigo-500 w-4 h-4 cursor-pointer bg-slate-950 border-white/10"
                        />
                        <div className="text-left">
                          <span className="text-xs font-bold text-white block">Real-time Stream Integration</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Append student responses automatically to Drive upon questionnaire submittal</span>
                        </div>
                      </label>
                    </div>
                  )}
                </div>

                {/* Right Column: Execution Triggers */}
                <div className="flex flex-col justify-between p-4 bg-slate-900/60 border border-white/5 rounded-xl space-y-4">
                  <div className="space-y-1.5 text-left">
                    <h5 className="text-xs font-bold text-white block">Manual Cohort Re-sync Command</h5>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      This triggers complete synchronization of the current student database ({assessmentRecords.length} records), instantly mapping categories of questionnaire answers into distinct tabs.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={handleSyncAll}
                      disabled={sheetsLoading || !spreadsheetId}
                      className="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-lg shadow-indigo-600/20"
                    >
                      <RefreshCcw className={`w-4 h-4 ${sheetsLoading ? "animate-spin" : ""}`} />
                      <span>{sheetsLoading ? "Pushing files..." : "Upload & Sync All Records"}</span>
                    </button>
                  </div>
                </div>

              </div>
            )}
          </div>
        )}

        {/* SEC 1: COHORT OVERVIEW */}
        <div className="lg:col-span-8 bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-[2rem] space-y-6 shadow-2xl relative z-10 text-left">
          <div className="border-b border-white/10 pb-4">
            <h3 className="text-base font-extrabold text-white">Active Research Participant Cohort</h3>
            <p className="text-xs text-slate-400 mt-0.5">List of students who took assessments. Role determines eligibility limitations.</p>
          </div>

          <div className="overflow-x-auto whitespace-normal select-none">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-slate-400 text-xs font-mono uppercase tracking-widest border-b border-white/10 pb-3">
                  <th className="py-3 px-2">Participant ID</th>
                  <th className="py-3 px-2">Demographics</th>
                  <th className="py-3 px-2">Anamnesis (Present Illness)</th>
                  <th className="py-3 px-2">Triage Risk</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(Object.values(users) as User[])
                  .filter(u => u.role === UserRole.STUDENT)
                  .filter(u => {
                    if (cohortFilter === "all") return true;
                    return assessmentRecords.some(r => r.userId === u.id);
                  })
                  .map((stud) => {
                    const details = personalDetails[stud.id] || null;
                    const latestRecs = assessmentRecords
                      .filter(r => r.userId === stud.id)
                      .sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
                    
                    const latestRisk = latestRecs[0]?.aiPrediction?.riskLevel || "No test yet";

                    return (
                      <tr key={stud.id} className="hover:bg-white/5 transition duration-150">
                        <td className="py-4 px-2">
                          <button
                            onClick={() => setActiveDossierStudentId(stud.id)}
                            className="font-extrabold text-indigo-400 hover:text-indigo-300 block text-left transition hover:underline cursor-pointer flex items-center gap-1.5"
                          >
                            <span>{details?.name || `${stud.firstName} ${stud.lastName}`}</span>
                            <span className="text-[9px] px-1.5 py-0.5 bg-indigo-500/10 text-indigo-300 rounded font-bold uppercase tracking-wide border border-indigo-500/20">Dossier</span>
                          </button>
                          <span className="text-xs text-slate-400 block font-mono mt-0.5">ID: {stud.id}</span>
                        </td>
                        <td className="py-4 px-2 text-xs">
                          {details ? (
                            <p className="text-slate-300 font-medium">
                              {details.age} y/o • <span className="font-extrabold text-slate-400">{details.gender}</span>
                            </p>
                          ) : (
                            <span className="text-slate-500 italic">No details compiled</span>
                          )}
                        </td>
                        <td className="py-4 px-2 text-xs max-w-[200px] overflow-hidden text-ellipsis">
                          {details ? (
                            <p className="text-slate-400 italic font-medium">"{details.presentIllness}"</p>
                          ) : (
                            <span className="text-slate-500">-</span>
                          )}
                        </td>
                        <td className="py-4 px-2 text-xs">
                          <span className={`px-2.5 py-0.5 rounded font-bold font-mono border text-[10px] ${
                            latestRisk === "Severe" || latestRisk === "High" ? "bg-rose-500/10 text-rose-300 border-rose-500/10" :
                            latestRisk === "Moderate" ? "bg-amber-500/10 text-amber-300 border-amber-500/10" :
                            latestRisk === "Low" ? "bg-teal-500/10 text-teal-300 border-teal-500/10" : "bg-slate-900 text-slate-400 border-white/5"
                          }`}>
                            {latestRisk}
                          </span>
                        </td>
                        <td className="py-4 px-2 text-right text-xs">
                          <button
                            onClick={() => openEditModal(stud.id)}
                            className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-white/10 hover:border-indigo-400 text-slate-300 hover:text-white font-bold rounded-lg flex items-center gap-1.5 ml-auto cursor-pointer shadow-lg transition"
                          >
                            <FileEdit className="w-3.5 h-3.5 text-indigo-400" />
                            <span>Edit details</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>

        {/* SEC 2: INTUITIVE CONSULTATION QUEUE */}
        <div id="doctor-enquiries-box" className="lg:col-span-4 bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-[2rem] flex flex-col h-[500px] shadow-2xl relative z-10 text-left">
          <div className="border-b border-white/10 pb-4 mb-4">
            <h3 className="text-base font-extrabold text-white flex items-center gap-1.5">
              <Smartphone className="w-5 h-5 text-indigo-400 animate-bounce" />
              <span>AI Automated Inquiry Tunnel</span>
            </h3>
            <span className="text-[10px] text-slate-400 font-mono block">Synchronized student doubt logs</span>
          </div>

          {!selectedThreadId ? (
            /* Threads scroll */
            <div className="flex-1 overflow-y-auto space-y-3 scrollbar-thin">
              {enquiryThreads.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-xs italic">
                  No active enquiry requests registered.
                </div>
              ) : (
                enquiryThreads.map((th) => (
                  <div
                      key={th.id}
                      onClick={() => setSelectedThreadId(th.id)}
                      className="p-3.5 bg-slate-950/60 border border-white/5 hover:border-indigo-400 hover:bg-slate-900 rounded-xl cursor-pointer transition flex justify-between items-center group shadow-md"
                  >
                    <div className="space-y-1">
                      <span className="font-bold text-slate-200 text-xs block group-hover:text-indigo-400 transition">{th.studentName}</span>
                      <span className="text-[10px] text-slate-450 truncate max-w-[180px] block">
                        Last msg: {th.messages[th.messages.length - 1]?.text || "No text"}
                      </span>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500">{new Date(th.lastUpdated).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                  </div>
                ))
              )}
            </div>
          ) : (
            /* Inside specific Thread chat */
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5 mb-3">
                <button
                  onClick={() => setSelectedThreadId(null)}
                  className="text-[10px] font-bold text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  &larr; Return to inquiries
                </button>
                <span className="text-[10px] font-mono text-indigo-300 font-extrabold">{selectedThread?.studentName}</span>
              </div>

              {/* Chat Log list */}
              <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1 scrollbar-thin">
                {selectedThread?.messages.map((msg: any) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[85%] ${msg.isAdminOrDoctorAnswer ? "ml-auto items-end" : "items-start"}`}
                  >
                    <span className="text-[9px] text-slate-500 font-mono mb-0.5">{msg.senderName}</span>
                    <div
                      className={`p-3 rounded-2xl text-xs leading-relaxed ${
                        msg.isAdminOrDoctorAnswer
                          ? "bg-indigo-600 text-white font-semibold rounded-tr-none shadow-md"
                          : "bg-slate-950 text-slate-300 border border-white/5 rounded-tl-none"
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
              </div>

              {/* Chat Input form */}
              <form onSubmit={handleSendReply} className="pt-2">
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Type encrypted reply..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full bg-slate-950 border border-white/5 focus:border-indigo-400 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none transition whitespace-nowrap"
                  />
                  <button
                    type="submit"
                    className="absolute right-2 top-1.5 px-3 py-1 bg-indigo-600 hover:bg-indigo-505 text-white text-[10px] font-bold rounded cursor-pointer"
                  >
                    Send
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    )}

      {/* CLINICAL RESEARCH STUDENT DOSSIER & PROFILE DIALOG OVERLAY */}
      {activeDossierStudentId && (
        (() => {
          const stud = (Object.values(users) as User[]).find(u => u.id === activeDossierStudentId);
          const details = personalDetails[activeDossierStudentId] || null;
          const studentRecords = assessmentRecords.filter(r => r.userId === activeDossierStudentId);
          const newestRecord = [...studentRecords].sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
          const latestRisk = newestRecord?.aiPrediction?.riskLevel || "No test yet";
          
          if (!stud) return null;
          const failedItems = getDetailedFailures(activeDossierStudentId, assessmentRecords);

          return (
            <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
              <div className="w-full max-w-4xl bg-white border border-slate-205 rounded-[2.5rem] p-8 md:p-10 shadow-2xl text-left text-slate-900 relative my-8">
                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setActiveDossierStudentId(null)}
                  className="absolute right-6 top-6 w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-650 font-bold rounded-full flex items-center justify-center cursor-pointer transition text-lg border-none"
                >
                  &times;
                </button>

                {/* Header Banner Section */}
                <div className="flex flex-col md:flex-row items-center gap-6 border-b border-slate-150 pb-6 mb-6">
                  {/* Participant Image Preview */}
                  {details?.photoUrl ? (
                    <div className="relative w-24 h-24 rounded-2xl border-2 border-indigo-200 overflow-hidden shadow-md flex-shrink-0">
                      <img src={details.photoUrl} alt="Participant Profile" className="w-full h-full object-cover" />
                      <div className="absolute bottom-0 inset-x-0 bg-indigo-650/85 text-[8px] text-center text-white py-0.5 font-bold uppercase tracking-wider font-mono">
                        VERIFIED
                      </div>
                    </div>
                  ) : (
                    <div className="w-24 h-24 rounded-2xl bg-linear-to-tr from-indigo-100 to-indigo-50 border border-indigo-200 flex flex-col items-center justify-center text-indigo-700 shadow-sm flex-shrink-0 text-center p-1 uppercase">
                      <span className="text-3xl font-extrabold font-sans">
                        {details?.name ? details.name.slice(0, 2) : stud.firstName.slice(0, 2)}
                      </span>
                      <span className="text-[7px] font-mono font-bold text-indigo-550 mt-1 uppercase tracking-widest leading-none">NO PHOTO</span>
                    </div>
                  )}

                  <div className="text-center md:text-left flex-1 flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
                    <div>
                      <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                        <span className="text-[9px] font-mono uppercase bg-indigo-50 font-extrabold text-indigo-650 px-2.5 py-1 rounded border border-indigo-100">
                          Institutional Patient File
                        </span>
                        <span className={`text-[9px] font-mono uppercase px-2.5 py-1 rounded font-extrabold border ${
                          latestRisk === "Severe" || latestRisk === "High" ? "bg-red-50 text-red-700 border-red-200" :
                          latestRisk === "Moderate" ? "bg-amber-50 text-amber-700 border-amber-200" :
                          latestRisk === "Low" ? "bg-teal-50 text-teal-700 border-teal-200" : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}>
                          Triage: {latestRisk}
                        </span>
                      </div>
                      <h3 className="text-3xl font-extrabold text-slate-900 mt-1.5 font-sans tracking-tight">
                        {details?.name || `${stud.firstName} ${stud.lastName}`}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        Registry ID: {stud.id} • Verified Clinical Profile Record
                      </p>
                    </div>

                    {newestRecord && (
                      <button
                        type="button"
                        onClick={() => setSelectedReportDetails({ details, responses: newestRecord.responses, prediction: newestRecord.aiPrediction })}
                        className="px-4 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-indigo-600/15 border-none shrink-0"
                      >
                        <Layers className="w-4 h-4 text-indigo-200 animate-pulse" />
                        <span>Interactive Export Report Canvas 📊</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Dossier Tabs inside Clinical Registry Dialog */}
                <div className="flex border-b border-slate-200 mb-6">
                  <button
                    type="button"
                    onClick={() => setDossierTab('details')}
                    className={`pb-3 px-6 text-xs font-bold font-mono tracking-wider transition-all border-b-2 cursor-pointer ${
                      dossierTab === 'details' ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    🏥 CLINICAL DOSSIER OVERVIEW
                  </button>
                  {studentRecords.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setDossierTab('graphs')}
                      className={`pb-3 px-6 text-xs font-bold font-mono tracking-wider transition-all border-b-2 cursor-pointer ${
                        dossierTab === 'graphs' ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      📈 LONGITUDINAL TRAJECTORY CHARTS ({studentRecords.length})
                    </button>
                  )}
                </div>

                {/* Tab 1 Content: Demographic details and scorecard */}
                {dossierTab === 'details' && (
                  <>
                    {/* Grid Content: Info & Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                      {/* Left: Demographics Table & Notes */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-mono font-extrabold text-slate-500 uppercase tracking-widest border-b border-slate-100 pb-2">
                           Demographics & Intake Diagnostics
                        </h4>
                        
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-bold block">Physical Age</span>
                            <span className="text-slate-800 font-bold font-sans text-sm mt-0.5 block">{details?.age || "N/A"} years old</span>
                          </div>
                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-bold block">Biological Gender</span>
                            <span className="text-slate-800 font-bold font-sans text-sm mt-0.5 block">{details?.gender || "N/A"}</span>
                          </div>
                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-bold block">Contact Line</span>
                            <span className="text-slate-800 font-bold font-mono mt-0.5 block truncate">{details?.contactNumber || "N/A"}</span>
                          </div>
                          <div className="bg-slate-50 p-3 rounded-xl border border-slate-150">
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-bold block">Evaluations Done</span>
                            <span className="text-indigo-656 font-extrabold font-sans text-sm mt-0.5 block">{studentRecords.length} sessions</span>
                          </div>
                        </div>

                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-150 space-y-2 text-xs">
                          <div>
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-bold block">Anamnesis (Active issues)</span>
                            <p className="text-slate-700 italic font-semibold mt-0.5">"{details?.presentIllness || "None listed in intake logs"}"</p>
                          </div>
                          <div className="border-t border-slate-200/60 pt-2">
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-bold block">Past Medical Background</span>
                            <p className="text-slate-700 italic mt-0.5">"{details?.pastIllness || "None listed in intake logs"}"</p>
                          </div>
                          <div className="border-t border-slate-200/60 pt-2">
                            <span className="text-[9px] font-mono text-slate-400 uppercase font-bold block">Lifestyle Stressors (Screen limit)</span>
                            <p className="text-slate-700 italic mt-0.5">"{details?.otherIssues || "None listed in intake logs"}"</p>
                          </div>
                        </div>
                      </div>

                      {/* Right: Metrics percent visualization & system analysis */}
                      <div className="space-y-4">
                        <h4 className="text-xs font-mono font-extrabold text-slate-500 uppercase tracking-widest border-b border-slate-100 pb-2">
                          Clinical Category Scores
                        </h4>

                        {newestRecord ? (
                          <div className="space-y-3">
                            {/* Dynamic Category Scores as premium visual meters */}
                            <div>
                              <div className="flex justify-between text-[11px] font-bold mb-1">
                                <span className="text-slate-700 uppercase">CHRONIC METABOLIC SCORE (STEPS)</span>
                                <span className="text-indigo-650 font-mono">{(newestRecord.responses?.steps?.score || 0) * 10}%</span>
                              </div>
                              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div className="bg-indigo-600 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (newestRecord.responses?.steps?.score || 0) * 10)}%` }}></div>
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between text-[11px] font-bold mb-1">
                                <span className="text-slate-700 uppercase">PHYSICAL INACTIVITY INDEX (IPAQ)</span>
                                <span className="text-indigo-650 font-mono">{(newestRecord.responses?.ipaq?.score || 0) * 5}%</span>
                              </div>
                              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div className="bg-teal-500 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (newestRecord.responses?.ipaq?.score || 0) * 5)}%` }}></div>
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between text-[11px] font-bold mb-1">
                                <span className="text-slate-700 uppercase">SLEEP DISTURBANCE LEVEL (PSQI)</span>
                                <span className="text-indigo-650 font-mono">{(newestRecord.responses?.psqi?.score || 0) * 10}%</span>
                              </div>
                              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div className="bg-amber-500 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (newestRecord.responses?.psqi?.score || 0) * 10)}%` }}></div>
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between text-[11px] font-bold mb-1">
                                <span className="text-slate-700 uppercase">PSYCHOLOGICAL DISTRESS LEVEL (PHQ-9)</span>
                                <span className="text-indigo-650 font-mono">{(newestRecord.responses?.phq9?.score || 0) * 3}%</span>
                              </div>
                              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div className="bg-red-500 h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, (newestRecord.responses?.phq9?.score || 0) * 3)}%` }}></div>
                              </div>
                            </div>

                            <div className="bg-indigo-50/40 p-4 rounded-xl border border-indigo-100 text-xs mt-4">
                              <span className="text-[10px] font-bold text-indigo-900 block font-mono uppercase">AI Predictive Summary</span>
                              <p className="text-slate-700 leading-relaxed mt-1 font-medium italic">
                                "{newestRecord.aiPrediction?.summary || "No active metadata analysis available"}"
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div className="py-8 text-center text-slate-400 text-xs italic">
                            No active clinical tests taken yet. Send reminders to participant.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Lower: Failed Screening Questionnaire Items list */}
                    <div>
                      <h4 className="text-xs font-mono font-extrabold text-slate-500 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">
                        Failed screening questionnaire items & responses
                      </h4>

                      {failedItems.length === 0 ? (
                        <div className="p-4 bg-emerald-50 text-emerald-805 rounded-xl text-center text-xs font-bold font-sans border border-emerald-150">
                          👍 Perfect physiological and lifestyle limits! Student passed all critical thresholds for steps, inactivity, distress, and sleep.
                        </div>
                      ) : (
                        <div className="space-y-4 max-h-60 overflow-y-auto pr-1">
                          {failedItems.map((item, idx) => (
                            <div key={idx} className="p-3 bg-red-50/50 border border-red-150 rounded-xl flex items-start gap-4 text-xs">
                              <span className="px-2 py-0.5 bg-red-100 text-red-800 font-bold font-mono text-[9px] rounded uppercase mt-0.5">
                                {item.category}
                              </span>
                              <div className="flex-1">
                                <p className="font-extrabold text-slate-800 text-xs">{item.question}</p>
                                <p className="text-red-700 font-bold font-sans mt-0.5">
                                  Participant Answer: <span className="underline">{item.response}</span>
                                </p>
                              </div>
                              <div className="text-right font-mono text-[10px] text-slate-400">
                                <span>LIMIT: {item.limit}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Tab 2 Content: Graphical evaluation grids */}
                {dossierTab === 'graphs' && newestRecord && (
                  <div className="space-y-8 text-slate-850 animate-fadeIn">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Section 1: Dynamic Evaluation Grid */}
                      <div className="bg-slate-50 border border-slate-205 p-6 rounded-2xl shadow-sm">
                        <div className="mb-4">
                          <h4 className="text-sm font-bold text-slate-800">Current Session Evaluation Grid</h4>
                          <p className="text-[11px] text-slate-500 font-mono">Scores achieved per lifestyle clinical category</p>
                        </div>
                        <div className="h-[240px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={
                              Object.entries(newestRecord.responses || {}).map(([qId, val]: [string, any]) => ({
                                name: qId.toUpperCase(),
                                Percentage: Math.round((val.score / (val.maxScore || 10)) * 100),
                              }))
                            } margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                              <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
                              <Tooltip
                                contentStyle={{ backgroundColor: "#ffffff", borderColor: "#cbd5e1", borderRadius: "8px", fontSize: "11px" }}
                              />
                              <Bar dataKey="Percentage" name="Burden (%)" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      {/* Section 2: Interactive registry trajectory selector */}
                      <div className="bg-slate-50 border border-slate-205 p-6 rounded-2xl shadow-sm flex flex-col justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800">Dynamic Registry Trajectory Filters</h4>
                          <p className="text-[11px] text-slate-500 leading-normal mb-4">
                            Select any medical intake logs to trace chronic metrics. Lower trends imply healthy recoveries.
                          </p>
                          <div className="space-y-4 text-xs">
                            <div>
                              <label className="text-[10px] font-mono uppercase text-slate-500 font-bold block mb-1">Baseline Session (A)</label>
                              <select
                                value={dossierSessionAId}
                                onChange={(e) => setDossierSessionAId(e.target.value)}
                                className="w-full bg-white border border-slate-250 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-slate-800 font-semibold outline-none cursor-pointer"
                              >
                                {studentRecords.sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).map((r, idx) => (
                                  <option key={r.id} value={r.id}>
                                    Session {idx + 1} ({new Date(r.createdAt).toLocaleDateString()} - {r.aiPrediction?.riskLevel || "No Prediction"})
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] font-mono uppercase text-slate-500 font-bold block mb-1">Comparison Session (B)</label>
                              <select
                                value={dossierSessionBId}
                                onChange={(e) => setDossierSessionBId(e.target.value)}
                                className="w-full bg-white border border-slate-250 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-slate-800 font-semibold outline-none cursor-pointer"
                              >
                                {studentRecords.sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()).map((r, idx) => (
                                  <option key={r.id} value={r.id}>
                                    Session {idx + 1} ({new Date(r.createdAt).toLocaleDateString()} - {r.aiPrediction?.riskLevel || "No Prediction"})
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>
                        <div className="pt-4 border-t border-slate-205 mt-4 flex items-center justify-between">
                          <span className="text-[10px] font-mono text-indigo-650 font-bold">Clinical Report Generated</span>
                          <button
                            type="button"
                            onClick={() => setSelectedReportDetails({ details, responses: newestRecord.responses, prediction: newestRecord.aiPrediction })}
                            className="px-4 py-2 bg-indigo-650 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition shadow-md cursor-pointer border-none"
                          >
                            <Layers className="w-4 h-4 text-indigo-250" />
                            <span>View Premium report Canvas 📊</span>
                          </button>
                        </div>
                      </div>

                    </div>

                    {/* Section 3: Recharts multi-point line trajectory */}
                    {(() => {
                      const recA = studentRecords.find(r => r.id === dossierSessionAId);
                      const recB = studentRecords.find(r => r.id === dossierSessionBId);

                      if (!recA || !recB || recA.id === recB.id) {
                        return (
                          <div className="p-8 bg-slate-50 border border-dashed border-slate-200 rounded-2xl text-center text-xs text-slate-500 italic font-mono">
                            Please select two distinct assessment logs to graph clinical path trajectories.
                          </div>
                        );
                      }

                      const sortedChronological = [...studentRecords].sort((a,b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
                      const idxA = sortedChronological.findIndex(r => r.id === recA.id);
                      const idxB = sortedChronological.findIndex(r => r.id === recB.id);

                      const seriesALabel = `Session ${idxA + 1} (${new Date(recA.createdAt).toLocaleDateString()})`;
                      const seriesBLabel = `Session ${idxB + 1} (${new Date(recB.createdAt).toLocaleDateString()})`;

                      const compData = Object.keys({ ...recA.responses, ...recB.responses }).map((qId) => {
                        const valA = recA.responses[qId];
                        const valB = recB.responses[qId];
                        return {
                          name: qId.toUpperCase(),
                          [seriesALabel]: valA ? valA.score : 0,
                          [seriesBLabel]: valB ? valB.score : 0,
                        };
                      });

                      return (
                        <div className="space-y-6">
                          <div className="bg-slate-50 border border-slate-205 p-6 rounded-2xl shadow-sm text-slate-800">
                            <h4 className="text-sm font-bold text-slate-800 mb-4 font-sans text-left">Clinical Trajectory Mapping</h4>
                            <div className="h-[250px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={compData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                                  <YAxis stroke="#64748b" fontSize={10} />
                                  <Tooltip contentStyle={{ backgroundColor: "#ffffff", borderColor: "#cbd5e1", borderRadius: "8px", fontSize: "11px" }} />
                                  <Legend wrapperStyle={{ fontSize: "10px" }} />
                                  <Line type="monotone" dataKey={seriesALabel} stroke="#f43f5e" strokeWidth={2.5} activeDot={{ r: 6 }} />
                                  <Line type="monotone" dataKey={seriesBLabel} stroke="#0d9488" strokeWidth={2.5} activeDot={{ r: 6 }} />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          {/* Category Trajectory Improvement summary lists */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {compData.map((item) => {
                              const vA = item[seriesALabel] || 0;
                              const vB = item[seriesBLabel] || 0;
                              const diffValue = vA - vB;
                              const betterVal = diffValue > 0;
                              return (
                                <div key={item.name} className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-150 rounded-xl text-slate-800 text-xs text-left">
                                  <div>
                                    <span className="font-bold text-slate-800 text-xs block">{item.name} status</span>
                                    <span className="text-[10px] text-indigo-650 font-mono">
                                      Score Change &rarr; Sessions: {vA} vs {vB}
                                    </span>
                                  </div>
                                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold font-mono border ${betterVal ? "bg-emerald-50 text-emerald-805 border-emerald-200" : diffValue === 0 ? "bg-slate-100 text-slate-500 border-slate-200" : "bg-rose-50 text-rose-805 border-rose-200"}`}>
                                    {betterVal ? `Recovery: -${diffValue}` : diffValue === 0 ? "Constant" : `Burden: +${Math.abs(diffValue)}`}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* Footer Action buttons */}
                <div className="mt-8 pt-4 border-t border-slate-150 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDossierStudentId(null);
                      openEditModal(stud.id);
                    }}
                    className="px-5 py-2.5 bg-white border border-slate-300 hover:border-indigo-300 text-slate-700 hover:text-indigo-600 font-bold rounded-xl text-xs transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <FileEdit className="w-4 h-4 text-indigo-500" />
                    <span>Override demographics</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDossierStudentId(null)}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition cursor-pointer border-none"
                  >
                    Close dossier
                  </button>
                </div>
              </div>
            </div>
          );
        })()
      )}

      {/* DETAILED STUDENT MODAL (Limited edit for doctor, fully accessible for admin) */}
      {selectedStudentId && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-center p-6 bg-transparent">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-3xl p-8 relative shadow-2xl animate-none text-slate-900">
            <div className="text-left flex items-center justify-between mb-6 pb-4 border-b border-slate-200">
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <FileEdit className="w-5 h-5 text-indigo-600" />
                <span>Adjust Participant Demographics</span>
              </h3>
              <button
                onClick={() => setSelectedStudentId(null)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 text-lg leading-none cursor-pointer"
              >
                &times;
              </button>
            </div>

            {portalMode === "doctor" && (
              /* Inform Doctor of limited edit rules */
              <div className="mb-4 p-3.5 bg-sky-50 border border-sky-150 text-sky-850 rounded-xl text-xs flex items-start gap-2 text-left">
                <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0 text-sky-600" />
                <p className="font-medium">
                  <strong>Doctor Level restriction active:</strong> Under Institutional protocols, you are permitted to edit diagnostic notes, illnesses, issues, and contact boundaries only. Core physical parameters (Name, Age, Gender) remain locked to primary registry.
                </p>
              </div>
            )}

            {editSuccess && (
              <div className="mb-4 p-3 bg-teal-55 border border-teal-200 text-teal-800 rounded-xl text-xs font-bold text-left">
                {editSuccess}
              </div>
            )}

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-left">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-505 font-bold mb-1">
                    Student Full Name
                  </label>
                  <input
                    type="text"
                    disabled={portalMode === "doctor"}
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-650 rounded-xl px-4 py-2.5 text-xs text-slate-800 disabled:opacity-50 focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-505 font-bold mb-1">
                    Participant Age
                  </label>
                  <input
                    type="number"
                    disabled={portalMode === "doctor"}
                    value={editedAge}
                    onChange={(e) => setEditedAge(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-655 rounded-xl px-4 py-2.5 text-xs text-slate-800 disabled:opacity-50 focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-505 font-bold mb-1">
                    Participant Gender
                  </label>
                  <select
                    disabled={portalMode === "doctor"}
                    value={editedGender}
                    onChange={(e) => setEditedGender(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-655 rounded-xl px-4 py-2.5 text-xs text-slate-800 disabled:opacity-50 focus:outline-none h-10 transition cursor-pointer"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-Binary">Non-Binary</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-550 font-bold mb-1">
                    Emergency Contact Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={editedContactNumber}
                    onChange={(e) => setEditedContactNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-655 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:outline-none transition"
                  />
                </div>
              </div>

              <div className="space-y-3 text-left">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-505 font-bold mb-1">
                    Active Present Illness Checklist
                  </label>
                  <textarea
                    rows={2}
                    value={editedPresentIllness}
                    onChange={(e) => setEditedPresentIllness(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-800 resize-none focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-505 font-bold mb-1">
                    Anamnestic Past Illness records
                  </label>
                  <textarea
                    rows={2}
                    value={editedPastIllness}
                    onChange={(e) => setEditedPastIllness(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-800 resize-none focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono uppercase text-slate-505 font-bold mb-1">
                    Extended Lifestyle Stressors (e.g., Screen periods)
                  </label>
                  <textarea
                    rows={2}
                    value={editedOtherIssues}
                    onChange={(e) => setEditedOtherIssues(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 rounded-xl px-4 py-2.5 text-xs text-slate-800 resize-none transition focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSelectedStudentId(null)}
                  className="px-5 py-2 bg-slate-100 border border-slate-200 hover:border-slate-300 text-slate-600 rounded-xl text-xs font-semibold transition cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  disabled={editing}
                  className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1 cursor-pointer disabled:opacity-50 transition"
                >
                  <span>{editing ? "Saving record..." : "Write details"}</span>
                </button>
              </div>
            </form>
          </div>
         </div>
       )}

      {selectedReportDetails && (
        <ClinicalReportModal
          personalDetails={selectedReportDetails.details}
          currentResponses={selectedReportDetails.responses}
          currentPrediction={selectedReportDetails.prediction}
          onClose={() => setSelectedReportDetails(null)}
        />
      )}
    </div>
  );
}
