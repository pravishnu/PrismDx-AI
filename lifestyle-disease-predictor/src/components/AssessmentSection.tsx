import React, { useState, useEffect } from "react";
import { User, PersonalDetails, QuestionnaireMeta, ClinicalQuestion, QuestionnaireResponse } from "../types";
import { CLINICAL_QUESTIONNAIRES, SECTION_2_METAS } from "../questionnairesData";
import { Lock, Unlock, FileSignature, CheckCircle, BrainCircuit, Clipboard, HelpCircle, Send, X, ArrowLeft, Heart, Loader2, Check, Sparkles } from "lucide-react";

// Color maps and aesthetics based on clinical category
const getCategoryStyles = (category: string, theme: string = "dark") => {
  const norm = (category || "").toLowerCase();
  const isLight = theme === "light";
  if (norm.includes("lifestyle")) {
    return {
      bg: isLight ? "bg-amber-100 text-amber-900 border-amber-300" : "bg-amber-500/10 text-amber-300 border-amber-500/30",
      accentGradient: "from-amber-500 to-amber-600",
      lightAccent: isLight ? "bg-amber-100 text-amber-900 border-amber-300" : "bg-amber-500/15 text-amber-200 border-amber-500/20",
      ringColor: "ring-amber-500/30",
      borderColor: isLight ? "border-amber-400" : "border-amber-500/40",
      bgHover: isLight ? "hover:border-amber-500 hover:bg-amber-50" : "hover:border-amber-500/50 hover:bg-amber-500/5",
      textColor: isLight ? "text-amber-900 font-bold" : "text-amber-300"
    };
  }
  if (norm.includes("sleep")) {
    return {
      bg: isLight ? "bg-sky-100 text-sky-900 border-sky-300" : "bg-violet-500/10 text-violet-300 border-violet-500/30",
      accentGradient: isLight ? "from-sky-500 to-sky-600" : "from-violet-500 to-violet-600",
      lightAccent: isLight ? "bg-sky-100 text-sky-900 border-sky-305" : "bg-violet-500/15 text-violet-200 border-violet-500/20",
      ringColor: isLight ? "ring-sky-500/30" : "ring-violet-500/30",
      borderColor: isLight ? "border-sky-400" : "border-violet-500/40",
      bgHover: isLight ? "hover:border-sky-500 hover:bg-sky-50" : "hover:border-violet-500/50 hover:bg-violet-500/5",
      textColor: isLight ? "text-sky-900 font-bold" : "text-violet-300"
    };
  }
  if (norm.includes("psych")) {
    return {
      bg: isLight ? "bg-rose-100 text-rose-900 border-rose-300" : "bg-rose-500/10 text-rose-300 border-rose-500/30",
      accentGradient: "from-rose-500 to-rose-600",
      lightAccent: isLight ? "bg-rose-100 text-rose-900 border-rose-300" : "bg-rose-500/15 text-rose-200 border-rose-500/20",
      ringColor: "ring-rose-500/30",
      borderColor: isLight ? "border-rose-400" : "border-rose-500/40",
      bgHover: isLight ? "hover:border-rose-500 hover:bg-rose-50" : "hover:border-rose-500/50 hover:bg-rose-500/5",
      textColor: isLight ? "text-rose-900 font-bold" : "text-rose-300"
    };
  }
  if (norm.includes("physio")) {
    return {
      bg: isLight ? "bg-emerald-100 text-emerald-900 border-emerald-300" : "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
      accentGradient: "from-emerald-500 to-emerald-600",
      lightAccent: isLight ? "bg-emerald-100 text-emerald-900 border-emerald-305" : "bg-emerald-500/15 text-emerald-200 border-emerald-500/20",
      ringColor: "ring-emerald-500/30",
      borderColor: isLight ? "border-emerald-400" : "border-emerald-500/40",
      bgHover: isLight ? "hover:border-emerald-505 hover:bg-emerald-50" : "hover:border-emerald-500/50 hover:bg-emerald-500/5",
      textColor: isLight ? "text-emerald-900 font-bold" : "text-emerald-300"
    };
  }
  return {
    bg: isLight ? "bg-indigo-100 text-indigo-900 border-indigo-300" : "bg-indigo-500/10 text-indigo-300 border-indigo-500/30",
    accentGradient: "from-indigo-500 to-indigo-600",
    lightAccent: isLight ? "bg-indigo-100 text-indigo-900 border-indigo-301" : "bg-indigo-505/15 text-indigo-200 border-indigo-500/20",
    ringColor: "ring-indigo-500/30",
    borderColor: isLight ? "border-indigo-404" : "border-indigo-500/40",
    bgHover: isLight ? "hover:border-indigo-505 hover:bg-indigo-50" : "hover:border-indigo-500/50 hover:bg-indigo-500/5",
    textColor: isLight ? "text-indigo-900 font-bold" : "text-indigo-305"
  };
};

