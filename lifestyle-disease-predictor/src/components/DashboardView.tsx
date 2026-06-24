import React, { useState, useEffect } from "react";
import { User, PersonalDetails, QuestionnaireResponse, AIPrediction } from "../types";
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, LineChart, Line } from "recharts";
import { ShieldAlert, FileSpreadsheet, Download, Activity, FileCheck, CheckCircle2, ChevronRight, Bookmark, Printer, BrainCircuit, Heart, BarChart3, TrendingUp, Calendar, X, Info, ExternalLink, MessageCircle, Flower2, Stethoscope, Sparkles, RefreshCw } from "lucide-react";
import { generatePDFReport } from "../utils/pdfGenerator";
import { ClinicalReportModal } from "./ClinicalReportModal";
import { motion, AnimatePresence } from "motion/react";

interface DashboardViewProps {
  user: User;
  personalDetails: PersonalDetails;
  currentResponses: Record<string, QuestionnaireResponse>;
  currentPrediction: AIPrediction;
  pastRecords: any[];
  onExit: () => void;
  theme?: "light" | "dark";
  currentUser?: User;
  onRefreshRecords?: () => void | Promise<void>;
}

export default function DashboardView({
  user,
  personalDetails,
  currentResponses,
  currentPrediction,
  pastRecords,
  onExit,
  theme = "dark",
  currentUser,
  onRefreshRecords
}: DashboardViewProps) {
  const [activeTab, setActiveTab] = useState<"assess" | "compare" | "recs">("assess");
  const [activeRecSubTab, setActiveRecSubTab] = useState<"general" | "yoga" | "physio" | "ayurveda">("general");
  const [showPrintAssist, setShowPrintAssist] = useState<boolean>(false);
  const [showClinicalReport, setShowClinicalReport] = useState<boolean>(false);

  // States for secure doctor notes/observations
  const [editingNotes, setEditingNotes] = useState<string>("");
  const [isSavingNotes, setIsSavingNotes] = useState<boolean>(false);
  const [notesError, setNotesError] = useState<string | null>(null);
  const [notesSuccess, setNotesSuccess] = useState<string | null>(null);

  const isLight = theme === "light";
  const axisStroke = isLight ? "rgba(15, 23, 42, 0.7)" : "rgba(255, 255, 255, 0.4)";
  const gridStroke = isLight ? "rgba(15, 23, 42, 0.12)" : "rgba(255, 255, 255, 0.05)";
  const tooltipContentStyle = isLight 
    ? { backgroundColor: "#ffffff", borderColor: "rgba(15, 23, 42, 0.15)", borderRadius: "12px", fontSize: "12px", color: "#0f172a" }
    : { backgroundColor: "#020617", borderColor: "rgba(255, 255, 255, 0.1)", borderRadius: "12px", fontSize: "12px", color: "#ffffff" };
  const tooltipLabelStyle = isLight ? { color: "#0f172a" } : { color: "#ffffff" };
  const legendWrapperStyle = isLight ? { fontSize: "11px", color: "#0f172a" } : { fontSize: "11px", color: "#ffffff" };

  // Filter historical student records for comparison (newest to oldest)
  const userHistory = pastRecords
    .filter((r) => r.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  // Determine comparison records
  const latestRecord = userHistory[0] || null;
  const previousRecord = userHistory[1] || null;

  // Locate specific assessment record matching the active overview being displayed
  const currentRecord = userHistory.find(
    (r) => 
      r.createdAt === currentPrediction.generatedAt || 
      (r.aiPrediction && r.aiPrediction.generatedAt === currentPrediction.generatedAt)
  ) || latestRecord;

  // Initialize and synchronize clinical notes from record
  useEffect(() => {
    if (currentRecord) {
      setEditingNotes(currentRecord.doctorNotes || "");
    } else {
      setEditingNotes("");
    }
    setNotesError(null);
    setNotesSuccess(null);
  }, [currentRecord]);

  const handleSaveNotes = async () => {
    if (!currentRecord) return;
    setIsSavingNotes(true);
    setNotesError(null);
    setNotesSuccess(null);
    try {
      const token = localStorage.getItem("biopredict-token");
      const res = await fetch("/api/assessment/add-notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          recordId: currentRecord.id,
          doctorNotes: editingNotes
        })
      });
      if (res.ok) {
        setNotesSuccess("Observations pinned and stored securely!");
        if (onRefreshRecords) {
          await onRefreshRecords();
        }
      } else {
        const errorData = await res.json();
        setNotesError(errorData.error || "Failed to submit observation notes.");
      }
    } catch (err) {
      setNotesError("Network failure. Please verify server connection.");
    } finally {
      setIsSavingNotes(false);
    }
  };

  // List of user's past records in chronological order (oldest first)
  const userHistoryOldestFirst = [...pastRecords]
    .filter((r) => r.userId === user.id)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  // Interactive Session Comparison Selections
  const [selectedSessionAId, setSelectedSessionAId] = useState<string>("");
  const [selectedSessionBId, setSelectedSessionBId] = useState<string>("");

  useEffect(() => {
    if (userHistoryOldestFirst.length >= 2) {
      setSelectedSessionAId(userHistoryOldestFirst[0].id);
      setSelectedSessionBId(userHistoryOldestFirst[userHistoryOldestFirst.length - 1].id);
    } else if (userHistoryOldestFirst.length === 1) {
      setSelectedSessionAId(userHistoryOldestFirst[0].id);
      setSelectedSessionBId("");
    }
  }, [pastRecords, user.id]);

  // Find targeted records
  const recordA = userHistoryOldestFirst.find(r => r.id === selectedSessionAId) || userHistoryOldestFirst[0] || null;
  const recordB = userHistoryOldestFirst.find(r => r.id === selectedSessionBId) || userHistoryOldestFirst[userHistoryOldestFirst.length - 1] || null;

  const idxA = userHistoryOldestFirst.findIndex(r => r.id === (recordA?.id || ""));
  const idxB = userHistoryOldestFirst.findIndex(r => r.id === (recordB?.id || ""));

  const seriesALabel = recordA ? `Session ${idxA + 1} (${new Date(recordA.createdAt).toLocaleDateString()})` : "Session A";
  const seriesBLabel = recordB ? `Session ${idxB + 1} (${new Date(recordB.createdAt).toLocaleDateString()})` : "Session B";

  // Construct raw metric scores data for Chart
  const chartData = Object.entries(currentResponses).map(([qId, val]) => ({
    name: qId.toUpperCase(),
    Score: val.score,
    MaxScore: val.maxScore,
    Percentage: Math.round((val.score / val.maxScore) * 100),
  }));

  // Construct comparative dataset
  const comparisonData = (recordA && recordB && recordA.id !== recordB.id) ? Object.keys({ ...recordA.responses, ...recordB.responses }).map((qId) => {
    const valA = recordA.responses[qId];
    const valB = recordB.responses[qId];
    return {
      name: qId.toUpperCase(),
      [seriesALabel]: valA ? valA.score : 0,
      [seriesBLabel]: valB ? valB.score : 0,
    };
  }) : [];

  // Export report
  const downloadDataset = (format: "csv" | "xml") => {
    window.open(`/api/assessment/export?format=${format}`);
  };

  const shareToWhatsApp = () => {
    const pName = personalDetails?.name || `${user.firstName} ${user.lastName}`;
    const pAge = personalDetails?.age || "N/A";
    const pGender = personalDetails?.gender || "N/A";
    const pRisk = currentPrediction?.riskLevel || "Low";
    const pSummary = currentPrediction?.summary || "No active summary model generated.";
    const pCodeStr = currentPrediction?.primaryRisks?.join(", ") || "None";
    
    const textMsg = `*CLINICAL RISK INTELLIGENCE REPORT*\n` +
                    `==================================\n` +
                    `*Patient Name:* ${pName}\n` +
                    `*Age/Gender:* ${pAge} / ${pGender}\n` +
                    `*Calculated Risk:* ${pRisk.toUpperCase()}\n` +
                    `*Key Warning Targets:* ${pCodeStr}\n` +
                    `*Brief Summary:* ${pSummary}\n` +
                    `==================================\n` +
                    `Dr. Sophia Reed, please review this participant's risk metrics. Sent from Clinical Risk Intelligence.`;
                    
    const targetUrl = `https://wa.me/917416364981?text=${encodeURIComponent(textMsg)}`;
    window.open(targetUrl, "_blank");
  };

  const triggerPrintReport = () => {
    try {
      window.print();
      // Some browsers block print inside sandboxed iframes. If we are in an iframe,
      // we also show the elegant Print Assistance overlay so the user is guided.
      if (window.self !== window.top) {
        setShowPrintAssist(true);
      }
    } catch (err) {
      console.warn("Direct window.print() is restricted by iframe sandbox:", err);
      setShowPrintAssist(true);
    }
  };

  // Status mapping colors
  const riskColors = {
    Severe: { bg: "bg-rose-950/40", border: "border-rose-500/30", text: "text-rose-450 text-rose-300" },
    High: { bg: "bg-orange-950/40", border: "border-orange-500/30", text: "text-orange-450 text-orange-300" },
    Moderate: { bg: "bg-amber-950/40", border: "border-amber-500/30", text: "text-amber-450 text-amber-305" },
    Low: { bg: "bg-teal-950/40", border: "border-teal-500/30", text: "text-teal-450 text-teal-300" },
  };

  const statusColors = {
    Critical: "text-rose-300 bg-rose-500/10 border-rose-500/20",
    "At Risk": "text-amber-300 bg-amber-500/10 border-amber-500/20",
    Healthy: "text-teal-300 bg-teal-500/10 border-teal-500/20",
  };

  const colorProfile = riskColors[currentPrediction.riskLevel] || riskColors.Low;

  return (
    <div id="dashboard-container" className="min-h-screen bg-transparent text-white py-10 px-6 print:bg-white print:text-slate-900">
      
      {/* Upper Navigation panel */}
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-white/10 mb-8 gap-4 print:hidden">
        <div>
          <span className="text-[10px] uppercase font-mono tracking-widest text-indigo-300 bg-indigo-500/15 px-2.5 py-1 rounded-full font-bold">
            Predictive Dashboard • Diagnostic Analysis
          </span>
          <h1 className="text-3xl font-bold font-sans text-white mt-1">AI Diagnostic & Risk Intelligence</h1>
          <p className="text-slate-400 text-sm mt-0.5">Epidemiological profile for: <span className="text-slate-200 font-bold">{personalDetails.name}</span></p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => downloadDataset("csv")}
            className="px-4 py-2 bg-slate-950 border border-white/10 hover:border-indigo-500 text-slate-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            <span>Research CSV</span>
          </button>
          
          <button
            onClick={() => downloadDataset("xml")}
            className="px-4 py-2 bg-slate-950 border border-white/10 hover:border-indigo-500 text-slate-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            <span>Research XML</span>
          </button>

          <button
            onClick={() => setShowClinicalReport(true)}
            className="px-4 py-2 bg-indigo-650 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-indigo-600/10 active:scale-95"
          >
            <Download className="w-3.5 h-3.5 text-white" />
            <span>Premium Report & Export Canvas 📊</span>
          </button>

          <button
            onClick={() => setShowClinicalReport(true)}
            className="px-4 py-2 bg-emerald-650 hover:bg-emerald-600 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-md active:scale-95"
          >
            <MessageCircle className="w-3.5 h-3.5 text-white" />
            <span>Share on WhatsApp 💬</span>
          </button>

          <button
            onClick={() => setShowClinicalReport(true)}
            className="px-4 py-2 bg-slate-950 border border-white/10 hover:border-indigo-500 text-slate-300 hover:text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-sm active:scale-95"
          >
            <Printer className="w-3.5 h-3.5 text-indigo-400" />
            <span>Print Layout Preview 🖨️</span>
          </button>

          <button
            id="exit-dashboard-btn"
            onClick={onExit}
            className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition shadow-lg shadow-indigo-600/30 flex items-center gap-1 cursor-pointer"
          >
            <span>Finish Session</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Triage warnings, AI insights & Multi-systems */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* AI Warning Level Block */}
          <div className={`p-6 bg-slate-900/40 backdrop-blur-md border rounded-3xl ${colorProfile.border} relative overflow-hidden shadow-2xl`}>
            <div className="absolute top-4 right-4 text-indigo-500/5 animate-pulse">
              <ShieldAlert className="w-24 h-24" />
            </div>

            <div className="flex items-start gap-4 z-10 relative">
              <div className={`p-3 rounded-2xl ${colorProfile.bg} ${colorProfile.text} border ${colorProfile.border}`}>
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-300 block font-bold">Triage Stratification</span>
                <h2 className="text-3xl font-sans font-extrabold text-white">
                  Risk Class: <span className={colorProfile.text}>{currentPrediction.riskLevel}</span>
                </h2>
                <p className="text-slate-200 text-sm leading-relaxed max-w-2xl bg-slate-950 border border-white/10 p-3.5 rounded-xl">
                  {currentPrediction.alertMessage}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block mb-2">Primary Risk Targets</span>
                <div className="flex flex-wrap gap-2">
                  {currentPrediction.primaryRisks.map((risk, index) => (
                    <span key={index} className="text-xs bg-slate-950/60 border border-white/10 py-1.5 px-3 rounded-lg text-indigo-305 font-semibold">
                      {risk}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block mb-2">Participant Details</span>
                <div className="text-xs text-slate-300 space-y-1 bg-slate-950/60 p-3 rounded-lg border border-white/10">
                  <p>Inherent age limit: <span className="font-bold text-white">{personalDetails.age} Years</span></p>
                  <p>Inherent gender limits: <span className="font-bold text-white">{personalDetails.gender}</span></p>
                  <p>Contact bounds: <span className="font-bold text-white">{personalDetails.contactNumber}</span></p>
                </div>
              </div>
            </div>
          </div>

          {/* Tab Options */}
          <div className="flex bg-slate-950 border border-white/10 p-1 rounded-2xl print:hidden">
            <button
              onClick={() => setActiveTab("assess")}
              className={`flex-1 py-3.5 rounded-xl text-xs font-semibold tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === "assess" ? "bg-white text-slate-950 border border-white shadow-sm font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              <BarChart3 className="w-4 h-4 text-indigo-500" />
              <span>Assessment Scores Grid</span>
            </button>

            <button
              onClick={() => setActiveTab("compare")}
              className={`flex-1 py-3.5 rounded-xl text-xs font-semibold tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === "compare" ? "bg-white text-slate-950 border border-white shadow-sm font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              <TrendingUp className="w-4 h-4 text-indigo-500" />
              <span>Comparative Analytics {previousRecord ? "(1st vs 2nd)" : "(History)"}</span>
            </button>

            <button
              onClick={() => setActiveTab("recs")}
              className={`flex-1 py-3.5 rounded-xl text-xs font-semibold tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === "recs" ? "bg-white text-slate-950 border border-white shadow-sm font-bold" : "text-slate-400 hover:text-white"
              }`}
            >
              <BrainCircuit className="w-4 h-4 text-indigo-500" />
              <span>Clinician Recommendations</span>
            </button>
          </div>

          {/* TAB 1: Assessment Analysis with Recharts charts */}
          {activeTab === "assess" && (
            <div className="space-y-8 animate-none">
              
              {/* Graphical Analysis of Questionnaire Category */}
              <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-3xl shadow-2xl">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-base font-bold text-white">Standard Clinical Category Rating</h3>
                    <p className="text-xs text-slate-400 font-mono uppercase tracking-wider">Metabolism, sleep and anxiety axes (%)</p>
                  </div>
                </div>

                <div className="h-[320px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                      <XAxis dataKey="name" stroke={axisStroke} fontSize={10} fontStyle="italic" />
                      <YAxis stroke={axisStroke} fontSize={10} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={tooltipContentStyle}
                        labelStyle={tooltipLabelStyle}
                      />
                      <Legend verticalAlign="top" height={36} wrapperStyle={legendWrapperStyle} />
                      <Bar dataKey="Percentage" name="Burden Percentage (%)" fill="#6366f1" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Questionnaire Scores Details grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {Object.entries(currentResponses).map(([qId, val]) => (
                  <div key={qId} className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-2xl shadow-xl">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-[9px] font-mono uppercase bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 py-0.5 px-2 rounded font-bold">
                          Category ID: {qId.toUpperCase()}
                        </span>
                        <h4 className="text-base font-bold text-white mt-1.5">
                          {qId.toUpperCase() === "STEPS" && "WHO STEPS Surveillance"}
                          {qId.toUpperCase() === "IPAQ" && "IPAQ Physical Mobility"}
                          {qId.toUpperCase() === "FFQ" && "FFQ Food Intake Frequency"}
                          {qId.toUpperCase() === "PSQI" && "PSQI Sleep Quality Index"}
                          {qId.toUpperCase() === "PHQ9" && "PHQ-9 Depression Screener"}
                          {![ "STEPS", "IPAQ", "FFQ", "PSQI", "PHQ9" ].includes(qId.toUpperCase()) && `${qId.toUpperCase()} Standard Matrix`}
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-indigo-400 font-sans">{val.score}</span>
                        <span className="text-xs text-slate-400 font-mono block">/ {val.maxScore}</span>
                      </div>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/10">
                      <div className="flex justify-between text-xs text-slate-400">
                        <span>Pathological Interpretation:</span>
                        <span className="font-bold text-slate-200">{val.interpretation}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: Historical Comparison Dashboard (Compare 1st vs 2nd, etc.) */}
          {activeTab === "compare" && (
            <div className="space-y-8">
              
              {userHistoryOldestFirst.length < 2 ? (
                /* No past records message */
                <div className="bg-slate-950/80 backdrop-blur border border-white/10 p-8 rounded-3xl text-center max-w-md mx-auto space-y-3 shadow-2xl">
                  <div className="p-3 bg-slate-900 text-slate-300 inline-block rounded-2xl border border-white/10">
                    <Calendar className="w-8 h-8 text-indigo-400" />
                  </div>
                  <h3 className="text-base font-bold text-white">Longitudinal Data Loading</h3>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    Comparison charts and clinical trajectory metrics map automatically once a second assessment is registered on this profile according to clinical audit guidelines.
                  </p>
                  <p className="text-[10px] text-indigo-300 bg-indigo-500/10 p-2.5 rounded-lg border border-indigo-500/20 font-mono inline-block font-bold">
                    Tip: Access user 'vijay@test.com' to instantly view longitudinal trajectory lines!
                  </p>
                </div>
              ) : (
                /* Trajectory Charts */
                <div className="space-y-8 pb-4">
                  {/* Interactive Dynamic Selectors */}
                  <div className="p-6 bg-slate-900/60 backdrop-blur-md border border-white/10 rounded-3xl shadow-2xl grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                    <div>
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block mb-1.5">Baseline assessment (Session A)</label>
                      <select
                        value={selectedSessionAId}
                        onChange={(e) => setSelectedSessionAId(e.target.value)}
                        className="w-full bg-slate-950 border border-white/10 focus:border-indigo-500 text-white rounded-xl px-3 py-2 text-xs outline-none cursor-pointer font-semibold"
                      >
                        {userHistoryOldestFirst.map((r, idx) => (
                          <option key={r.id} value={r.id}>
                            Session {idx + 1} ({new Date(r.createdAt).toLocaleDateString()} - {r.aiPrediction?.riskLevel || "No Prediction"})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block mb-1.5">Comparison assessment (Session B)</label>
                      <select
                        value={selectedSessionBId}
                        onChange={(e) => setSelectedSessionBId(e.target.value)}
                        className="w-full bg-slate-950 border border-white/10 focus:border-indigo-500 text-white rounded-xl px-3 py-2 text-xs outline-none cursor-pointer font-semibold"
                      >
                        {userHistoryOldestFirst.map((r, idx) => (
                          <option key={r.id} value={r.id}>
                            Session {idx + 1} ({new Date(r.createdAt).toLocaleDateString()} - {r.aiPrediction?.riskLevel || "No Prediction"})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {recordA && recordB && recordA.id === recordB.id ? (
                    <div className="bg-slate-900/40 border border-white/10 p-8 rounded-3xl text-center text-xs text-slate-400 italic">
                      Please select two distinct assessment logs in the selectors above to contrast chronic developments.
                    </div>
                  ) : (
                    <>
                      <div className="p-6 bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-3xl shadow-2xl">
                        <h3 className="text-base font-bold text-white mb-2">Longitudinal Disease Trajectory</h3>
                        <p className="text-xs text-slate-400 leading-normal mb-6">
                          Detailed comparison tracking physical/sleep/lifestyle metrics under distinct assessment points. Lower trends signify recovery.
                        </p>

                        <div className="h-[300px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={comparisonData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                              <XAxis dataKey="name" stroke={axisStroke} fontSize={11} fontStyle="italic" />
                              <YAxis stroke={axisStroke} fontSize={11} />
                              <Tooltip contentStyle={tooltipContentStyle} />
                              <Legend verticalAlign="top" height={36} wrapperStyle={legendWrapperStyle} />
                              <Line type="monotone" dataKey={seriesALabel} stroke="#f43f5e" strokeWidth={2.5} activeDot={{ r: 8 }} />
                              <Line type="monotone" dataKey={seriesBLabel} stroke="#0d9488" strokeWidth={2.5} activeDot={{ r: 8 }} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="bg-slate-900/20 border border-white/10 rounded-2xl p-6 shadow-sm">
                        <h4 className="text-sm font-bold text-slate-350 uppercase tracking-wider font-mono mb-4">Trajectory Improvement Summary</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {comparisonData.map((item) => {
                            const valA = item[seriesALabel] || 0;
                            const valB = item[seriesBLabel] || 0;
                            const delta = valA - valB;
                            const improved = delta > 0; // lower is better in our rating index
                            return (
                              <div key={item.name} className="flex items-center justify-between p-3.5 bg-slate-950/80 border border-white/5 rounded-xl text-left">
                                <div>
                                  <span className="font-bold text-white text-sm block">{item.name} Timeline</span>
                                  <span className="text-[10px] text-indigo-300 font-mono">A: {valA} &rarr; B: {valB}</span>
                                </div>
                                <span className={`text-xs px-2.5 py-1 rounded-full font-bold font-mono border ${improved ? "bg-teal-500/10 text-teal-300 border-teal-500/20" : delta === 0 ? "bg-slate-500/10 text-slate-305 border-slate-500/20" : "bg-rose-500/10 text-rose-300 border-rose-500/20"}`}>
                                  {improved ? `Decreased Strain By ${delta}` : delta === 0 ? "No change" : `Increased Strain By ${Math.abs(delta)}`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: AI Recommendations Panel */}
          {activeTab === "recs" && (() => {
            const isHighStress = currentPrediction.primaryRisks.some(r => r.toLowerCase().includes('distress') || r.toLowerCase().includes('depression') || r.toLowerCase().includes('stress') || r.toLowerCase().includes('burnout')) || (currentResponses.phq9?.score ?? 0) >= 5 || (currentResponses.gad7?.score ?? 0) >= 5 || (currentResponses.pss?.score ?? 0) >= 4;
            const isSedentary = currentPrediction.primaryRisks.some(r => r.toLowerCase().includes('sedentary') || r.toLowerCase().includes('muscle') || r.toLowerCase().includes('inactivity')) || (currentResponses.ipaq?.score ?? 0) >= 4 || (currentResponses.gpaq?.score ?? 0) >= 2;
            const isPoorSleep = currentPrediction.primaryRisks.some(r => r.toLowerCase().includes('circadian') || r.toLowerCase().includes('dysrhythmia') || r.toLowerCase().includes('sleep')) || (currentResponses.psqi?.score ?? 0) >= 5 || (currentResponses.isi?.score ?? 0) >= 5 || (currentResponses.ess?.score ?? 0) >= 5;

            // Generate contextual therapy objects
            const yogaTherapy = isHighStress ? [
              { name: "Balasana (Child's Pose)", desc: "Relaxes the central nervous system, reduces the autonomic stress baseline, and stretches target areas around the neck and thoracic spine." },
              { name: "Viparita Karani (Legs-up-the-wall Pose)", desc: "Encourages passive venous blood return to the heart, calming cardiac hyper-reactivity indices." },
              { name: "Bhramari Pranayama (Humming Bee Breath)", desc: "10 completed cycles daily before bed. Generates immediate alpha brain waves, pacifying elevated GAD-7 worry baselines." },
              { name: "Nadi Shodhana Pranayama (Alternate Nostril Breath)", desc: "15 minutes of slow, rhythmic pranic breathing every morning to re-establish neural balance and sympathetic homeostasis." }
            ] : isSedentary ? [
              { name: "Surya Namaskar (Sun Salutations)", desc: "5 to 12 cycles daily at sunrise. Essential to reverse prolonged physical inactivity and improve metabolic rate (METs count)." },
              { name: "Trikonasana (Triangle Pose)", desc: "Strengthens cardiorespiratory capacity, corrects sitting posture, and stretches lateral waist muscles." },
              { name: "Kapalabhati Pranayama", desc: "3 rounds of 30 rapid abdominal exhalations daily to ignite metabolic action and clear stagnant respiratory pathways." }
            ] : isPoorSleep ? [
              { name: "Shavasana (Corpse Pose) with Progressive Relaxation", desc: "15 minutes before bed. Focuses on neuromuscular relaxation to reduce nighttime sleep-onset latency." },
              { name: "Chandra Bhedana Pranayama (Left-nostril Breathing)", desc: "Activates the calming parasympathetic pathway, making it ideal to clear brain fog and induce deep restorative sleep." }
            ] : [
              { name: "Surya Namaskar (5 Cycles)", desc: "Maintain standard cardiorespiratory fitness, muscle length, and metabolic balance." },
              { name: "Pranayama (10 Minutes Deep Breathing)", desc: "Maintains optimal autonomic balance, cognitive clarity, and oxygen saturation parameters." }
            ];

            const physioTherapy = isHighStress ? [
              { name: "Progressive Muscle Relaxation (PMR)", desc: "Systematic, guided tightening and releasing of 16 key muscle groups. Decouples physical muscle tension from mental anxiety traits." },
              { name: "Thoracic Opening & Mobility Drills", desc: "Cat-Cow stretches and thoracic rotations (2 sets of 10) to release chest wall stiffness and counter shallow stress-breathing habits." }
            ] : isSedentary ? [
              { name: "Ergonomic Posture Correction & Breaks", desc: "Enforce dynamic ergonomic workstation settings. Pair every 45-minute desk block with 3 minutes of standing calf raises and scapular retractions." },
              { name: "Core Stabilization Protocol", desc: "Bird-dog and side planks (3 sets, 15 seconds) to reinforce core abdominal stabilizers and protect sedentary lumbar junctions." }
            ] : isPoorSleep ? [
              { name: "Diaphragmatic Deep Breathing (6-3-6-3 cycle)", desc: "Deep abdominal breathing (inhale 6s, hold 3s, exhale 6s, hold 3s) for 10 minutes before bed to reduce nocturnal cardiac load." }
            ] : [
              { name: "Dynamic Flexibility Exercises", desc: "Hip flexor stretches, hamstring stretches, and shoulder glides to preserve dynamic muscular length and joint compliance." }
            ];

            const ayurvedaTherapy = isHighStress ? [
              { name: "Abhyanga (Warm Oil Massage)", desc: "Gently stroke warm sesame or mustard oil in a downward direction daily to pacify Vata excess and soothe emotional instability." },
              { name: "Naturopathic Epsom Salt Foot Baths", desc: "Soaking feet in hot water with 1 cup of Epsom salt (rich in magnesium) for 15 minutes before bed calms peripheral nerves." },
              { name: "Shirodhara Recommendation", desc: "Recommended to seek Ayurvedic consultation for standard herbal Shirodhara (warm oil dripping over the forehead) to calm hyperactive mental states." }
            ] : isSedentary ? [
              { name: "Ushapan (Morning Hot Water)", desc: "Drink 3 to 4 glasses of warm water on an empty stomach to fire up the digestive system (Agni) and promote rapid metabolic removal." },
              { name: "Udwarthana Dry Brush Scrub", desc: "Dry herbal powder scrub (using triphala or chickpea flour) to stimulate lymphatic flow and reduce stagnant physical fluid loads." }
            ] : isPoorSleep ? [
              { name: "Padabhyanga (Foot Sole Massage)", desc: "Massage organic sesame oil on the soles of both feet before sleeping. Stimulates key energetic points to reduce sleep latency." },
              { name: "Cumin-Coriander-Fennel (CCF) Decoction", desc: "Drink warm CCF tea post-supper to support digestives and prevent metabolic gas associated with nighttime micro-arousals." }
            ] : [
              { name: "Dinacharya Routine Elements", desc: "Morning tongue scraping, warm sesame oil pulling (Gandusha), and light dinner schedules to optimize constitutional balance." }
            ];

            return (
              <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-3xl space-y-6 shadow-2xl text-left">
                <div className="border-b border-white/10 pb-4">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Heart className="w-5 h-5 text-rose-500 animate-pulse" />
                    <span>Holistic Diagnostic Remedies & Recommendations</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">AI-synthesized preventive advices spanning standard, physical therapy, and traditional wellness categories.</p>
                </div>

                {/* Sub-tab Selectors for Recommendations */}
                <div className="flex flex-wrap gap-2 p-1 bg-slate-950/80 border border-white/5 rounded-2xl">
                  <button
                    onClick={() => setActiveRecSubTab("general")}
                    className={`flex-1 min-w-[120px] px-4 py-2 rounded-xl text-xs font-bold font-mono tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeRecSubTab === "general"
                        ? "bg-slate-800 text-indigo-300 border border-white/5 shadow-md"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>General List</span>
                  </button>

                  <button
                    onClick={() => setActiveRecSubTab("yoga")}
                    className={`flex-1 min-w-[120px] px-4 py-2 rounded-xl text-xs font-bold font-mono tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeRecSubTab === "yoga"
                        ? "bg-slate-800 text-amber-300 border border-white/5 shadow-md"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Flower2 className="w-3.5 h-3.5" />
                    <span>Yoga Therapy</span>
                  </button>

                  <button
                    onClick={() => setActiveRecSubTab("physio")}
                    className={`flex-1 min-w-[130px] px-4 py-2 rounded-xl text-xs font-bold font-mono tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeRecSubTab === "physio"
                        ? "bg-slate-800 text-teal-300 border border-white/5 shadow-md"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Physiotherapy</span>
                  </button>

                  <button
                    onClick={() => setActiveRecSubTab("ayurveda")}
                    className={`flex-1 min-w-[150px] px-4 py-2 rounded-xl text-xs font-bold font-mono tracking-wide transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      activeRecSubTab === "ayurveda"
                        ? "bg-slate-800 text-indigo-200 border border-white/5 shadow-md"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ayurveda & Naturopathy</span>
                  </button>
                </div>

                {/* Sub-tab Displays */}
                <div className="space-y-4 min-h-[220px]">
                  {activeRecSubTab === "general" && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-1.5">Direct AI Diagnostic Directives</h4>
                      {currentPrediction.recommendations.map((rec, idx) => (
                        <div key={idx} className="flex gap-4 p-4 bg-slate-950/80 border border-white/5 rounded-2xl hover:border-indigo-500/30 transition">
                          <div className="flex-shrink-0 w-6 h-6 bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 rounded-lg flex items-center justify-center font-mono font-bold text-2xs select-none">
                            {idx + 1}
                          </div>
                          <p className="text-slate-200 text-xs sm:text-sm leading-relaxed">{rec}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeRecSubTab === "yoga" && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">Targeted Asana & Pranayama Routines</h4>
                        <span className="text-[9px] font-mono font-bold bg-amber-500/10 text-amber-300 py-0.5 px-2 rounded-full border border-amber-500/20">Self-Management</span>
                      </div>
                      {yogaTherapy.map((rec, idx) => (
                        <div key={idx} className="p-4 bg-slate-950/70 border border-white/5 rounded-2xl hover:border-amber-500/20 transition">
                          <h5 className="text-xs sm:text-sm font-bold text-amber-300 flex items-center gap-2">
                            <span>✦ {rec.name}</span>
                          </h5>
                          <p className="text-slate-350 text-xs mt-1 leading-relaxed">{rec.desc}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeRecSubTab === "physio" && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">Rehabilitative Kinetics & Postural Training</h4>
                        <span className="text-[9px] font-mono font-bold bg-teal-500/10 text-teal-300 py-0.5 px-2 rounded-full border border-teal-500/20">Biomechanical Guard</span>
                      </div>
                      {physioTherapy.map((rec, idx) => (
                        <div key={idx} className="p-4 bg-slate-950/70 border border-white/5 rounded-2xl hover:border-teal-500/20 transition">
                          <h5 className="text-xs sm:text-sm font-bold text-teal-300 flex items-center gap-2">
                            <span>✦ {rec.name}</span>
                          </h5>
                          <p className="text-slate-350 text-xs mt-1 leading-relaxed">{rec.desc}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeRecSubTab === "ayurveda" && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">Traditional Natural Cures & Constitutional Balances</h4>
                        <span className="text-[9px] font-mono font-bold bg-indigo-500/10 text-indigo-200 py-0.5 px-2 rounded-full border border-indigo-500/20">Holistic Care</span>
                      </div>
                      {ayurvedaTherapy.map((rec, idx) => (
                        <div key={idx} className="p-4 bg-slate-950/70 border border-white/5 rounded-2xl hover:border-indigo-400/20 transition">
                          <h5 className="text-xs sm:text-sm font-bold text-indigo-200 flex items-center gap-2">
                            <span>✦ {rec.name}</span>
                          </h5>
                          <p className="text-slate-350 text-xs mt-1 leading-relaxed">{rec.desc}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 bg-cyan-950/50 border border-cyan-500/20 rounded-2xl flex items-start gap-4">
                  <Bookmark className="w-5 h-5 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-cyan-200 leading-relaxed">
                    <strong>Special Advisory Note:</strong> These custom complementary therapies are meant to optimize core lifestyle parameters. Please cross-examine any strenuous workout or herbal dietary modifications with physical doctors.
                  </p>
                </div>
              </div>
            );
          })()}
        </div>

        {/* RIGHT COLUMN: Executive Medical Summary & System Matrix */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* Diagnostic overview */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-3xl text-left shadow-2xl">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-1.5 mb-4">
              <FileCheck className="w-4 h-4 text-indigo-400 animate-pulse" />
              <span>Diagnostic Summary</span>
            </h3>
            
            <p className="text-xs text-slate-200 leading-relaxed font-sans mt-3 bg-slate-950/80 border border-white/5 p-4 rounded-2xl">
              {currentPrediction.summary}
            </p>

            <div className="mt-4 p-3 border border-white/10 rounded-xl text-[10px] text-slate-400 bg-slate-950/80 font-mono uppercase tracking-widest text-center font-bold">
              Generated At {new Date(currentPrediction.generatedAt).toLocaleTimeString()}
            </div>
          </div>

          {/* SECURE NOTES & OBSERVATIONS */}
          {(() => {
            const userRole = currentUser?.role || user.role;
            const hasDoctorRole = userRole === "doctor" || userRole === "admin";
            return (
              <div className={`border p-6 rounded-3xl text-left shadow-2xl relative overflow-hidden transition-all duration-300 ${
                isLight 
                  ? "bg-teal-50/40 border-teal-200/65" 
                  : "bg-teal-950/10 border-teal-500/10"
              }`}>
                <div className="flex items-center justify-between mb-4 gap-2">
                  <h3 className={`text-xs sm:text-sm font-bold uppercase tracking-wider font-mono flex items-center gap-1.5 ${
                    isLight ? "text-teal-900" : "text-teal-400"
                  }`}>
                    <Stethoscope className="w-4 h-4 text-teal-500 animate-pulse" />
                    <span>Secure Clinical Notes</span>
                  </h3>
                  <span className={`text-[8.5px] font-mono font-bold px-2 py-0.5 rounded-md uppercase border-none tracking-wider shrink-0 ${
                    hasDoctorRole 
                      ? isLight ? "bg-teal-100 text-teal-800" : "bg-teal-500/15 text-teal-300" 
                      : isLight ? "bg-indigo-100 text-indigo-800" : "bg-indigo-500/15 text-indigo-305"
                  }`}>
                    {hasDoctorRole ? "Doctor Mode" : "Official Copy"}
                  </span>
                </div>

                {hasDoctorRole ? (
                  <div className="space-y-3">
                    <p className={`text-[11px] leading-normal ${isLight ? "text-slate-550" : "text-slate-400"}`}>
                      As an authorized clinic member, you may append observations or treatment guidance plans to this patient's assessment record.
                    </p>
                    <textarea
                      value={editingNotes}
                      onChange={(e) => setEditingNotes(e.target.value)}
                      placeholder="Type details, therapeutic pathways, or clinical evaluations here..."
                      className={`w-full h-32 rounded-2xl p-3.5 text-xs focus:outline-none transition-all resize-none focus:ring-1 focus:ring-teal-500/30 ${
                        isLight 
                          ? "bg-white border border-slate-200 text-slate-800 placeholder-slate-400" 
                          : "bg-slate-950 border border-white/15 text-slate-100 placeholder-slate-500"
                      }`}
                    />
                    
                    {notesError && (
                      <p className="text-[11px] font-bold text-rose-500 flex items-center gap-1 animate-pulse">
                        <span>⚠️ {notesError}</span>
                      </p>
                    )}

                    {notesSuccess && (
                      <p className="text-[11px] font-bold text-teal-550 flex items-center gap-1">
                        <span>✓ {notesSuccess}</span>
                      </p>
                    )}

                    <button
                      type="button"
                      disabled={isSavingNotes || !currentRecord}
                      onClick={handleSaveNotes}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-black tracking-wider uppercase transition flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.98] ${
                        isSavingNotes 
                          ? "bg-slate-805 text-slate-500 cursor-not-allowed border-none" 
                          : isLight 
                            ? "bg-teal-700 hover:bg-teal-800 text-white shadow-teal-900/10 border-none" 
                            : "bg-teal-600 hover:bg-teal-550 text-white shadow-teal-500/10 border-none"
                      }`}
                    >
                      {isSavingNotes ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving Custom Notes...</span>
                        </>
                      ) : (
                        <>
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>Save Observational Notes</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {currentRecord?.doctorNotes ? (
                      <div className={`p-4 rounded-2xl whitespace-pre-wrap text-xs leading-relaxed border italic font-sans font-medium select-text ${
                        isLight ? "bg-white border-slate-205 text-slate-800 shadow-xs" : "bg-slate-950/70 border-white/5 text-slate-200"
                      }`}>
                        "{currentRecord.doctorNotes}"
                      </div>
                    ) : (
                      <div className={`p-4 rounded-2xl text-center text-xs italic border ${
                        isLight ? "bg-white/60 text-slate-400 border-slate-150" : "bg-slate-950/30 text-slate-500 border-white/5"
                      }`}>
                        No clinical observations are appended yet. Notes will appear as soon as a licensed doctor reviews this record.
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1 font-mono text-[8.5px] text-slate-400 select-none">
                      <span>VERIFICATION:</span>
                      <span className="text-emerald-500 font-bold uppercase tracking-wider">🔐 CLINIC SECURE PORTAL</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Physiological systems analysis board */}
          <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-3xl text-left shadow-2xl">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider font-mono mb-4">
              Physiological Systems Status
            </h3>

            <div className="space-y-4">
              {currentPrediction.systemAnalyses.map((sys, idx) => (
                <div key={idx} className="p-4 bg-slate-950/60 border border-white/5 rounded-2xl space-y-2">
                  <div className="flex justify-between items-center bg-slate-900 p-2 rounded-xl border border-white/10">
                    <span className="font-bold text-slate-200 text-xs">{sys.system}</span>
                    <span className={`text-[9px] font-mono uppercase font-bold py-0.5 px-2 rounded-full border ${statusColors[sys.status] || "text-slate-400"}`}>
                      {sys.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed pl-1 font-medium">
                    {sys.details}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Print Assistance Center Modal Overlay */}
      <AnimatePresence>
        {showPrintAssist && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8 bg-slate-950/80 backdrop-blur-md print:hidden text-white">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg bg-slate-950 rounded-[2.5rem] border border-white/10 p-8 shadow-2xl overflow-hidden text-left"
            >
              {/* Linear colored gradient bar decor */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600" />
              
              {/* Close button */}
              <button
                onClick={() => setShowPrintAssist(false)}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer font-bold"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-start gap-4 mt-2">
                <div className="p-3 bg-indigo-500/15 border border-indigo-500/20 text-indigo-450 rounded-2xl">
                  <Printer className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-white tracking-tight">Print Assistance Layout</h3>
                  <p className="text-[10px] uppercase font-mono tracking-widest text-slate-400 mt-1 font-bold">Embedded Workspace Sandbox</p>
                </div>
              </div>

              {/* Informative text */}
              <div className="mt-6 space-y-4 text-slate-300 text-xs sm:text-sm leading-relaxed">
                <div className="p-4 bg-amber-950/20 border border-amber-500/20 rounded-2xl flex items-start gap-3 text-amber-200">
                  <Info className="w-4 h-4 text-amber-505 flex-shrink-0 mt-0.5" />
                  <p className="text-[11px] sm:text-xs text-amber-200/90">
                    Your browser is currently previewing this app inside an embedded <strong>iframe sandbox</strong>. Under security rules of web preview environments, direct system print engines (<code className="bg-amber-950 border border-amber-500/20 px-1 py-0.5 rounded font-mono font-bold text-[10px]">window.print()</code>) are restricted.
                  </p>
                </div>

                <p className="font-sans font-semibold text-slate-205">
                  Please choose one of the options below to view or print your digital risk profile:
                </p>

                {/* Option blocks */}
                <div className="grid grid-cols-1 gap-3.5 pt-2">
                  
                  {/* Option A: Direct PDF Download */}
                  <div 
                    onClick={() => {
                      setShowPrintAssist(false);
                      try {
                        generatePDFReport(personalDetails, currentResponses, currentPrediction);
                      } catch (err) {
                        console.error("PDF generator failed:", err);
                      }
                    }}
                    className="p-4 bg-slate-900/60 border border-white/5 hover:border-indigo-500 rounded-2xl cursor-pointer hover:bg-indigo-500/10 transition group flex hover:shadow-xs items-start gap-3"
                  >
                    <div className="p-2 bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 rounded-xl mt-0.5">
                      <Download className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        Download Clinical PDF Report
                        <span className="text-[9px] bg-slate-800 text-slate-300 py-0.5 px-2 rounded-full font-bold">Highly Recommended</span>
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                        Instantly compiles and compiles a beautiful vector-sharp, medical-grade PDF document containing full health index grids and risk targets.
                      </p>
                    </div>
                  </div>

                  {/* Option B: Open in standalone tab */}
                  <div 
                    onClick={() => {
                      window.open(window.location.href, "_blank");
                    }}
                    className="p-4 bg-slate-900/60 border border-white/5 hover:border-indigo-500 rounded-2xl cursor-pointer hover:bg-indigo-500/10 transition group flex hover:shadow-xs items-start gap-3"
                  >
                    <div className="p-2 bg-slate-800 border border-white/10 text-slate-400 rounded-xl mt-0.5 group-hover:bg-indigo-500/15 group-hover:border-indigo-500/20 group-hover:text-indigo-455">
                      <ExternalLink className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-bold text-white">
                        Open Application in New Tab to Print
                      </h4>
                      <p className="text-[11px] text-slate-405 mt-1 leading-relaxed">
                        Opens a standalone browser instance. Click <strong>"PDF Print Layout"</strong> or hit <code className="bg-slate-850 px-1 py-0.5 rounded font-mono text-[10px]">Ctrl+P</code> to invoke standard printing.
                      </p>
                    </div>
                  </div>

                  {/* Option C: WhatsApp Direct Share */}
                  <div 
                    onClick={() => {
                      setShowPrintAssist(false);
                      shareToWhatsApp();
                    }}
                    className="p-4 bg-slate-900/60 border border-white/5 hover:border-emerald-500 rounded-2xl cursor-pointer hover:bg-emerald-500/10 transition group flex hover:shadow-xs items-start gap-3"
                  >
                    <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl mt-0.5 group-hover:bg-emerald-500/30">
                      <MessageCircle className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                        Send Assessment to Doctor (WhatsApp)
                        <span className="text-[9px] bg-emerald-500/10 text-emerald-300 py-0.5 px-2 rounded-full font-bold">Fast Sharing</span>
                      </h4>
                      <p className="text-[11px] text-slate-405 mt-1 leading-relaxed">
                        Automatically processes a smart diagnostic summary (Metrics, Risk Level, Warning Signals) and opens doctor's WhatsApp thread for easy submission.
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {/* Close buttons */}
              <div className="mt-8 pt-4 border-t border-white/10 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowPrintAssist(false)}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-white/5 text-slate-350 text-xs font-semibold rounded-xl cursor-pointer transition font-sans"
                >
                  Dismiss Helper
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPrintAssist(false);
                    try {
                      generatePDFReport(personalDetails, currentResponses, currentPrediction);
                    } catch (err) {
                      console.error("PDF generator failed:", err);
                    }
                  }}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl cursor-pointer transition shadow-lg shadow-indigo-600/30 font-sans"
                >
                  Download Report
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Premium Clinical Report Exporting Deck */}
      {showClinicalReport && (
        <ClinicalReportModal
          personalDetails={personalDetails}
          currentResponses={currentResponses}
          currentPrediction={currentPrediction}
          onClose={() => setShowClinicalReport(false)}
        />
      )}
    </div>
  );
}
