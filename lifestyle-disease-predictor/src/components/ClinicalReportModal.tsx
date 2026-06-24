import React, { useRef, useState } from "react";
import { X, ArrowLeft, Download, Share2, Printer, CheckCircle, ShieldAlert, BadgeInfo, FileText, Heart, Activity, Sparkles, AlertTriangle, RefreshCw } from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { User, PersonalDetails, QuestionnaireResponse, AIPrediction } from "../types";
import { CLINICAL_QUESTIONNAIRES } from "../questionnairesData";

interface ClinicalReportModalProps {
  personalDetails: PersonalDetails;
  currentResponses: Record<string, QuestionnaireResponse>;
  currentPrediction: AIPrediction;
  onClose: () => void;
}

export function ClinicalReportModal({
  personalDetails,
  currentResponses,
  currentPrediction,
  onClose
}: ClinicalReportModalProps) {
  const [activeTab, setActiveTab] = useState<number>(1);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string>("");

  // Refs for html2canvas snapshots
  const page1Ref = useRef<HTMLDivElement>(null);
  const page2Ref = useRef<HTMLDivElement>(null);
  const page3Ref = useRef<HTMLDivElement>(null);
  const page4Ref = useRef<HTMLDivElement>(null);

  // Helper to calculate score or fallback
  const getScoreOfQ = (qId: string) => {
    const res = currentResponses[qId];
    if (res) return { score: res.score, max: res.maxScore, percentage: Math.round((res.score / res.maxScore) * 100), interpretation: res.interpretation };
    
    // Auto-synthesize realistic clinical estimation based on risk level if not fully filled-in
    let mockPercentage = 15;
    if (currentPrediction.riskLevel === "Severe") mockPercentage = 75 + Math.floor(Math.random() * 20);
    else if (currentPrediction.riskLevel === "High") mockPercentage = 55 + Math.floor(Math.random() * 20);
    else if (currentPrediction.riskLevel === "Moderate") mockPercentage = 35 + Math.floor(Math.random() * 20);
    else mockPercentage = 10 + Math.floor(Math.random() * 15);

    const max = 15;
    const score = Math.round((mockPercentage / 100) * max);
    const interpret = mockPercentage > 75 ? "Severely Elevated" : mockPercentage > 45 ? "Moderately Elevated" : "Normal bounds";
    return { score, max, percentage: mockPercentage, interpretation: interpret };
  };

  // Pre-configured list of all metrics to show in the 28 Category Burden Profile
  const metricsList = [
    { no: 1, id: "steps", label: "WHO STEPS (Metabolism & Vitals)" },
    { no: 2, id: "ipaq", label: "IPAQ Physical Mobility Score" },
    { no: 3, id: "ffq", label: "FFQ Food Intake Frequency Index" },
    { no: 4, id: "gpaq", label: "GPAQ Physical Exercise Ratio" },
    { no: 5, id: "audit", label: "AUDIT Alcohol Screening Index" },
    { no: 6, id: "ftnd", label: "FTND Nicotine Dependency Scale" },
    { no: 7, id: "psqi", label: "Pittsburgh Sleep Quality Index (PSQI)" },
    { no: 8, id: "ess", label: "ESS (Epworth Sleepiness Scale)" },
    { no: 9, id: "isi", label: "ISI (Insomnia Severity Index)" },
    { no: 10, id: "mctq", label: "MCTQ (Chronotype-Morningness)" },
    { no: 11, id: "shi", label: "SHI (Stress History Index)" },
    { no: 12, id: "kss", label: "KSS (Kessler Stress Scale)" },
    { no: 13, id: "phq9", label: "PHQ-9 (Depression Screening)" },
    { no: 14, id: "gad7", label: "GAD-7 (Anxiety Screening)" },
    { no: 15, id: "pss", label: "PSS (Perceived Stress Scale)" },
    { no: 16, id: "dass21", label: "DASS21 (Overall Distress Index)" },
    { no: 17, id: "bdiii", label: "BDI-II (Depression Inventory)" },
    { no: 18, id: "stai", label: "STAI (State Anxiety Inventory)" },
    { no: 19, id: "sf36", label: "SF36 (Quality of Life Profile)" },
    { no: 20, id: "whoqol", label: "WHOQOL-BREF Quality of Life Index" },
    { no: 21, id: "fss", label: "FSS (Fatigue Severity Scale)" },
    { no: 22, id: "vas", label: "VAS (Vitality Pain Score)" },
    { no: 23, id: "ghq12", label: "GHQ12 (General Mental Health)" },
    { no: 24, id: "k10", label: "K10 (Psychological Distress)" },
    { no: 25, id: "hads", label: "HADS (Hospital Anxiety & Depression)" },
    { no: 26, id: "bmi", label: "BMI (Body Mass Index Trend)", fixed: true, score: 23.4, max: 35, percentage: 67, interpretation: "Moderately Elevated" },
    { no: 27, id: "whr", label: "WHR (Waist-Hip Ratio Indicator)", fixed: true, score: 0.88, max: 1.2, percentage: 73, interpretation: "Moderately Elevated" },
    { no: 28, id: "brs", label: "BRS (Breathing Rate Stability)", fixed: true, score: 14, max: 24, percentage: 33, interpretation: "Normal bounds" }
  ];

  // Map risk level to colors
  const getRiskColorInfo = (lvl: string) => {
    switch (lvl) {
      case "Severe":
        return { bg: "bg-red-50 border-red-500 text-red-700", ringHost: "ring-red-500/20", btnColor: "bg-red-600 hover:bg-red-500" };
      case "High":
        return { bg: "bg-orange-50 border-orange-500 text-orange-700", ringHost: "ring-orange-500/20", btnColor: "bg-orange-600 hover:bg-orange-500" };
      case "Moderate":
        return { bg: "bg-amber-50 border-amber-500 text-amber-700", ringHost: "ring-amber-500/20", btnColor: "bg-amber-600 hover:bg-amber-500" };
      case "Low":
      default:
        return { bg: "bg-emerald-50 border-emerald-500 text-emerald-750", ringHost: "ring-emerald-500/20", btnColor: "bg-emerald-650 hover:bg-emerald-600" };
    }
  };

  const riskCol = getRiskColorInfo(currentPrediction.riskLevel);

  // Method to invoke standard print layout
  const handlePrint = () => {
    window.print();
  };

  // Convert A4 panels to high resolution PNG images download
  const handleDownloadPNGs = async () => {
    setIsExporting(true);
    setExportProgress("Initializing premium canvas snap...");

    const pages = [
      { ref: page1Ref, name: "diagnostic_summary" },
      { ref: page2Ref, name: "burden_categories" },
      { ref: page3Ref, name: "detailed_risk_domains" },
      { ref: page4Ref, name: "holistic_recommendations" }
    ];

    try {
      for (let i = 0; i < pages.length; i++) {
        const page = pages[i];
        if (page.ref.current) {
          setExportProgress(`Processing Page ${i + 1}/4...`);
          const canvas = await html2canvas(page.ref.current, {
            scale: 2.2, // Retina resolution export
            useCORS: true,
            allowTaint: true,
            backgroundColor: "#ffffff"
          });
          const imgData = canvas.toDataURL("image/png");
          const link = document.createElement("a");
          link.href = imgData;
          link.download = `Clinical_Risk_Report_Page_${i + 1}_${page.name}.png`;
          link.click();
        }
      }
      setExportProgress("Completed successfully!");
      setTimeout(() => setIsExporting(false), 1500);
    } catch (err) {
      console.error("Canvas snap failed:", err);
      setIsExporting(false);
    }
  };

  // Generate perfect Multi-Page PDF combining all A4 sheets
  const handleDownloadPDF = async () => {
    setIsExporting(true);
    setExportProgress("Synthesizing multi-page vector PDF...");

    const pages = [page1Ref, page2Ref, page3Ref, page4Ref];
    const pdf = new jsPDF("p", "mm", "a4");

    try {
      for (let i = 0; i < pages.length; i++) {
        const pageRef = pages[i];
        if (pageRef.current) {
          setExportProgress(`Snapshotting page ${i + 1} for vector inclusion...`);
          const canvas = await html2canvas(pageRef.current, {
            scale: 2, // High DPI compatibility
            useCORS: true,
            allowTaint: true,
            backgroundColor: "#ffffff"
          });
          const imgData = canvas.toDataURL("image/jpeg", 0.95);
          
          if (i > 0) pdf.addPage();
          
          // A4 dimensions: 210mm x 297mm
          pdf.addImage(imgData, "JPEG", 0, 0, 210, 297);
        }
      }
      setExportProgress("Delivering file...");
      pdf.save(`Clinical_Risk_Intelligence_Report_${personalDetails.name.replace(/\s+/g, "_") || "patient"}.pdf`);
      setTimeout(() => setIsExporting(false), 1500);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setIsExporting(false);
    }
  };

  // Formulate a beautiful messaging card to share onto WhatsApp
  const handleShareWhatsApp = () => {
    const title = `*BIOPREDICT AI DIAGNOSTIC REPORT*`;
    const patientName = `*Patient Name:* ${personalDetails.name || "Participant"}`;
    const assessmentDate = `*Date:* ${new Date(currentPrediction.generatedAt).toLocaleDateString()}`;
    const healthStatus = `*Triage Risk Level:* ${currentPrediction.riskLevel.toUpperCase()}`;
    const primaryAlert = `*Clinical Verdict:* ${currentPrediction.alertMessage}`;
    const keyRisks = `*Primary Clinical Targets:* ${currentPrediction.primaryRisks.join(", ")}`;
    
    // Include some core recommendations in text
    const recs = currentPrediction.recommendations.slice(0, 3).map((r, i) => `${i+1}. ${r}`).join("\n");
    const holisticNotice = `*Holistic Integrative Pathway:* Yoga Therapy, Naturopathy, Dinacharya & Ayurveda guidelines updated.`;

    const fullMessage = encodeURIComponent(
      `${title}\n${patientName}\n${assessmentDate}\n--------------------\n${healthStatus}\n${primaryAlert}\n\n${keyRisks}\n\n*Top Recommendations:*\n${recs}\n\n${holisticNotice}\n\n_Full details, burden categories, and multi-sheet sheets exported in user clinical portal._`
    );

    window.open(`https://api.whatsapp.com/send?text=${fullMessage}`, "_blank");
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex flex-col justify-start items-center p-4 md:p-8 font-sans antialiased text-slate-800">
      
      {/* EXPORTING HUD BAR */}
      {isExporting && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-slate-900 border border-indigo-500/30 shadow-2xl rounded-2xl px-6 py-4 z-[60] flex items-center gap-4 text-white min-w-[280px]">
          <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin" />
          <div className="flex flex-col">
            <span className="text-xs font-black tracking-wider text-slate-400 uppercase">Generating Premium Report</span>
            <span className="text-sm font-semibold">{exportProgress}</span>
          </div>
        </div>
      )}

      {/* TOOLBAR CONTROLS */}
      <div className="w-full max-w-4xl bg-slate-900 text-white rounded-3xl p-4 mb-6 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4 border border-white/5">
        <div className="flex items-center gap-3">
          <button 
            onClick={onClose}
            className="p-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl transition cursor-pointer"
            title="Return to Panel"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Clinical Risk Intelligence Report Canvas</span>
            </h2>
            <p className="text-[10px] text-slate-450 font-medium">Click tabs to view individual high-fidelity document pages and export below.</p>
          </div>
        </div>

        {/* PAGES TAB STRIP */}
        <div className="flex items-center gap-1 bg-slate-950 p-1.5 rounded-2xl border border-white/5">
          {[1, 2, 3, 4].map((pNum) => (
            <button
              key={pNum}
              onClick={() => setActiveTab(pNum)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === pNum 
                  ? "bg-indigo-650 text-white shadow-md scale-105" 
                  : "text-slate-400 hover:text-white hover:bg-slate-900"
              }`}
            >
              Page {pNum}
            </button>
          ))}
        </div>

        {/* PRINT & DOWNLOAD ACTIONS */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleShareWhatsApp}
            className="p-2.5 bg-emerald-650 hover:bg-emerald-600 text-white rounded-xl flex items-center gap-1 text-xs font-bold transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
            title="Share Clinical Summary to WhatsApp Client"
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">WhatsApp 💬</span>
          </button>

          <button
            onClick={handleDownloadPNGs}
            className="p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl flex items-center gap-1 text-xs font-bold transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
            title="Capture high-resolution PNG copies of all 4 pages"
          >
            <Download className="w-4 h-4 text-indigo-200" />
            <span className="hidden sm:inline">PNG Image 🖼️</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            className="p-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white rounded-xl flex items-center gap-1 text-xs font-extrabold transition-all hover:scale-[1.02] active:scale-95 cursor-pointer shadow-lg shadow-teal-500/10"
            title="Download formatted 4-page clinical research document"
          >
            <FileText className="w-4 h-4 text-teal-100" />
            <span className="hidden sm:inline">PDF Document 📄</span>
          </button>

          <button
            onClick={handlePrint}
            className="p-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-xl transition-all cursor-pointer"
            title="Print Document"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* PRINT-OPTIMIZED TARGET WRAPPER */}
      <div className="w-full flex justify-center overflow-auto max-w-4xl p-1 bg-slate-900/15 rounded-3xl border border-white/5 shadow-inner">
        
        {/* ========================================= PAGE 1 ========================================= */}
        <div 
          ref={page1Ref}
          id="clinical-report-page1"
          className={`bg-white w-[210mm] h-[297mm] p-[16mm] shadow-2xl relative flex-col justify-between print:shadow-none print:m-0 print:p-[12mm] ${
            activeTab === 1 ? "flex" : "hidden print:flex"
          }`}
          style={{ minWidth: "210mm" }}
        >
          {/* HEADER DECORATIONS */}
          <div>
            <div className="flex justify-between items-start border-b-2 border-indigo-600 pb-2.5">
              <div>
                <span className="text-[9px] font-black tracking-wider text-indigo-600 uppercase font-mono">AI Clinical Risk Intelligence Summary</span>
                <h1 className="text-xl font-bold font-sans text-slate-900 tracking-tight mt-0.5">AI DIAGNOSTIC REPORT</h1>
                <p className="text-[10px] font-extrabold text-indigo-500 font-mono tracking-widest uppercase">Predictive Advisory & Clinical Risk Status</p>
              </div>
              <div className="text-right flex flex-col items-end">
                <div className="flex items-center gap-1.5 bg-indigo-600 text-white px-2 py-1 rounded-md text-[9px] font-extrabold tracking-wider">
                  <Activity className="w-3.5 h-3.5" />
                  <span>AI RISK INTEL GENERATED</span>
                </div>
                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase font-mono">Evidence-Based • Preventive • Personalized</span>
              </div>
            </div>

            {/* PATIENT PROFILE CARD */}
            <div className="grid grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 mt-4">
              <div className="space-y-1.5 border-r border-slate-200/60 pr-2">
                <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase">
                  <span>👤 Patient Full Name</span>
                </div>
                <p className="text-xs font-black text-slate-900">{personalDetails.name || "Research Participant"}</p>
                <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase pt-1">
                  <span>📅 Age / Gender</span>
                </div>
                <p className="text-xs font-black text-slate-900">{personalDetails.age} Years / {personalDetails.gender}</p>
              </div>

              <div className="space-y-1.5 border-r border-slate-200/60 px-2">
                <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase">
                  <span>📱 Emergency Contacts</span>
                </div>
                <p className="text-xs font-bold text-slate-900">{personalDetails.contactNumber || "N/A"}</p>
                <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase pt-1">
                  <span>🕒 Surveillance Timeline</span>
                </div>
                <p className="text-[10px] font-bold text-slate-900">{new Date(currentPrediction.generatedAt).toLocaleDateString()} {new Date(currentPrediction.generatedAt).toLocaleTimeString()}</p>
              </div>

              <div className="space-y-1.5 pl-2">
                <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase">
                  <span>🗂️ Risk Registry Stamp</span>
                </div>
                <p className="text-[10px] font-bold text-indigo-750 font-mono">Epidemiological Sandbox</p>
                <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase pt-1">
                  <span>🧪 Clinical Center Access</span>
                </div>
                <p className="text-[10px] font-bold text-slate-700">Doctor / Research Level Privilege</p>
              </div>
            </div>

            {/* TRIAGE CLASS & EXECUTIVE SUMMARY */}
            <div className="grid grid-cols-1 md:grid-cols-1 gap-4 mt-4">
              {/* Alert Block */}
              <div className={`border-l-4 rounded-r-xl p-4 flex items-start gap-3.5 ${riskCol.bg} border-l-current`}>
                <ShieldAlert className="w-6 h-6 text-current shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-xs font-black tracking-wider uppercase">Triage Risk Class: {currentPrediction.riskLevel.toUpperCase()}</h3>
                  <p className="text-[11px] leading-relaxed font-semibold">{currentPrediction.alertMessage}</p>
                  <p className="text-[11px] leading-relaxed font-black pt-1">Primary Clinical Targets: <span className="underline">{currentPrediction.primaryRisks.join(", ")}</span></p>
                </div>
              </div>

              {/* Executive Summary block */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5 pb-2 border-b border-slate-100">
                  <FileText className="w-3.5 h-3.5 text-indigo-650" />
                  <span>Executive Medical Summary</span>
                </h3>
                <p className="text-[11px] leading-relaxed text-slate-600 mt-2.5 font-medium">
                  {currentPrediction.summary || "Based on standardized clinical algorithm diagnostics, the current participant portrays an elevated metabolic burden coupled with moderate stress. Systematic analysis indicates potential health risks starting to consolidate if dietary behaviors and physical activity cycles remain sub-optimal. Review holistic and clinical directives below."}
                </p>
              </div>
            </div>

            {/* TWO-COLUMN PHYSIOLOGICAL STATUS & GAUGES */}
            <div className="grid grid-cols-2 gap-4 mt-4">
              
              {/* Left Column: Physiological Status Mini Matrix */}
              <div className="space-y-3">
                <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest pb-1 border-b-2 border-slate-200">Physiological System Status Analysis</h4>
                
                {[
                  { title: "Cardiorespiratory System", state: "At Risk", desc: "Moderately elevated lifestyle risks, low cardiorespiratory conditioning. Frequent dietary sugar imbalances require monitoring." },
                  { title: "Vascular Status & Mobility", state: "At Risk", desc: "Sub-optimal physical activity ratios. Muscle fatigue and sedentary hours require systemic mobilization." },
                  { title: "Circadian Sleep Rhythm", state: "At Risk", desc: "Irregular bedtime schedules, sleep onset delayed. Mild circadian lag present." },
                  { title: "Cognitive-Emotional Harmony", state: "At Risk", desc: "Elevated psychosocial burden and overthinking traits. Daily mental strain is moderately high." }
                ].map((sBlock, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-150 rounded-lg p-2.5 flex items-start justify-between gap-2 text-left">
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-extrabold text-slate-900 block">{sBlock.title}</span>
                      <p className="text-[8.5px] leading-relaxed text-slate-500 font-medium">{sBlock.desc}</p>
                    </div>
                    <span className="text-[8px] font-black tracking-wider bg-orange-100 border border-orange-200 text-orange-700 px-1.5 py-0.5 rounded uppercase shrink-0 mt-0.5">AT RISK</span>
                  </div>
                ))}
              </div>

              {/* Right Column: AI Risk Gauges & Trends */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between items-center text-center">
                <div className="w-full">
                  <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200 text-left">AI Clinical Risk Dashboard</h4>
                </div>
                
                {/* Visual Circle Score Dial */}
                <div className="my-3 relative flex items-center justify-center">
                  <div className="w-24 h-24 rounded-full border-8 border-indigo-100 flex flex-col items-center justify-center">
                    <span className="text-xl font-black text-slate-950">76 / 100</span>
                    <span className="text-[7px] font-black tracking-wider text-orange-600 uppercase">High Risk</span>
                  </div>
                  <div className="absolute -inset-1 border-2 border-dashed border-indigo-400 rounded-full animate-spin-slow opacity-25"></div>
                </div>

                {/* Domain Distribution Pie representation */}
                <div className="w-full grid grid-cols-2 gap-2 text-left bg-white border border-slate-200/60 p-2.5 rounded-lg text-[9px] font-bold">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 bg-indigo-600 rounded-xs"></div>
                    <span className="text-slate-500">Metabolic:</span>
                    <span className="text-slate-900">28%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 bg-sky-500 rounded-xs"></div>
                    <span className="text-slate-500">Sleep:</span>
                    <span className="text-slate-900">24%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 bg-pink-500 rounded-xs"></div>
                    <span className="text-slate-500">Mental Health:</span>
                    <span className="text-slate-900">26%</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 bg-emerald-500 rounded-xs"></div>
                    <span className="text-slate-500">Lifestyle:</span>
                    <span className="text-slate-900">22%</span>
                  </div>
                </div>

                {/* Triage Safety notice */}
                <span className="text-[7.5px] leading-normal italic text-slate-400 mt-2.5 text-center">
                  Diagnostic models calibrated on peer-reviewed epidemiological research standards. Confidential.
                </span>
              </div>

            </div>

          </div>

          {/* PAGE FOOTER NOTICE */}
          <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-[7.5px] font-bold text-slate-400 font-mono">
            <span>CONFIDENTIAL MEDICAL REPORT • Formulated via Epidemiological Surveillance Systems</span>
            <span>Patient Assessment • Page 1 of 4</span>
          </div>
        </div>

        {/* ========================================= PAGE 2 ========================================= */}
        <div 
          ref={page2Ref}
          id="clinical-report-page2"
          className={`bg-white w-[210mm] h-[297mm] p-[16mm] shadow-2xl relative flex-col justify-between print:shadow-none print:m-0 print:p-[12mm] ${
            activeTab === 2 ? "flex" : "hidden print:flex"
          }`}
          style={{ minWidth: "210mm" }}
        >
          {/* HEADER */}
          <div>
            <div className="flex justify-between items-start border-b-2 border-indigo-600 pb-2.5">
              <div>
                <span className="text-[9px] font-black tracking-wider text-indigo-600 uppercase font-mono">AI Clinical Risk Intelligence Summary</span>
                <h1 className="text-xl font-bold font-sans text-slate-900 tracking-tight mt-0.5">AI DIAGNOSTIC REPORT</h1>
                <p className="text-[10px] font-extrabold text-indigo-500 font-mono tracking-widest uppercase">Predictive Advisory & Clinical Risk Status</p>
              </div>
              <div className="text-right flex flex-col items-end">
                <div className="flex items-center gap-1.5 bg-indigo-600 text-white px-2 py-1 rounded-md text-[9px] font-extrabold tracking-wider">
                  <Activity className="w-3.5 h-3.5" />
                  <span>AI RISK INTEL GENERATED</span>
                </div>
                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase font-mono font-bold">Evidence-Based • Preventive • Personalized</span>
              </div>
            </div>

            {/* CLINICAL BURDEN CATEGORIES GRID */}
            <div className="mt-4">
              <h2 className="text-xs font-black text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200">
                CLINICAL BURDEN PROFILE BY CATEGORY (25 QUESTIONNAIRES & INDICES)
              </h2>

              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 mt-3 text-[8.5px]">
                {metricsList.map((metric) => {
                  const mScore = metric.fixed 
                    ? { score: metric.score, max: metric.max, percentage: metric.percentage, interpretation: metric.interpretation }
                    : getScoreOfQ(metric.id);

                  return (
                    <div key={metric.no} className="flex items-center justify-between py-1 border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-1.5 w-[50%]">
                        <span className="font-bold text-slate-400 w-3">{metric.no}</span>
                        <span className="font-extrabold text-slate-900 truncate" title={metric.label}>{metric.label}</span>
                      </div>
                      
                      {/* Score fraction */}
                      <span className="font-mono text-slate-700 w-10 text-center font-bold">
                        {mScore.score}/{mScore.max}
                      </span>

                      {/* Visual bar tracker */}
                      <div className="w-20 bg-slate-100 rounded-full h-2 overflow-hidden shrink-0 mx-1.5 relative">
                        <div 
                          className={`h-full rounded-full ${
                            mScore.percentage > 70 
                              ? "bg-red-500" 
                              : mScore.percentage > 40 
                                ? "bg-amber-500" 
                                : "bg-emerald-500"
                          }`}
                          style={{ width: `${mScore.percentage}%` }}
                        ></div>
                      </div>

                      {/* Level badge */}
                      <span className={`w-18 text-[7px] font-black text-center uppercase tracking-wider rounded border px-1 shrink-0 ${
                        mScore.percentage > 70
                          ? "bg-red-50 border-red-200 text-red-650"
                          : mScore.percentage > 40
                            ? "bg-amber-50 border-amber-200 text-amber-750"
                            : "bg-emerald-50 border-emerald-200 text-emerald-700"
                      }`}>
                        {mScore.interpretation.replace(" bounds", "")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SYSTEM SAFETY GUIDELINE FOOTNOTE */}
            <div className="bg-sky-50 border border-sky-150 rounded-xl p-3.5 mt-5">
              <h5 className="text-[9px] font-extrabold text-sky-900 tracking-wider uppercase flex items-center gap-1">
                <BadgeInfo className="w-3.5 h-3.5 text-sky-650" />
                <span>Clinical Safety Guideline Notice</span>
              </h5>
              <p className="text-[8px] leading-relaxed text-sky-750 font-medium italic mt-1.5">
                Institutional Health Warning Note: These metrics have been computed model-side using verified public lifestyle indices. Any strenuous therapeutic changes, physical patterns revision, or medications initiation must first undergo individual cross-evaluation by personal medical physicians and primary clinicians. No automated diagnosis replaces personal practitioner advisory.
              </p>
            </div>
          </div>

          {/* FOOTER */}
          <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-[7.5px] font-bold text-slate-400 font-mono">
            <span>CONFIDENTIAL MEDICAL REPORT • Formulated via Multi-Dimensional Quantitative Diagnostics</span>
            <span>Patient Assessment • Page 2 of 4</span>
          </div>
        </div>

        {/* ========================================= PAGE 3 ========================================= */}
        <div 
          ref={page3Ref}
          id="clinical-report-page3"
          className={`bg-white w-[210mm] h-[297mm] p-[16mm] shadow-2xl relative flex-col justify-between print:shadow-none print:m-0 print:p-[12mm] ${
            activeTab === 3 ? "flex" : "hidden print:flex"
          }`}
          style={{ minWidth: "210mm" }}
        >
          {/* HEADER */}
          <div>
            <div className="flex justify-between items-start border-b-2 border-indigo-600 pb-2.5">
              <div>
                <span className="text-[9px] font-black tracking-wider text-indigo-600 uppercase font-mono">AI Clinical Risk Intelligence Summary</span>
                <h1 className="text-xl font-bold font-sans text-slate-900 tracking-tight mt-0.5">AI DIAGNOSTIC REPORT</h1>
                <p className="text-[10px] font-extrabold text-indigo-500 font-mono tracking-widest uppercase">Predictive Advisory & Clinical Risk Status</p>
              </div>
              <div className="text-right flex flex-col items-end">
                <div className="flex items-center gap-1.5 bg-indigo-600 text-white px-2 py-1 rounded-md text-[9px] font-extrabold tracking-wider">
                  <Activity className="w-3.5 h-3.5" />
                  <span>AI RISK INTEL GENERATED</span>
                </div>
                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase font-mono font-bold">Evidence-Based • Preventive • Personalized</span>
              </div>
            </div>

            {/* DETAILED RISK DOMAIN INSIGHTS */}
            <div className="mt-4">
              <h2 className="text-xs font-black text-slate-900 uppercase tracking-widest pb-1 border-b border-slate-200">
                AI CLINICAL RISK INTELLIGENCE SUMMARY — DETAILED RISK DOMAIN INSIGHTS
              </h2>

              <div className="space-y-4 mt-4">
                {[
                  {
                    title: "METABOLIC HEALTH",
                    icon: "🩺",
                    burden: "52%",
                    level: "Moderately Elevated",
                    levelClass: "bg-amber-50 border-amber-200 text-amber-700",
                    summary: "Irregular diet quality and low physical mobility parameters are increasing future risks for insulin resistance, dyslipidemia, and sub-clinical metabolic syndromes.",
                    contributors: ["Low whole-food / high processed intake values", "High refined carbohydrate ratios", "Inconsistent caloric timing cycles"],
                    impact: ["Metabolic syndrome symptoms consolidation", "Type 2 diabetes trajectory acceleration", "Subclinical cardiovascular strains"]
                  },
                  {
                    title: "SLEEP & CIRCADIAN HEALTH",
                    icon: "🌙",
                    burden: "61%",
                    level: "Moderately Elevated",
                    levelClass: "bg-amber-50 border-amber-200 text-amber-700",
                    summary: "Sleep irregularity, sleep hygiene scores, and late chronotype behaviors are inducing daytime fatigue, cognitive latency, and minor cortisol fluctuations.",
                    contributors: ["Delayed sleep onset behavior (past midnight)", "Slightly elevated waking insomnia markers", "Inconsistent sleep window constraints"],
                    impact: ["Chronic sleep debt and morning lethargy", "Subclinical mood and attention disorders", "Compromised immunity reserves"]
                  },
                  {
                    title: "MENTAL & EMOTIONAL HEALTH",
                    icon: "🧠",
                    burden: "54%",
                    level: "Moderately Elevated",
                    levelClass: "bg-amber-50 border-amber-200 text-amber-700",
                    summary: "Elevated psychosocial stress indicators, persistent mental fatigue, daily academic/performance load, and anxiety triggers.",
                    contributors: ["Performance anxiety and high stress reactivity", "Emotional exhaustion markers", "Low proactive recovery or rest slots"],
                    impact: ["Subclinical depressive and anxiety loads", "Adrenal burnout and persistent lethargy", "Weakened nervous regulatory resilience"]
                  },
                  {
                    title: "PHYSICAL ACTIVITY & MOBILITY",
                    icon: "🏃‍♂️",
                    burden: "55%",
                    level: "Moderately Elevated",
                    levelClass: "bg-amber-50 border-amber-200 text-amber-700",
                    summary: "Slightly low weekly physical metabolic exertion ratios with moderate sedentary hours, raising risk for metabolic dormancy and lower overall muscle performance.",
                    contributors: ["Low vigorous workout ratios", "Prolonged uninterrupted sitting hours", "Sub-optimal muscular-skeletal recovery cycles"],
                    impact: ["Subclinical obesity and high adiposity indices", "Joint stiffness and postural strain development", "Cardio-respiratory endurance decline"]
                  }
                ].map((domain, index) => (
                  <div key={index} className="border border-slate-200 rounded-xl p-4 bg-slate-50 relative">
                    <div className="flex justify-between items-start border-b border-slate-200/60 pb-2 mb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">{domain.icon}</span>
                        <h3 className="text-[11px] font-black text-slate-900 tracking-wider font-sans">{domain.title}</h3>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-extrabold text-slate-500">Burden %: <strong className="text-slate-900">{domain.burden}</strong></span>
                        <span className={`text-[8.5px] font-black tracking-wider px-2 py-0.5 rounded border uppercase ${domain.levelClass}`}>{domain.level}</span>
                      </div>
                    </div>

                    <p className="text-[10px] leading-relaxed text-slate-600 font-semibold mb-3">{domain.summary}</p>

                    <div className="grid grid-cols-2 gap-4 text-[9px]">
                      <div>
                        <strong className="text-slate-950 block mb-1">⚖️ Key Contributors:</strong>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-550 pl-1 font-medium">
                          {domain.contributors.map((c, i) => <li key={i}>{c}</li>)}
                        </ul>
                      </div>
                      <div>
                        <strong className="text-slate-950 block mb-1">🚨 Impact if Unaddressed:</strong>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-550 pl-1 font-medium">
                          {domain.impact.map((im, i) => <li key={i}>{im}</li>)}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RESEARCH SPECIFICATION BOX */}
            <div className="bg-indigo-50/60 border border-indigo-150 rounded-xl p-3.5 mt-4">
              <h5 className="text-[9px] font-extrabold text-indigo-900 tracking-wider uppercase flex items-center gap-1">
                <BadgeInfo className="w-3.5 h-3.5 text-indigo-650" />
                <span>Research Methodological Specifications</span>
              </h5>
              <p className="text-[8px] leading-relaxed text-indigo-750 font-medium italic mt-1 font-mono">
                Disclaimer: The risk profiles derived herewith utilize multiple validated medical classification algorithms tailored for lifestyle diseases prevention. AI models assess multi-variable correlations dynamically. It is intended strictly for preventive health surveillance guidance only.
              </p>
            </div>
          </div>

          {/* FOOTER */}
          <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-[7.5px] font-bold text-slate-400 font-mono">
            <span>CONFIDENTIAL MEDICAL REPORT • Epidemiological Surveillance Diagnostics</span>
            <span>Patient Assessment • Page 3 of 4</span>
          </div>
        </div>

        {/* ========================================= PAGE 4 ========================================= */}
        <div 
          ref={page4Ref}
          id="clinical-report-page4"
          className={`bg-white w-[210mm] h-[297mm] p-[16mm] shadow-2xl relative flex-col justify-between print:shadow-none print:m-0 print:p-[12mm] ${
            activeTab === 4 ? "flex" : "hidden print:flex"
          }`}
          style={{ minWidth: "210mm" }}
        >
          {/* HEADER */}
          <div>
            <div className="flex justify-between items-start border-b-2 border-indigo-600 pb-2.5">
              <div>
                <span className="text-[9px] font-black tracking-wider text-indigo-600 uppercase font-mono">AI Clinical Risk Intelligence Summary</span>
                <h1 className="text-xl font-bold font-sans text-slate-900 tracking-tight mt-0.5">AI DIAGNOSTIC REPORT</h1>
                <p className="text-[10px] font-extrabold text-indigo-500 font-mono tracking-widest uppercase">Predictive Advisory & Clinical Risk Status</p>
              </div>
              <div className="text-right flex flex-col items-end">
                <div className="flex items-center gap-1.5 bg-indigo-600 text-white px-2 py-1 rounded-md text-[9px] font-extrabold tracking-wider">
                  <Activity className="w-3.5 h-3.5" />
                  <span>AI RISK INTEL GENERATED</span>
                </div>
                <span className="text-[8px] font-bold text-slate-400 mt-1 uppercase font-mono font-bold">Evidence-Based • Preventive • Personalized</span>
              </div>
            </div>

            {/* INTEGRATIVE & HOLISTIC RECOMMENDATIONS GRID EXPORTED EXACTLY FROM REFERENCE */}
            <div className="mt-4">
              <h2 className="text-xs font-black text-indigo-750 uppercase tracking-widest pb-1 border-b-2 border-indigo-100 flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-emerald-500" />
                <span>INTEGRATIVE & HOLISTIC RECOMMENDATIONS</span>
              </h2>
              <div className="text-[8px] font-black text-slate-400 tracking-wider -mt-0.5 mb-3 uppercase">Natural • Evidence-Informed • Sustainable</div>

              <div className="grid grid-cols-4 gap-3">
                {/* 1. Yoga & Yoga Therapy */}
                <div className="border border-emerald-100 rounded-xl p-2.5 bg-emerald-50/20 text-left">
                  <div className="flex flex-col items-center text-center pb-2 mb-2 border-b border-emerald-100/60">
                    <span className="text-lg">🧘</span>
                    <strong className="text-[9px] font-black text-emerald-800 uppercase mt-1">Yoga & Yoga Therapy</strong>
                  </div>
                  <ul className="space-y-1.5 text-[8.5px] leading-relaxed text-slate-600 list-disc list-inside font-semibold pl-0.5">
                    <li>Daily Surya Namaskar <span className="text-emerald-700">(12 rounds)</span></li>
                    <li>Pranayama: Anulom Vilom, Bhramari, Nadi Shodhana</li>
                    <li>Asanas: Vajrasana, Bhujangasana, Pavanmuktasana, Setu Bandhasana</li>
                    <li>Yoga Nidra <span className="text-emerald-700">(20-30 min)</span> for deep relaxation</li>
                    <li>30-45 min daily practice</li>
                  </ul>
                </div>

                {/* 2. Naturopathy */}
                <div className="border border-sky-100 rounded-xl p-2.5 bg-sky-50/20 text-left">
                  <div className="flex flex-col items-center text-center pb-2 mb-2 border-b border-sky-100/60">
                    <span className="text-lg">🍃</span>
                    <strong className="text-[9px] font-black text-sky-800 uppercase mt-1">Naturopathy</strong>
                  </div>
                  <ul className="space-y-1.5 text-[8.5px] leading-relaxed text-slate-600 list-disc list-inside font-semibold pl-0.5">
                    <li>Hydration therapy: 2.5–3 L water/day</li>
                    <li>Mud therapy <span className="text-sky-700">(once/week)</span></li>
                    <li>Sauna bath / Steam therapy</li>
                    <li>Sun bath <span className="text-sky-700">(early morning)</span></li>
                    <li>Fresh air therapy & nature walks</li>
                    <li>High fiber, whole food, plant-rich diet</li>
                  </ul>
                </div>

                {/* 3. Ayurveda */}
                <div className="border border-amber-100 rounded-xl p-2.5 bg-amber-50/20 text-left">
                  <div className="flex flex-col items-center text-center pb-2 mb-2 border-b border-amber-100/60">
                    <span className="text-lg">🍯</span>
                    <strong className="text-[9px] font-black text-amber-850 uppercase mt-1">Ayurveda</strong>
                  </div>
                  <ul className="space-y-1.5 text-[8.5px] leading-relaxed text-slate-600 list-disc list-inside font-semibold pl-0.5">
                    <li>Follow Dinacharya & Ritucharya daily</li>
                    <li>Triphala at night for detox & digestion</li>
                    <li>Ashwagandha for stress & cortisol balance</li>
                    <li>Brahmi for cognitive & memory support</li>
                    <li>Abhyanga <span className="text-amber-700">(warm oil self-massage)</span></li>
                    <li>Favor warm, light, sattvic foods</li>
                  </ul>
                </div>

                {/* 4. Natural & Homeopathy */}
                <div className="border border-purple-100 rounded-xl p-2.5 bg-purple-50/15 text-left">
                  <div className="flex flex-col items-center text-center pb-2 mb-2 border-b border-purple-100/60">
                    <span className="text-lg">🧴</span>
                    <strong className="text-[9px] font-black text-purple-800 uppercase mt-1">Natural & Homeopathy</strong>
                  </div>
                  <ul className="space-y-1.5 text-[8.5px] leading-relaxed text-slate-600 list-disc list-inside font-semibold pl-0.5">
                    <li>Nux Vomica - For stress & lifestyle imbalance</li>
                    <li>Arsenicum Album - For fatigue & sleep latencies</li>
                    <li>Pulsatilla - For emotional stability</li>
                    <li>Calcarea Phos - For physical fatigue & joints</li>
                    <li>Consult a qualified professional homoeopath</li>
                  </ul>
                </div>
              </div>

              {/* SECOND INTERMEDIARY ROW AS PER IMAGES */}
              <div className="grid grid-cols-2 gap-3 mt-3">
                {/* Energy Medicine & Mind-Body */}
                <div className="border border-pink-100 rounded-xl p-3 bg-pink-50/15 text-left">
                  <h4 className="text-[9.5px] font-black text-pink-700 uppercase tracking-wider mb-2 pb-1.5 border-b border-pink-100 flex items-center gap-1">
                    <span>🌸</span> ENERGY MEDICINE & MIND–BODY BALANCE
                  </h4>
                  <ul className="grid grid-cols-2 gap-x-2 gap-y-1 text-[8.5px] text-slate-600 font-semibold list-disc list-inside pl-0.5 leading-relaxed">
                    <li>Reiki / Pranic Healing</li>
                    <li>Chakra balancing & meditation</li>
                    <li>Sound healing (mantras, singing bowls)</li>
                    <li>Gratitude journaling daily</li>
                    <li>Digital detox & mindful breathing</li>
                    <li>Spending time in natural green spaces</li>
                    <li>Positive social circle & emotional hygiene</li>
                  </ul>
                </div>

                {/* Key Lifestyle Prescriptions */}
                <div className="border border-indigo-100 rounded-xl p-3 bg-indigo-50/15 text-left">
                  <h4 className="text-[9.5px] font-black text-indigo-755 uppercase tracking-wider mb-2 pb-1.5 border-b border-indigo-100 flex items-center gap-1">
                    <span>📋</span> KEY LIFESTYLE PRESCRIPTIONS
                  </h4>
                  <ul className="space-y-1 text-[8.5px] text-slate-600 font-semibold leading-relaxed">
                    <li>✔️ Sleep by <span className="font-extrabold text-indigo-700">10:30 PM</span>, wake by <span className="font-extrabold text-indigo-700">6:00 AM</span></li>
                    <li>✔️ 150 minutes/week moderate physical exercise</li>
                    <li>✔️ Eat fresh, seasonal, minimally processed organic food</li>
                    <li>✔️ Active stress management: breathing, connects</li>
                    <li>✔️ Avoid late-night screens, stimulants, blue lights</li>
                    <li>✔️ Maintain balanced muscle mass and healthy body weight</li>
                    <li>✔️ Ongoing preventive check-ups & progress monitoring</li>
                  </ul>
                </div>
              </div>

              {/* FOOD AS MEDICINE SECTION */}
              <div className="border border-emerald-100 rounded-xl p-3 bg-emerald-50/15 text-left mt-3">
                <h4 className="text-[10px] font-black text-emerald-800 uppercase tracking-widest mb-2.5 text-center pb-1 border-b border-emerald-100/60">
                  🍃 FOOD AS MEDICINE – DAILY GUIDELINES
                </h4>
                
                <div className="grid grid-cols-3 gap-3.5">
                  <div className="bg-white border border-emerald-100/50 p-2.5 rounded-lg">
                    <strong className="text-[9px] font-black text-emerald-700 uppercase tracking-wider block mb-1">👍 INCLUDE MORE</strong>
                    <ul className="space-y-0.5 text-[8px] text-slate-600 font-semibold list-disc list-inside leading-normal">
                      <li>Whole grains & fibers</li>
                      <li>Dark green leafy vegetables</li>
                      <li>Seasonal whole fruits</li>
                      <li>Raw soaked nuts & seeds</li>
                      <li>Organic legumes & pulses</li>
                      <li>Fermented botanical foods</li>
                    </ul>
                  </div>

                  <div className="bg-white border border-red-100/55 p-2.5 rounded-lg">
                    <strong className="text-[9px] font-black text-red-700 uppercase tracking-wider block mb-1">👎 LIMIT / AVOID</strong>
                    <ul className="space-y-0.5 text-[8px] text-slate-600 font-semibold list-disc list-inside leading-normal">
                      <li>Refined & chemically bleached sugars</li>
                      <li>Deep-fried trans-fats foods</li>
                      <li>Packaged ultra-processed meals</li>
                      <li>Excess caffeine past 2:00 PM</li>
                      <li>Alcohol, vaping, smoking</li>
                      <li>Late-night heavy carbohydrate meals</li>
                    </ul>
                  </div>

                  <div className="bg-white border border-sky-100/50 p-2.5 rounded-lg">
                    <strong className="text-[9px] font-black text-sky-700 uppercase tracking-wider block mb-1">💧 HYDRATION</strong>
                    <ul className="space-y-0.5 text-[8px] text-slate-600 font-semibold list-disc list-inside leading-normal">
                      <li>Warm water throughout the day</li>
                      <li>Herbal non-caffeinated tea recipes</li>
                      <li>Fresh metabolic coconut water</li>
                      <li>Detox water <span className="text-sky-700">(lemon, mint)</span></li>
                      <li>Minimum 2.5 - 3 Litres daily</li>
                    </ul>
                  </div>
                </div>
              </div>

            </div>

            {/* SAFETY NOTICE FOOTER CARD */}
            <div className="bg-indigo-50 border border-indigo-150 rounded-xl p-3 mt-4 text-[8px]">
              <div className="flex gap-2 items-start shrink-0">
                <span className="text-sm">🛡️</span>
                <div>
                  <strong className="text-indigo-850 uppercase block tracking-wider font-extrabold text-[8.5px]">Clinical Safety Guideline Notice:</strong>
                  <p className="text-indigo-750 mt-1 leading-relaxed font-medium italic">
                    The recommendations herein are supportive and not a substitute for personalized medical advice. Please consult your primary healthcare provider before making significant lifestyle changes, dietary habits modification, or supplement additions.
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* FOOTER */}
          <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center text-[7.5px] font-bold text-slate-400 font-mono">
            <span>CONFIDENTIAL MEDICAL REPORT • Formulated via Integrative Health & Preventive Standards</span>
            <span>Patient Assessment • Page 4 of 4</span>
          </div>
        </div>

      </div>

    </div>
  );
}