interface AssessmentSectionProps {
  user: User;
  personalDetails: PersonalDetails;
  pastRecords: any[];
  onComplete: (responses: Record<string, QuestionnaireResponse>, prediction: any) => void;
  onBack: () => void;
  theme?: "light" | "dark";
}

export default function AssessmentSection({
  user,
  personalDetails,
  pastRecords,
  onComplete,
  onBack,
  theme = "dark"
}: AssessmentSectionProps) {
  const [section, setSection] = useState<1 | 2>(1);
  const [currentQuestionnaireIndex, setCurrentQuestionnaireIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, Record<string, number>>>({}); // { questionnaireId: { qId: number } }
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string>("");

  // Chatbot State
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [chatPrompt, setChatPrompt] = useState<string>("");
  const [chatHistory, setChatHistory] = useState<{ sender: "user" | "bot"; text: string }[]>([
    { sender: "bot", text: "Hello! I am your AI Clinical Tutor. Ask me any questions about questionnaire terms, clinical scales, or grading guidelines." }
  ]);
  const [chatLoading, setChatLoading] = useState<boolean>(false);

  // Active list based on Section 1 or Section 2 selection
  const questionnairesList: QuestionnaireMeta[] = (section === 1 ? CLINICAL_QUESTIONNAIRES : SECTION_2_METAS);
  const activeQuestionnaire = questionnairesList[currentQuestionnaireIndex] || questionnairesList[0];

  // Map of locks for active student user
  const [locks, setLocks] = useState<Record<string, { locked: boolean; unlockAt: string; daysRemaining: number }>>({});
  const [bypassLocks, setBypassLocks] = useState<boolean>(false);

  // Compute dynamic questionnaire locks
  useEffect(() => {
    const lockMap: Record<string, { locked: boolean; unlockAt: string; daysRemaining: number }> = {};
    
    // Find chronological latest record submitted by this user in this section
    const studentRecordsInThisSection = pastRecords.filter(
      (rec) => rec.userId === user.id && Number(rec.section) === Number(section)
    );
    
    let latestSubmissionTime: number | null = null;
    studentRecordsInThisSection.forEach((rec) => {
      const t = new Date(rec.createdAt).getTime();
      if (!latestSubmissionTime || t > latestSubmissionTime) {
        latestSubmissionTime = t;
      }
    });

    if (latestSubmissionTime) {
      questionnairesList.forEach((q) => {
        // Enforce the configure cooldown (e.g., 30 days for NCD steps, etc.)
        const lockDurationMs = q.lockDurationDays * 24 * 60 * 60 * 1000;
        const unlockTime = latestSubmissionTime! + lockDurationMs;
        const remainingMs = unlockTime - Date.now();

        if (remainingMs > 0) {
          const daysRemaining = Math.max(1, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));
          lockMap[q.id] = {
            locked: true,
            unlockAt: new Date(unlockTime).toISOString(),
            daysRemaining,
          };
        }
      });
    }

    setLocks(lockMap);
  }, [pastRecords, user.id, section, questionnairesList]);

  // Handle question response select
  const handleSelectOption = (qId: string, value: number) => {
    setValidationError("");
    setAnswers((prev) => ({
      ...prev,
      [activeQuestionnaire.id]: {
        ...(prev[activeQuestionnaire.id] || {}),
        [qId]: value
      }
    }));
  };

  // Chatbot submit
  const sendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatPrompt.trim()) return;

    const userText = chatPrompt.trim();
    setChatHistory((prev) => [...prev, { sender: "user", text: userText }]);
    setChatPrompt("");
    setChatLoading(true);

    try {
      const activeAnswers = answers[activeQuestionnaire.id] || {};
      const res = await fetch("/api/gemini/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: userText,
          currentQuestionnaire: activeQuestionnaire.name,
          contextAnswers: activeAnswers
        })
      });

      const data = await res.json();
      setChatHistory((prev) => [...prev, { sender: "bot", text: data.text }]);
    } catch (err) {
      setChatHistory((prev) => [...prev, { sender: "bot", text: "I encountered a mild network synchronization delay. Please proceed safely with the questionnaire." }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Proceed to next questionnaire or submit final assessment
  const handleNext = async () => {
    const isActuallyLocked = !bypassLocks && locks[activeQuestionnaire.id]?.locked;
    
    // Check validation ONLY if active questionnaire is not locked
    if (!isActuallyLocked) {
      const activeAnswers = answers[activeQuestionnaire.id] || {};
      const missing = activeQuestionnaire.questions.some(q => activeAnswers[q.id] === undefined);

      if (missing) {
        setValidationError("CRITICAL WARNING: All clinical items must be answered. Missing responses interfere with epidemiology calculations.");
        return;
      }
    }

    setValidationError("");

    if (currentQuestionnaireIndex < questionnairesList.length - 1) {
      setCurrentQuestionnaireIndex((prev) => prev + 1);
    } else {
      // Reached conclusion of all questionnaires
      await handleSubmitFinalAssessment();
    }
  };

  const handlePrev = () => {
    setValidationError("");
    if (currentQuestionnaireIndex > 0) {
      setCurrentQuestionnaireIndex((prev) => prev - 1);
    }
  };

  // Submit complete responses and trigger high-grade AI Prediction
  const handleSubmitFinalAssessment = async () => {
    setSubmitting(true);
    setValidationError("");

    try {
      // Filter out locked questionnaires
      const validSubmissions: Record<string, QuestionnaireResponse> = {};

      questionnairesList.forEach((q) => {
        const isLocked = !bypassLocks && locks[q.id]?.locked;
        if (isLocked) return; // Skip locked scales

        const activeAns = answers[q.id] || {};
        
        // Calculate raw clinical scoring and meta
        let totalScore = 0;
        let maxScore = 0;
        
        q.questions.forEach((question) => {
          const score = activeAns[question.id] || 0;
          totalScore += score;
          const maxOptScore = Math.max(...question.options.map(o => o.value));
          maxScore += maxOptScore;
        });

        let interpretation = "Normal bounds";
        if (totalScore / maxScore >= 0.7) interpretation = "Severely Elevated";
        else if (totalScore / maxScore >= 0.4) interpretation = "Moderately Elevated";

        validSubmissions[q.id] = {
          questionnaireId: q.id,
          answers: activeAns,
          score: totalScore,
          maxScore,
          interpretation,
          submittedAt: new Date().toISOString()
        };
      });

      if (Object.keys(validSubmissions).length === 0) {
        throw new Error("No active questionnaires answered. All clinical scales in this section are currently locked.");
      }

      // 1. Hit Gemini Predict Endpoint
      const predRes = await fetch("/api/gemini/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          responses: validSubmissions,
          section
        })
      });

      const predData = await predRes.json();
      if (!predRes.ok) {
        throw new Error(predData.error || "Clinical prediction failure");
      }

      // 2. Submit record to Local DB File
      const submitRes = await fetch("/api/assessment/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          section,
          responses: validSubmissions,
          aiPrediction: predData.prediction
        })
      });

      if (!submitRes.ok) {
        throw new Error("Local session storage was unable to write records");
      }

      // 3. Optional Auto Google Sheets synchronization
      const storedSpreadsheetId = localStorage.getItem("google_sheets_spreadsheet_id");
      const autoSyncSheet = localStorage.getItem("google_sheets_autosync") !== "false";
      const gToken = localStorage.getItem("google_sheets_token");

      if (storedSpreadsheetId && autoSyncSheet && gToken) {
        try {
          const recordToSync = {
            userId: user.id,
            responses: validSubmissions,
            aiPrediction: predData.prediction,
            createdAt: new Date().toISOString()
          };
          const usersMap = { [user.id]: user };
          const pDetailsMap = { [user.id]: personalDetails };

          const { syncRecordsToSpreadsheet } = await import("../utils/googleSheets");
          await syncRecordsToSpreadsheet(gToken, storedSpreadsheetId, [recordToSync], pDetailsMap, usersMap);
          console.log("Successfully auto-synced newly submitted assessment to Google Sheets");
        } catch (sheetErr) {
          console.warn("Real-time clinical sheets sync output notice (normal session expiration check):", sheetErr);
        }
      }

      // Proceed to the result section
      onComplete(validSubmissions, predData.prediction);
    } catch (err: any) {
      setValidationError(err.message || "Failed finalizing assessment values.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent py-12 px-6 text-white flex flex-col justify-center relative">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_80%,rgba(99,102,241,0.05),transparent_50%)] pointer-events-none" />

      <div className="max-w-4xl mx-auto w-full">
        {/* Nav Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-400 transition duration-205 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Profile Intake</span>
          </button>
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Section Triage */}
            <div className="flex items-center gap-2 bg-slate-900/40 border border-white/10 p-1.5 rounded-2xl shadow-sm">
              <span className="text-[10px] font-mono text-indigo-305 font-bold px-1.5">Section Triage:</span>
              <div className="flex bg-slate-950/65 border border-white/10 p-0.5 rounded-lg">
                <button
                  onClick={() => { setSection(1); setCurrentQuestionnaireIndex(0); setValidationError(""); }}
                  className={`text-[10px] font-bold px-3 py-1 rounded-md transition cursor-pointer ${section === 1 ? "bg-indigo-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"}`}
                >
                  1. Comprehensive (All)
                </button>
                <button
                  onClick={() => { setSection(2); setCurrentQuestionnaireIndex(0); setValidationError(""); }}
                  className={`text-[10px] font-bold px-3 py-1 rounded-md transition cursor-pointer ${section === 2 ? "bg-indigo-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"}`}
                >
                  2. Particular (Chosen)
                </button>
              </div>
            </div>

            {/* Lock Protocol Override Toggle */}
            <div className="flex items-center gap-2 bg-slate-900/40 border border-white/10 p-1.5 rounded-2xl shadow-sm">
              <span className="text-[10px] font-mono text-indigo-305 font-bold px-1.5">Lock Protocol:</span>
              <div className="flex bg-slate-950/65 border border-white/10 p-0.5 rounded-lg">
                <button
                  onClick={() => { setBypassLocks(false); setValidationError(""); }}
                  className={`text-[10px] font-bold px-3 py-1 rounded-md transition cursor-pointer flex items-center gap-1 ${!bypassLocks ? "bg-indigo-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"}`}
                >
                  <Lock className="w-2.5 h-2.5" />
                  <span>On</span>
                </button>
                <button
                  onClick={() => { setBypassLocks(true); setValidationError(""); }}
                  className={`text-[10px] font-bold px-3 py-1 rounded-md transition cursor-pointer flex items-center gap-1 ${bypassLocks ? "bg-teal-600 text-white font-bold" : "text-slate-400 hover:text-slate-200"}`}
                >
                  <Unlock className="w-2.5 h-2.5" />
                  <span>Off (Unlocked)</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Global Progress Indicator */}
        {(() => {
          const activeStyles = getCategoryStyles(activeQuestionnaire.category, theme);
          return (
            <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 p-6 rounded-3xl mb-8 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-950/60 border-b border-white/5"></div>
              <div className="flex items-center justify-between text-xs text-slate-400 mb-3 ml-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-r ${activeStyles.accentGradient} animate-pulse`} />
                  <span className={`font-mono ${activeStyles.textColor} uppercase font-bold text-[10px] tracking-wider`}>
                    Clinical Progress: {currentQuestionnaireIndex + 1} of {questionnairesList.length}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-bold bg-slate-950 border border-white/5 text-slate-350 px-2.5 py-1 rounded-lg">
                  {Math.round(((currentQuestionnaireIndex) / questionnairesList.length) * 100)}% Completed
                </span>
              </div>
              <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden p-[1px] border border-white/10">
                <div
                  className={`bg-gradient-to-r ${activeStyles.accentGradient} h-full rounded-full transition-all duration-300 shadow-xs`}
                  style={{ width: `${((currentQuestionnaireIndex + 1) / questionnairesList.length) * 100}%` }}
                />
              </div>
              
              {/* Quick jumps */}
              <div className="flex gap-1.5 mt-5 overflow-x-auto pb-1.5 max-w-full scrollbar-thin">
                {questionnairesList.map((q, idx) => {
                  const isLocked = !bypassLocks && locks[q.id]?.locked;
                  const isActive = idx === currentQuestionnaireIndex;
                  const hasAnswers = answers[q.id] && Object.keys(answers[q.id]).length === q.questions.length;
                  const qStyles = getCategoryStyles(q.category, theme);

                  return (
                    <button
                      key={q.id}
                      onClick={() => { setCurrentQuestionnaireIndex(idx); setValidationError(""); }}
                      className={`flex-shrink-0 px-3 py-1.5 text-[9px] font-bold font-mono rounded-lg tracking-wider flex items-center gap-1.5 transition duration-150 select-none cursor-pointer border ${
                        isActive
                          ? "bg-slate-100 text-slate-950 border-white shadow-md"
                          : isLocked
                          ? "bg-slate-950/40 text-slate-500 border-red-500/10 cursor-not-allowed opacity-50"
                          : hasAnswers
                          ? `${qStyles.bg} border-emerald-500/30 font-bold bg-emerald-500/15`
                          : "bg-slate-950 text-slate-400 border-white/10 hover:text-white hover:bg-slate-900"
                      }`}
                    >
                      {isLocked ? (
                        <Lock className="w-2.5 h-2.5 text-red-400" />
                      ) : hasAnswers ? (
                        <CheckCircle className="w-3 h-3 text-emerald-400 fill-emerald-950" />
                      ) : (
                        <span className="w-1.5 h-1.5 bg-slate-600 rounded-full" />
                      )}
                      <span>{q.id.toUpperCase()}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Core Questionnaire Assessment Segment */}
        {(() => {
          const activeStyles = getCategoryStyles(activeQuestionnaire.category, theme);
          return (
            <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-3xl shadow-2xl overflow-hidden relative">
              {/* Accent colored top strip for category visual theme */}
              <div className={`h-1.5 w-full bg-gradient-to-r ${activeStyles.accentGradient}`} />

              <div className="p-6 md:p-10 space-y-8">
                {/* Top Info */}
                <div className="flex flex-col md:flex-row md:items-start justify-between border-b border-white/10 pb-6 gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[9px] font-mono tracking-wider font-extrabold uppercase py-1 px-2.5 rounded-md border flex items-center gap-1.5 ${activeStyles.lightAccent}`}>
                        <Sparkles className="w-2.5 h-2.5 animate-pulse" />
                        <span>{activeQuestionnaire.category} Standard</span>
                      </span>
                      {!bypassLocks && locks[activeQuestionnaire.id]?.locked && (
                        <span className="text-[9px] font-mono tracking-wider font-extrabold uppercase py-1 px-2.5 bg-rose-950/50 text-rose-300 border border-rose-500/20 rounded-md flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5 text-rose-450" />
                          <span>Cooldown: {locks[activeQuestionnaire.id]?.daysRemaining} d</span>
                        </span>
                      )}
                    </div>
                    <h2 className="text-2.5xl font-extrabold font-sans text-white tracking-tight mt-1">{activeQuestionnaire.name}</h2>
                    <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">{activeQuestionnaire.description}</p>
                  </div>

                  <button
                    onClick={() => setChatOpen(true)}
                    type="button"
                    className="px-4.5 py-2.5 bg-slate-950 hover:bg-slate-900 border border-white/10 text-slate-300 hover:text-white text-xs font-bold rounded-2xl flex items-center gap-2 transition duration-150 self-start cursor-pointer shadow-md active:scale-95 whitespace-nowrap animate-pulse"
                  >
                    <BrainCircuit className="w-4.5 h-4.5 text-indigo-405" />
                    <span>Question Assistant</span>
                  </button>
                </div>

                {/* Locked Overlay warning */}
                {!bypassLocks && locks[activeQuestionnaire.id]?.locked ? (
                  <div className="py-12 text-center max-w-md mx-auto space-y-5">
                    <div className="mx-auto w-14 h-14 bg-rose-500/10 border border-rose-500/20 text-rose-550 rounded-2xl flex items-center justify-center">
                      <Lock className="w-6 h-6 text-rose-400" />
                    </div>
                    <h3 className="text-xl font-extrabold text-white">Standard Active Lock</h3>
                    <p className="text-slate-305 text-sm leading-relaxed">
                      To preserve accurate epidemiological data timelines, the {activeQuestionnaire.name} standard is configured with a <span className="text-indigo-400 font-bold">{activeQuestionnaire.lockDurationDays}-day</span> cooldown parameter. It is locked and marked as submitted.
                    </p>
                    <p className="text-sm font-mono text-teal-350 bg-teal-950/60 px-4 py-3 rounded-2xl border border-teal-500/30 inline-block font-bold shadow-lg">
                      Unlock Scheduled At: {new Date(locks[activeQuestionnaire.id].unlockAt).toLocaleDateString()} ({locks[activeQuestionnaire.id].daysRemaining} days remaining)
                    </p>
                    <div className="pt-4">
                      <button
                        onClick={handleNext}
                        className="px-6 py-2.5 bg-slate-800 border border-white/10 hover:border-indigo-500/30 text-white hover:bg-slate-705 rounded-xl text-xs transition font-semibold"
                      >
                        Skip Questionnaire & Proceed
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Active Questions Panel */
                  <div className="space-y-8">
                    {validationError && (
                      <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-xl font-medium">
                        {validationError}
                      </div>
                    )}

                    {activeQuestionnaire.questions.map((q: ClinicalQuestion, idx) => {
                      const selectedVal = answers[activeQuestionnaire.id]?.[q.id];
                      const isAnswered = selectedVal !== undefined;

                      return (
                        <div 
                          key={q.id} 
                          className={`group rounded-2xl border p-6 transition-all duration-300 relative overflow-hidden ${
                            isAnswered 
                              ? "bg-slate-950/40 border-teal-500/20 hover:border-teal-500/40 shadow-xs" 
                              : "bg-slate-950/80 border-white/5 hover:border-indigo-500/20 hover:shadow-xs"
                          }`}
                        >
                          {/* Visual left indicator ribbon to denote answer complete state */}
                          <div className={`absolute top-0 left-0 bottom-0 w-1.5 transition-all duration-300 ${
                            isAnswered 
                              ? "bg-teal-500" 
                              : "bg-slate-900 group-hover:bg-indigo-300"
                          }`} />

                          <div className="pl-1.5 space-y-4">
                            {/* Question Header */}
                            <div className="flex items-start justify-between gap-4">
                              <p className="text-sm md:text-[15px] font-sans font-semibold text-white leading-relaxed">
                                <span className={`inline-block font-mono text-[9px] font-extrabold tracking-wider mr-2 px-2 py-0.5 rounded-md uppercase ${
                                  isAnswered 
                                    ? "bg-teal-500/15 text-teal-300 border border-teal-500/20" 
                                    : "bg-slate-900 text-slate-400"
                                }`}>
                                  Q - {idx + 1}
                                </span>
                                {q.text} <span className="text-rose-500 font-extrabold">*</span>
                              </p>

                              {isAnswered && (
                                <div className="flex-shrink-0 bg-teal-500/20 text-teal-300 rounded-full p-1.5 border border-teal-500/30 shadow-inner flex items-center justify-center animate-fade-in">
                                  <Check className="w-3.5 h-3.5 stroke-[2.5px]" />
                                </div>
                              )}
                            </div>

                            {/* Option list: customizable with elegant visuals */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
                              {q.options.map((opt) => {
                                const isOptionActive = selectedVal === opt.value;
                                return (
                                  <button
                                    key={`${q.id}_${opt.value}`}
                                    type="button"
                                    onClick={() => handleSelectOption(q.id, opt.value)}
                                    className={`p-4 rounded-xl border text-xs leading-relaxed font-semibold text-left transition-all duration-200 cursor-pointer flex flex-col justify-between relative group/opt active:scale-[0.98] ${
                                      isOptionActive
                                        ? "border-indigo-500 bg-indigo-950/60 text-white shadow-lg ring-2 ring-indigo-500/20 font-bold"
                                        : "border-white/10 bg-slate-950 hover:bg-slate-900 hover:border-white/20 text-slate-300"
                                    }`}
                                  >
                                    <span className="block font-medium tracking-tight mb-4 pr-1.5">{opt.label}</span>
                                    
                                    <div className="flex items-center justify-between w-full mt-2 pt-2 border-t border-white/5">
                                      <span className={`text-[9px] font-mono tracking-wide font-extrabold px-2 py-0.5 rounded-full ${
                                        isOptionActive 
                                          ? "bg-indigo-500/20 text-indigo-300" 
                                          : "bg-slate-900 text-slate-400 group-hover/opt:bg-slate-800"
                                      }`}>
                                        Rating: {opt.value}
                                      </span>
                                      
                                      <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-all ${
                                        isOptionActive 
                                          ? "border-indigo-500 bg-indigo-500 text-white" 
                                          : "border-white/20 group-hover/opt:border-white/30"
                                      }`}>
                                        {isOptionActive && <Check className="w-3 h-3 text-slate-950 stroke-[3px]" />}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Assessment Navigator Controls */}
                    <div className="flex pt-8 mt-12 border-t border-white/10 justify-between items-center">
                      <button
                        onClick={handlePrev}
                        disabled={currentQuestionnaireIndex === 0}
                        className="px-5 py-3 bg-slate-950 hover:bg-slate-900 border border-white/10 text-slate-300 hover:text-white disabled:opacity-35 disabled:pointer-events-none rounded-2xl text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        Previous Category
                      </button>

                      <button
                        onClick={handleNext}
                        disabled={submitting}
                        className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-xs font-bold shadow-lg shadow-indigo-600/35 flex items-center gap-2 cursor-pointer disabled:opacity-50 transition active:scale-95"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-white" />
                            <span>Generating Expert AI Analysis...</span>
                          </>
                        ) : currentQuestionnaireIndex === questionnairesList.length - 1 ? (
                          <span className="flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 animate-pulse text-white/90" />
                            <span>Calculate Predictions & Submit</span>
                          </span>
                        ) : (
                          <span>Save & Proceed</span>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Informative scientific alert footer */}
        <p className="text-slate-500 text-[10px] text-center font-mono mt-6 leading-relaxed">
          SECURE ENCRYPTED EPIDEMIOLOGICAL DATASET • ALL INPUTS DIRECTLY DEPOSITED INTO PORT DATABASE
        </p>
      </div>

      {/* Floating AI Question Assistant Sidebar */}
      {chatOpen && (
        <div className="fixed inset-y-0 right-0 w-full sm:max-w-md bg-slate-950/95 backdrop-blur-md border-l border-white/10 shadow-2xl z-50 flex flex-col transform transition-transform duration-300 ease-in-out text-white">
          <div className="p-6 border-b border-white/10 bg-slate-900/60 flex items-center justify-between col-span-1">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-indigo-500/15 text-indigo-400 rounded-xl border border-indigo-500/20">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-white font-sans">AI Survey Assistant</h3>
                <p className="text-[10px] font-mono text-indigo-300 uppercase tracking-widest font-semibold">{activeQuestionnaire.name}</p>
              </div>
            </div>
            <button
              onClick={() => setChatOpen(false)}
              className="p-1.5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Chat List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-thin">
            {chatHistory.map((msg, index) => (
              <div
                key={index}
                className={`flex flex-col max-w-[85%] ${msg.sender === "user" ? "ml-auto items-end" : "items-start"}`}
              >
                <div
                  className={`p-3.5 rounded-2xl text-xs leading-normal font-sans ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white font-semibold rounded-tr-none"
                      : "bg-slate-900 text-slate-100 border border-white/10 rounded-tl-none font-medium"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono font-medium animate-pulse">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
                <span>AI is consulting clinical standards...</span>
              </div>
            )}
          </div>

          {/* Chat Form */}
          <form onSubmit={sendChatMessage} className="p-6 border-t border-white/10 bg-slate-950/80">
            <div className="relative">
              <input
                type="text"
                placeholder="Ask about terms (e.g., 'What is GPAQ?')"
                value={chatPrompt}
                onChange={(e) => setChatPrompt(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 focus:border-indigo-500 rounded-xl pl-4 pr-12 py-3.5 text-xs text-white placeholder:text-slate-500 focus:outline-none transition"
              />
              <button
                type="submit"
                className="absolute right-2 top-2 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
            <p className="text-slate-400 text-[9px] font-mono mt-3 leading-tight">
              AI insights are driven by Gemini. For research terminology guidance.
            </p>
          </form>
        </div>
      )}
    </div>
  );
}
