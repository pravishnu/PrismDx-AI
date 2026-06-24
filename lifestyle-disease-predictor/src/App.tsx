import React, { useState, useEffect } from "react";
import { User, PersonalDetails, QuestionnaireResponse, AIPrediction, UserRole } from "./types";
import LandingPage from "./components/LandingPage";
import AuthScreen from "./components/AuthScreen";
import PersonalDetailsForm from "./components/PersonalDetailsForm";
import AssessmentSection from "./components/AssessmentSection";
import DashboardView from "./components/DashboardView";
import AdminDoctorPanel from "./components/AdminDoctorPanel";
import EnquiryChat from "./components/EnquiryChat";
import NetworkBackground from "./components/NetworkBackground";
import { LogOut, Clipboard, UserCheck, Stethoscope, Sparkles, Lock, LogIn } from "lucide-react";

export default function App() {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return (localStorage.getItem("biopredict-theme") as "dark" | "light") || "dark";
  });

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("biopredict-theme", next);
      return next;
    });
  };

  const [user, setUser] = useState<User | null>(null);
  const [personalDetails, setPersonalDetails] = useState<PersonalDetails | null>(null);
  const [view, setView] = useState<"landing" | "auth" | "profile" | "assessment" | "dashboard" | "admin">("landing");
  const [activePortal, setActivePortal] = useState<"student" | "doctor" | "admin">("student");
  
  // Historical database records cache
  const [pastRecords, setPastRecords] = useState<any[]>([]);

  // Active round diagnostic result caches
  const [activeResponses, setActiveResponses] = useState<Record<string, QuestionnaireResponse>>({});
  const [activePrediction, setActivePrediction] = useState<AIPrediction | null>(null);

  // Sync / reload historical dataset from server
  const loadPastRecords = async () => {
    try {
      const res = await fetch("/api/assessment/get-all?role=admin");
      if (res.ok) {
        const data = await res.json();
        setPastRecords(data.records || []);
      }
    } catch (err) {
      console.log("Failed loading records index", err);
    }
  };

  useEffect(() => {
    loadPastRecords();
  }, [user]);

  // Logout routine
  const handleLogout = () => {
    localStorage.removeItem("biopredict_session_token");
    localStorage.removeItem("biopredict-token");
    localStorage.removeItem("biopredict_token");
    setUser(null);
    setPersonalDetails(null);
    setActivePortal("student");
    setView("landing");
  };

  // Profile authenticated router checks
  const handleStartClicked = () => {
    if (!user) {
      setView("auth");
      return;
    }

    if (user.role === UserRole.ADMIN) {
      setActivePortal("admin");
      setView("admin");
      return;
    }

    if (user.role === UserRole.DOCTOR) {
      setActivePortal("doctor");
      setView("admin");
      return;
    }

    setActivePortal("student");

    // student checklist
    if (!personalDetails) {
      setView("profile");
    } else {
      setView("assessment");
    }
  };

  const handleAuthSuccess = async (authUser: User) => {
    setUser(authUser);
    
    if (authUser.role === UserRole.ADMIN) {
      setActivePortal("admin");
      setView("admin");
      return;
    }

    if (authUser.role === UserRole.DOCTOR) {
      setActivePortal("doctor");
      setView("admin");
      return;
    }

    setActivePortal("student");

    // Attempt to pre-fetch profile details for student
    try {
      const res = await fetch(`/api/student/personal-details/${authUser.id}`);
      if (res.ok) {
        const data = await res.json();
        if (data.details) {
          setPersonalDetails(data.details);
          setView("assessment");
          return;
        }
      }
    } catch (e) {
      console.log("Zero profile records stored");
    }

    setView("profile");
  };

  const handlePortalChange = (newPortal: "student" | "doctor" | "admin") => {
    if (!user) return;
    
    // Strict block: standard students can never escape the student portal
    if (newPortal !== "student" && user.role === UserRole.STUDENT) {
      return;
    }
    
    setActivePortal(newPortal);
    if (newPortal === "student") {
      // Seed details if they are doctor or admin to allow quick sandboxed assessment tests
      if (!personalDetails && (user.role === UserRole.DOCTOR || user.role === UserRole.ADMIN)) {
        setPersonalDetails({
          userId: user.id,
          name: `${user.firstName} ${user.lastName} (Trial Participant)`,
          age: 35,
          gender: "Male",
          presentIllness: "Healthy (Simulator Mode)",
          pastIllness: "None",
          otherIssues: "Trial screening tests",
          contactNumber: "+91-9999999999",
          updatedAt: new Date().toISOString(),
        });
      }
      if (activePrediction) {
        setView("dashboard");
      } else {
        setView("assessment");
      }
    } else {
      setView("admin");
    }
  };

  const handleProfileSubmitted = (details: PersonalDetails) => {
    setPersonalDetails(details);
    setView("assessment");
  };

  const handleAssessmentCompleted = (responses: Record<string, QuestionnaireResponse>, prediction: AIPrediction) => {
    setActiveResponses(responses);
    setActivePrediction(prediction);
    // Force sync dataset
    loadPastRecords();
    setView("dashboard");
  };

  return (
    <div className={`min-h-screen ${theme === "light" ? "light bg-slate-50 text-slate-900" : "dark bg-slate-950 text-slate-100"} font-sans selection:bg-indigo-600 selection:text-white relative overflow-x-hidden`}>
      
      {/* Dynamic Stagnant Clinical AI Constellation Network Background */}
      <NetworkBackground />
      
      {/* Premium 3D Ambient Glowing Backdrops (Moffett AI / Nisa style) */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {/* Deep ambient technical cyber grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        
        {/* High-end rotating and pulsing warm-glow/indigo blobs */}
        <div className="absolute top-[15%] left-[25%] w-[420px] h-[420px] bg-amber-500/8 rounded-full blur-[110px] animate-pulse-slow" />
        <div className="absolute bottom-[20%] right-[15%] w-[480px] h-[480px] bg-indigo-500/10 rounded-full blur-[130px] animate-orbit" />
        <div className="absolute top-[65%] left-[-5%] w-[320px] h-[320px] bg-teal-500/6 rounded-full blur-[90px] animate-pulse-slow" style={{ animationDelay: "4s" }} />
        
        {/* Twinkling cyber stardust */}
        <div className="absolute inset-0 opacity-55">
          <div className="absolute top-[20%] left-[30%] w-1.5 h-1.5 bg-amber-400 rounded-full animate-twinkle" />
          <div className="absolute top-[45%] left-[75%] w-1.5 h-1.5 bg-indigo-400 rounded-full animate-twinkle" style={{ animationDelay: "1.8s" }} />
          <div className="absolute top-[80%] left-[15%] w-1 h-1 bg-teal-300 rounded-full animate-twinkle" style={{ animationDelay: "3.2s" }} />
          <div className="absolute top-[35%] left-[65%] w-1 h-1 bg-amber-300 rounded-full animate-twinkle" style={{ animationDelay: "4.8s" }} />
          <div className="absolute top-[70%] left-[55%] w-1.5 h-1.5 bg-indigo-300 rounded-full animate-twinkle" style={{ animationDelay: "2.4s" }} />
        </div>
      </div>

      {/* Main app container on top of background */}
      <div className="relative z-10 flex flex-col min-h-screen">
        
        {/* Dynamic Institutional Control Header */}
        <header className={`${theme === 'light' ? 'bg-white/85 border-slate-200' : 'bg-slate-950/70 border-white/10'} border-b py-4 px-6 flex flex-col md:flex-row items-center justify-between text-xs sticky top-0 z-30 backdrop-blur-md shadow-lg print:hidden gap-4`}>
          <div className="flex items-center justify-between w-full md:w-auto gap-4">
            <div className="flex items-center gap-2">
              <span
                onClick={() => setView("landing")}
                className={`font-semibold select-none cursor-pointer hover:opacity-80 font-sans tracking-tight text-sm ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}
              >
                PrismDx AI
              </span>
              {user && (
                <>
                  <span className={theme === 'light' ? 'text-slate-300' : 'text-white/20'}>/</span>
                  <span className={`${theme === 'light' ? 'text-slate-600' : 'text-slate-400'} font-mono text-[10px] uppercase font-bold tracking-wider`}>
                    {activePortal === "student" ? (
                      <>
                        {view === "profile" && "Profile Intake"}
                        {view === "assessment" && "Standard Diagnostic Scales"}
                        {view === "dashboard" && "AI Analysis Deck"}
                        {(view === "landing" || view === "admin") && "Student Portal Home"}
                      </>
                    ) : activePortal === "doctor" ? (
                      "Doctor Epidemiology Portal"
                    ) : (
                      "Administrative Data Center"
                    )}
                  </span>
                </>
              )}
            </div>
            
            {/* Mobile role label */}
            {user && (
              <span className="md:hidden text-[9px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded uppercase font-bold">
                {user.role}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-end gap-3.5 w-full md:w-auto">
            
            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition duration-150 cursor-pointer text-[11px] font-bold ${
                theme === "light"
                  ? "bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800"
                  : "bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-300"
              }`}
              title="Switch Theme"
            >
              {theme === "light" ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 block" />
                  <span>Light Theme</span>
                </>
              ) : (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 block animate-pulse" />
                  <span>Dark Theme</span>
                </>
              )}
            </button>

            {user ? (
              <>
                {/* PORTAL SWITCHER */}
                {(user.role === UserRole.DOCTOR || user.role === UserRole.ADMIN) && (
                  <div id="portal-switcher-tabs" className={`flex items-center gap-1 p-1 rounded-xl justify-center ${theme === 'light' ? 'bg-slate-100 border border-slate-200' : 'bg-slate-900/90 border border-white/10'}`}>
                    <button
                      id="switcher-btn-student"
                      onClick={() => handlePortalChange("student")}
                      className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide transition duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        activePortal === "student"
                          ? theme === 'light' ? "bg-white text-indigo-600 shadow-sm border border-slate-200" : "bg-slate-800 text-indigo-300 shadow-md border border-white/5"
                          : "text-slate-500 hover:text-slate-905"
                      }`}
                      title="Only view accessible to Student role"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Student Portal</span>
                    </button>

                    <button
                      id="switcher-btn-doctor"
                      onClick={() => handlePortalChange("doctor")}
                      className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide transition duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        activePortal === "doctor"
                          ? theme === 'light' ? "bg-white text-teal-600 shadow-sm border border-slate-200" : "bg-slate-800 text-teal-300 shadow-md border border-white/5"
                          : "text-slate-500 hover:text-slate-905"
                      }`}
                      title="Accessible to Doctor and Admin roles"
                    >
                      <Stethoscope className="w-3.5 h-3.5" />
                      <span>Doctor Portal</span>
                    </button>

                    {user.role === UserRole.ADMIN && (
                      <button
                        id="switcher-btn-admin"
                        onClick={() => handlePortalChange("admin")}
                        className={`px-3 py-1.5 rounded-lg text-[10px] sm:text-[11px] font-bold tracking-wide transition duration-150 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                          activePortal === "admin"
                            ? theme === 'light' ? "bg-white text-indigo-600 shadow-sm border border-slate-200" : "bg-slate-800 text-indigo-200 shadow-md border border-white/5"
                            : "text-slate-500 hover:text-slate-905"
                        }`}
                        title="Accessible strictly to Admin role"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        <span>Admin Portal</span>
                      </button>
                    )}
                  </div>
                )}

                <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[11px] ${
                  theme === 'light' ? 'text-slate-700 bg-slate-100 border border-slate-200' : 'text-slate-300 bg-slate-900 border border-white/10'
                }`}>
                  {user.role === UserRole.STUDENT && <UserCheck className="w-3.5 h-3.5 text-indigo-400" />}
                  {user.role === UserRole.DOCTOR && <Stethoscope className="w-3.5 h-3.5 text-teal-400" />}
                  {user.role === UserRole.ADMIN && <Sparkles className="w-3.5 h-3.5 text-amber-500 font-bold animate-pulse" />}
                  <span className={`font-semibold ${theme === 'light' ? 'text-slate-850' : 'text-slate-200'}`}>{user.firstName} {user.lastName}</span>
                </div>

                {activePortal === "student" && personalDetails && view !== "assessment" && view !== "profile" && (
                  <button
                    onClick={() => setView("assessment")}
                    className={`text-[11px] font-bold flex items-center gap-1 transition cursor-pointer ${
                      theme === 'light' ? 'text-slate-600 hover:text-indigo-600' : 'text-slate-400 hover:text-indigo-405'
                    }`}
                  >
                    <Clipboard className="w-3.5 h-3.5 shrink-0" />
                    <span>Diagnostics</span>
                  </button>
                )}

                <button
                  onClick={handleLogout}
                  className={`text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    theme === 'light' ? 'text-slate-600 hover:text-red-600' : 'text-slate-400 hover:text-red-400'
                  }`}
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                onClick={() => setView("auth")}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-505 text-white active:scale-95 shadow-md rounded-xl font-bold transition duration-150 cursor-pointer text-[11px]"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>Portal Sign In</span>
              </button>
            )}
          </div>
        </header>

      {/* Dynamic routing views */}
      <main className="min-h-full">
        {view === "landing" && (
          <LandingPage onStart={handleStartClicked} theme={theme} />
        )}

        {view === "auth" && (
          <AuthScreen onAuthSuccess={handleAuthSuccess} theme={theme} />
        )}

        {view === "profile" && user && (
          <PersonalDetailsForm user={user} onSubmitted={handleProfileSubmitted} theme={theme} />
        )}

        {view === "assessment" && user && personalDetails && (
          <AssessmentSection
            user={user}
            personalDetails={personalDetails}
            pastRecords={pastRecords}
            onComplete={handleAssessmentCompleted}
            onBack={() => setView("profile")}
            theme={theme}
          />
        )}

        {view === "dashboard" && user && personalDetails && activePrediction && (
          <DashboardView
            user={user}
            personalDetails={personalDetails}
            currentResponses={activeResponses}
            currentPrediction={activePrediction}
            pastRecords={pastRecords}
            onExit={() => { setView("landing"); }}
            theme={theme}
            currentUser={user}
            onRefreshRecords={loadPastRecords}
          />
        )}

        {view === "admin" && user && (
          <AdminDoctorPanel theme={theme} currentUser={user} portalMode={activePortal as "doctor" | "admin"} onBack={() => handlePortalChange("student")} />
        )}
      </main>

      {/* Floating Messenger Enquiry Support containing the WhatsApp connection button and the AI Clearance assistant */}
      <EnquiryChat user={user} theme={theme} />
      </div>
    </div>
  );
}
