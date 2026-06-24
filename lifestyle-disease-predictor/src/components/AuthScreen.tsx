import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { UserRole, User } from "../types";
import {
  ShieldCheck,
  UserCheck,
  Stethoscope,
  Lock,
  Mail,
  ChevronRight,
  HelpCircle,
  Shield,
  User as LucideUser,
  Eye,
  EyeOff,
  Info,
  Clipboard,
  Check
} from "lucide-react";

interface AuthScreenProps {
  onAuthSuccess: (user: User) => void;
  theme?: "light" | "dark";
}

export default function AuthScreen({ onAuthSuccess, theme = "dark" }: AuthScreenProps) {
  const isLight = theme === "light";
  // Authentication states
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [role, setRole] = useState<UserRole>(UserRole.STUDENT);
  
  // Registration specific states
  const [firstName, setFirstName] = useState<string>("");
  const [lastName, setLastName] = useState<string>("");
  const [registerEmail, setRegisterEmail] = useState<string>("");

  // Login specific states (either ID or email)
  const [emailOrId, setEmailOrId] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [mfaToken, setMfaToken] = useState<string>("");
  const [rememberMe, setRememberMe] = useState<boolean>(true);
  
  // UI states
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  // Keep privileged doctor, admin and student fields clear and private by default
  useEffect(() => {
    setEmailOrId("");
    setPassword("");
    setMfaToken("");
  }, [role]);

  // Handle Form Submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isRegistering) {
        // Validate registration
        if (!firstName.trim() || !lastName.trim() || !registerEmail.trim()) {
          throw new Error("Please fill in all mandatory registration fields.");
        }
        
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: registerEmail.trim().toLowerCase(),
            role
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Execution error during participant registration.");
        }

        if (data.token) {
          localStorage.setItem("biopredict_session_token", data.token);
          localStorage.setItem("biopredict-token", data.token);
          localStorage.setItem("biopredict_token", data.token);
        }

        setSuccess(`Registration successful! Authorizing profile access...`);
        setTimeout(() => {
          onAuthSuccess(data.user);
        }, 800);

      } else {
        // Resolve student ID vs email on login
        let emailToSubmit = emailOrId.trim();

        // Safe resolution mapping so mock presets/IDs work instantly
        if (emailToSubmit === "student-vijay" || emailToSubmit.toLowerCase() === "vijay" || emailToSubmit.toLowerCase() === "rp-2024-xxxx" || emailToSubmit.toLowerCase() === "rp-2024-vijay") {
          emailToSubmit = "vijay@test.com";
        } else if (emailToSubmit === "student-priya" || emailToSubmit.toLowerCase() === "priya" || emailToSubmit.toLowerCase() === "rp-2024-priya") {
          emailToSubmit = "priya@gmail.com";
        } else if (emailToSubmit === "doctor-sophia" || emailToSubmit.toLowerCase() === "sophia" || emailToSubmit.toLowerCase() === "doctor@research.org") {
          emailToSubmit = "doctor@research.org";
        } else if (emailToSubmit === "admin-root" || emailToSubmit.toLowerCase() === "admin" || emailToSubmit.toLowerCase() === "admin@research.org") {
          emailToSubmit = "admin@research.org";
        }

        if (!emailToSubmit) {
          throw new Error("Credential parameter is required.");
        }

        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: emailToSubmit,
            password: password,
            mfaToken: mfaToken,
            role: role
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "User profile authentication failed. Register if new.");
        }

        // Verify correct role selection match
        if (data.user.role !== role) {
          throw new Error(`Profile role conflict! Selected portal role is [${role.toUpperCase()}], but registered role is [${data.user.role.toUpperCase()}]. Please switch roles below.`);
        }

        if (data.token) {
          localStorage.setItem("biopredict_session_token", data.token);
          localStorage.setItem("biopredict-token", data.token);
          localStorage.setItem("biopredict_token", data.token);
        }

        setSuccess(`Authorized! Loading secure bio-predictor console...`);
        setTimeout(() => {
          onAuthSuccess(data.user);
        }, 600);
      }
    } catch (err: any) {
      setError(err.message || "An error occurred. Verify credentials and connectivity.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen bg-transparent flex flex-col items-center justify-center p-4 md:p-8 relative ${isLight ? "text-slate-800" : "text-white"}`}>
      {/* Background ambient lighting blur blob */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(99,102,241,0.08),transparent_45%)] pointer-events-none" />

      {/* Main card viewport container */}
      <div className="w-full max-w-md relative z-10">
        
        {/* Error and Success notifications */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mb-4 p-3.5 border text-xs rounded-2xl flex items-start gap-2.5 shadow-lg text-left ${
                isLight 
                  ? "bg-rose-50 border-rose-200 text-rose-800" 
                  : "bg-rose-950/40 border-rose-500/30 text-rose-200"
              }`}
            >
              <Info className={`w-4 h-4 flex-shrink-0 mt-0.5 ${isLight ? "text-rose-600" : "text-rose-400"}`} />
              <div className="flex-1">
                <p className="font-bold">Access Warning</p>
                <p className={`text-[11px] mt-0.5 leading-relaxed ${isLight ? "text-rose-700" : "text-rose-350"}`}>{error}</p>
              </div>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`mb-4 p-3.5 border text-xs rounded-2xl flex items-start gap-2.5 shadow-lg text-left ${
                isLight 
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800" 
                  : "bg-emerald-950/40 border-emerald-500/30 text-emerald-200"
              }`}
            >
              <Check className={`w-4 h-4 flex-shrink-0 mt-0.5 ${isLight ? "text-emerald-600" : "text-emerald-400"}`} />
              <div className="flex-1">
                <p className="font-extrabold">Security Clearance Approved</p>
                <p className={`text-[11px] mt-0.5 leading-relaxed ${isLight ? "text-emerald-700" : "text-emerald-305"}`}>{success}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Card Container with Entrance Transitions */}
        <motion.div
          key={isRegistering ? "register-view" : `${role}-login-view`}
          initial={{ opacity: 0, scale: 0.98, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          whileHover={{ 
            rotateY: 2.2, 
            rotateX: -2.2, 
            boxShadow: isLight ? "0px 22px 50px rgba(13, 148, 136, 0.12)" : "0px 22px 50px rgba(99, 102, 241, 0.15)"
          }}
          transition={{ 
            type: "spring",
            stiffness: 220,
            damping: 24,
            duration: 0.45 
          }}
          className={`w-full backdrop-blur-md rounded-[2.5rem] p-8 md:p-10 shadow-2xl relative overflow-hidden flex flex-col border group ${
            isLight ? "bg-white/95 border-slate-200 text-slate-850 shadow-slate-200/50" : "bg-slate-900/60 border-white/10 text-white"
          }`}
          style={{ transformStyle: "preserve-3d", perspective: 1000 }}
        >
          {/* Glossy sheen overlays inside form cards */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/10 opacity-30 pointer-events-none rounded-[2.5rem]" />
          <div className="absolute inset-0 w-[200%] h-full bg-gradient-to-r from-transparent via-white/15 to-transparent -translate-x-[150%] skew-x-25 group-hover:translate-x-[150%] transition-transform duration-[1500ms] ease-in-out pointer-events-none" />

          {/* Top border ambient hue lines matching respective layout roles */}
          <div className={`absolute top-0 left-0 right-0 h-1.5 transition-all duration-500 bg-linear-to-r ${
            role === UserRole.STUDENT 
              ? "from-indigo-600 to-indigo-400" 
              : role === UserRole.DOCTOR 
              ? "from-teal-600 to-emerald-400" 
              : "from-purple-600 to-pink-500"
          }`} />

          <form onSubmit={handleSubmit} className="flex flex-col relative z-10">

            {/* ----------------------------------------- */}
            {/* REGISTER SCREEN (isRegistering === true)  */}
            {/* ----------------------------------------- */}
            {isRegistering ? (
              <div className="space-y-6">
                {/* Header block */}
                <div className="flex flex-col items-center">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm border ${
                    isLight 
                      ? "bg-indigo-50 border-indigo-150 text-indigo-600" 
                      : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                  }`}>
                    <ShieldCheck className="w-7 h-7" />
                  </div>
                  <h2 className={`text-2xl font-extrabold font-sans tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>New Registration</h2>
                  <p className={`text-[11px] font-semibold tracking-wider uppercase mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>Lifestyle Diseases Predictor Network</p>
                </div>

                {/* Switcher Toggles (New Registration | Access Profile) */}
                <div className={`flex p-1 rounded-2xl mt-4 border ${
                  isLight ? "bg-slate-100/90 border-slate-200" : "bg-slate-950/80 border-white/10"
                }`}>
                  <button
                    type="button"
                    onClick={() => { setIsRegistering(true); setError(""); }}
                    className="flex-1 py-3 rounded-xl text-xs font-bold tracking-wide transition duration-150 bg-indigo-600 text-white shadow-md cursor-pointer"
                  >
                    New Registration
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsRegistering(false); setError(""); }}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold tracking-wide transition duration-150 cursor-pointer ${
                      isLight ? "text-slate-500 hover:text-slate-900" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    Access Profile
                  </button>
                </div>

                {/* Subtitle */}
                <div className="text-left mt-2 pb-2">
                  <h3 className={`text-sm font-bold ${isLight ? "text-slate-800" : "text-slate-200"}`}>Registration Details</h3>
                  <p className={`text-xs mt-1 leading-relaxed ${isLight ? "text-slate-650" : "text-slate-400"}`}>Create a secure research profile to participate in diagnostic lifestyle screenings.</p>
                </div>

                {/* Registration Fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 text-left">
                    <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>First Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Vijay"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className={`w-full rounded-2xl px-4 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                        isLight 
                          ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                          : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                      }`}
                    />
                  </div>
                  <div className="space-y-1.5 text-left">
                    <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Last Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Anand"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className={`w-full rounded-2xl px-4 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                        isLight 
                          ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                          : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                      }`}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-left">
                  <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Research Email ID *</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-3.5 w-4 h-4 text-slate-450" />
                    <input
                      type="email"
                      required
                      placeholder="e.g. vijay@test.com"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      className={`w-full rounded-2xl pl-12 pr-4 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                        isLight 
                          ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                          : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                      }`}
                    />
                  </div>
                </div>

                {/* Role selection segment */}
                <div className="space-y-2 text-left">
                  <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Select Institutional Role *</label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole(UserRole.STUDENT)}
                      className={`py-3.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition duration-150 cursor-pointer ${
                        role === UserRole.STUDENT
                          ? isLight 
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700 font-bold shadow-xs"
                            : "border-indigo-500 bg-indigo-500/15 text-indigo-300 font-bold shadow-xs"
                          : isLight 
                            ? "border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-900"
                            : "border-white/10 bg-slate-950 text-slate-450 hover:text-white"
                      }`}
                    >
                      <UserCheck className="w-4 h-4" />
                      <span className="text-[10px] font-extrabold uppercase font-mono">Student</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole(UserRole.DOCTOR)}
                      className={`py-3.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition duration-150 cursor-pointer ${
                        role === UserRole.DOCTOR
                          ? isLight 
                            ? "border-teal-600 bg-teal-50 text-teal-700 font-bold shadow-xs"
                            : "border-teal-500 bg-teal-500/15 text-teal-300 font-bold shadow-xs"
                          : isLight 
                            ? "border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-900"
                            : "border-white/10 bg-slate-950 text-slate-450 hover:text-white"
                      }`}
                    >
                      <Stethoscope className="w-4 h-4" />
                      <span className="text-[10px] font-extrabold uppercase font-mono">Doctor</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole(UserRole.ADMIN)}
                      className={`py-3.5 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition duration-150 cursor-pointer ${
                        role === UserRole.ADMIN
                          ? isLight 
                            ? "border-purple-600 bg-purple-55 text-purple-700 font-bold shadow-xs"
                            : "border-purple-500 bg-purple-500/15 text-purple-300 font-bold shadow-xs"
                          : isLight 
                            ? "border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-900"
                            : "border-white/10 bg-slate-950 text-slate-450 hover:text-white"
                      }`}
                    >
                      <Lock className="w-4 h-4" />
                      <span className="text-[10px] font-extrabold uppercase font-mono">Admin</span>
                    </button>
                  </div>
                </div>

                {/* Submitting registration */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2.5xl transition duration-200 flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-950/20 font-sans"
                >
                  <span>{loading ? "Registering Profile..." : "Register Profile"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              /* ----------------------------------------- */
              /* ACCESS PROFILE LOGIN PORTALS SWITCHING    */
              /* ----------------------------------------- */
              <div>
                
                 {role === UserRole.STUDENT && (
                  /* ----------------------------------------- */
                  /* SECTION 1: STUDENT LOGIN PORTAL           */
                  /* ----------------------------------------- */
                  <div className="space-y-6">
                    {/* Header block with Shield Icon */}
                    <div className="flex flex-col items-center">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm border ${
                        isLight 
                          ? "bg-indigo-50 border-indigo-150 text-indigo-600" 
                          : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                      }`}>
                        <ShieldCheck className="w-7 h-7" />
                      </div>
                      <h2 className={`text-2.5xl font-extrabold font-sans tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>Research Portal</h2>
                      <p className={`text-[11px] font-semibold tracking-wider uppercase mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>Lifestyle Diseases Predictor Network</p>
                    </div>

                    {/* Switcher Toggles (New Registration | Access Profile) */}
                    <div className={`flex p-1 rounded-2xl mt-4 border ${
                      isLight ? "bg-slate-100/90 border-slate-200" : "bg-slate-950/80 border-white/10"
                    }`}>
                      <button
                        type="button"
                        onClick={() => { setIsRegistering(true); setError(""); }}
                        className={`flex-1 py-3 rounded-xl text-xs font-bold tracking-wide transition duration-150 cursor-pointer ${
                          isLight ? "text-slate-500 hover:text-slate-900" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        New Registration
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsRegistering(false); setError(""); }}
                        className="flex-1 py-3 rounded-xl text-xs font-bold tracking-wide transition duration-150 bg-indigo-600 text-white shadow-md cursor-pointer"
                      >
                        Access Profile
                      </button>
                    </div>

                    {/* Left Title header */}
                    <div className="text-left mt-2">
                      <h3 className={`text-lg font-bold leading-tight ${isLight ? "text-slate-800" : "text-slate-200"}`}>Student Login</h3>
                      <p className={`text-xs mt-1 leading-relaxed font-sans font-medium ${isLight ? "text-slate-600" : "text-slate-400"}`}>Please enter your credentials to access the data portal.</p>
                    </div>

                    {/* Input field list */}
                    <div className="space-y-4">
                      {/* Student ID */}
                      <div className="space-y-1.5 text-left">
                        <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Student ID *</label>
                        <div className="relative">
                          <Clipboard className="absolute left-4 top-3.5 w-4 h-4 text-slate-450" />
                          <input
                            type="text"
                            required
                            placeholder="RP-2024-XXXX"
                            value={emailOrId}
                            onChange={(e) => setEmailOrId(e.target.value)}
                            className={`w-full rounded-2xl pl-12 pr-4 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                              isLight 
                                ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                                : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                            }`}
                          />
                        </div>
                      </div>

                      {/* Password */}
                      <div className="space-y-1.5 text-left">
                        <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Password *</label>
                        <div className="relative">
                          <Lock className="absolute left-4 top-3.5 w-4 h-4 text-slate-450" />
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`w-full rounded-2xl pl-12 pr-12 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                              isLight 
                                ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                                : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className={`absolute right-4 top-3.5 cursor-pointer transition ${isLight ? "text-slate-400 hover:text-slate-700" : "text-slate-500 hover:text-white"}`}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Remember & forgot */}
                      <div className="flex items-center justify-between pt-1">
                        <label className="flex items-center gap-2 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className={`rounded cursor-pointer w-4 h-4 focus:ring-indigo-500 ${
                              isLight ? "bg-slate-50 border-slate-300 text-indigo-600" : "bg-slate-950 border-white/10 text-indigo-550"
                            }`}
                          />
                          <span className={`text-xs font-medium ${isLight ? "text-slate-650" : "text-slate-400"}`}>Remember me</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => setError("Please contact your research program coordinator to retrieve or reset your participant access credentials.")}
                          className="text-xs text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline font-mono uppercase tracking-wider cursor-pointer"
                        >
                          Forgot Password?
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2.5xl transition duration-200 flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-950/20 font-sans"
                    >
                      <span>{loading ? "Sign-In active..." : "Sign In to Portal"}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    {/* Switch layout panel triggers inside Confirm Role */}
                    <div className="space-y-2 text-left pt-2">
                      <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Confirm Institutional Role *</label>
                      <div className="grid grid-cols-3 gap-3">
                        <button
                          type="button"
                          onClick={() => setRole(UserRole.STUDENT)}
                          className={`py-3.5 rounded-2xl border transition duration-150 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isLight
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700 font-bold"
                              : "border-indigo-500 bg-indigo-500/10 text-indigo-300 font-bold"
                          }`}
                        >
                          <UserCheck className="w-4 h-4" />
                          <span className="text-[9px] font-bold uppercase font-mono tracking-wide">Student</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRole(UserRole.DOCTOR)}
                          className={`py-3.5 rounded-2xl border transition duration-150 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isLight
                              ? "border-slate-200 bg-slate-50 text-slate-550 hover:bg-slate-100 hover:text-slate-900"
                              : "border-white/10 bg-slate-950 text-slate-400 hover:text-white hover:bg-slate-900"
                          }`}
                        >
                          <Stethoscope className="w-4 h-4" />
                          <span className="text-[9px] font-bold uppercase font-mono tracking-wide">Doctor</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRole(UserRole.ADMIN)}
                          className={`py-3.5 rounded-2xl border transition duration-150 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isLight
                              ? "border-slate-200 bg-slate-50 text-slate-550 hover:bg-slate-100 hover:text-slate-900"
                              : "border-white/10 bg-slate-950 text-slate-440 hover:text-white hover:bg-slate-900"
                          }`}
                        >
                          <Lock className="w-4 h-4" />
                          <span className="text-[9px] font-bold uppercase font-mono tracking-wide">Admin</span>
                        </button>
                      </div>
                    </div>

                    {/* MONOSPACE Disclaimer Footnote */}
                    <div className={`mt-4 pt-6 border-t flex items-start gap-2.5 text-left ${isLight ? "border-slate-100" : "border-white/10"}`}>
                      <Info className="w-3.5 h-3.5 text-slate-455 flex-shrink-0 mt-0.5" />
                      <span className={`text-[9px] leading-relaxed font-mono uppercase tracking-wider ${isLight ? "text-slate-500" : "text-slate-500"}`}>
                        BY LOGGING IN, YOU ACKNOWLEDGE THAT ACCESS TO THIS PORTAL IS RESTRICTED TO AUTHORIZED UNIVERSITY PERSONNEL. ALL CLINICAL DATA IS ENCRYPTED ACCORDING TO INSTITUTIONAL SECURITY STANDARDS.
                      </span>
                    </div>
                  </div>
                )}                   {role === UserRole.ADMIN && (
                  /* ----------------------------------------- */
                  /* SECTION 2: ADMIN PORTAL ACCESS            */
                  /* ----------------------------------------- */
                  <div className="space-y-6">
                    {/* Header circular shield lock icon */}
                    <div className="flex flex-col items-center">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm border ${
                        isLight 
                          ? "bg-purple-50 border-purple-150 text-purple-600" 
                          : "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                      }`}>
                        <Lock className="w-7 h-7" />
                      </div>
                      <h2 className={`text-2.5xl font-extrabold font-sans tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>Admin Portal Access</h2>
                      <p className={`text-xs mt-1 leading-relaxed font-sans font-medium text-center ${isLight ? "text-slate-650" : "text-slate-400"}`}>Enter your privileged credentials to access the data core.</p>
                    </div>

                    {/* Inputs */}
                    <div className="space-y-4">
                      {/* Username */}
                      <div className="space-y-1.5 text-left">
                        <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Admin Username *</label>
                        <div className="relative">
                          <LucideUser className="absolute left-4 top-3.5 w-4 h-4 text-slate-450" />
                          <input
                            type="text"
                            required
                            placeholder="Enter administrative username"
                            value={emailOrId}
                            onChange={(e) => setEmailOrId(e.target.value)}
                            className={`w-full rounded-2xl pl-12 pr-4 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                              isLight 
                                ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                                : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                            }`}
                          />
                        </div>
                      </div>

                      {/* Password with inline label FORGOT? */}
                      <div className="space-y-1.5 text-left">
                        <div className="flex items-center justify-between">
                          <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Password *</label>
                          <button
                            type="button"
                            onClick={() => setError("Please contact your institutional IT coordinator to retrieve administrative access keys.")}
                            className="text-[9px] text-indigo-600 dark:text-indigo-400 font-extrabold tracking-widest uppercase cursor-pointer hover:underline"
                          >
                            FORGOT?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-4 top-3.5 w-4 h-4 text-slate-450" />
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`w-full rounded-2xl pl-12 pr-12 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                              isLight 
                                ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                                : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className={`absolute right-4 top-3.5 cursor-pointer transition ${isLight ? "text-slate-400 hover:text-slate-700" : "text-slate-500 hover:text-white"}`}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Secure MFA Token */}
                      <div className="space-y-1.5 text-left">
                        <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Secure Token (MFA) *</label>
                        <div className="relative">
                          <Shield className="absolute left-4 top-3.5 w-4 h-4 text-purple-600 dark:text-purple-400" />
                          <input
                            type="password"
                            required
                            placeholder="••••••"
                            value={mfaToken}
                            onChange={(e) => setMfaToken(e.target.value)}
                            className={`w-full rounded-2xl pl-12 pr-4 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                              isLight 
                                ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                                : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-955"
                            }`}
                          />
                        </div>
                      </div>

                      {/* Info alert banner */}
                      <div className={`p-4 border text-left text-xs leading-relaxed flex items-start gap-2.5 rounded-2xl ${
                        isLight 
                          ? "bg-indigo-50/50 border-indigo-150 text-slate-700" 
                          : "bg-indigo-500/10 border-indigo-500/20 text-slate-300"
                      }`}>
                        <Info className="w-4 h-4 text-indigo-600 dark:text-indigo-400 flex-shrink-0 mt-0.5" />
                        <span>This is a restricted administrative interface. All login attempts are logged and monitored for institutional security. Default credentials are kept strictly private.</span>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2.5xl transition duration-200 flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-950/20 font-sans"
                    >
                      <span>{loading ? "Authenticating Admin core..." : "Sign In to Portal"}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    {/* Back to main registration link button */}
                    <button
                      type="button"
                      onClick={() => { setRole(UserRole.STUDENT); }}
                      className={`text-xs font-bold font-mono tracking-wider cursor-pointer uppercase text-center block w-full mt-4 ${
                        isLight ? "text-slate-500 hover:text-slate-800" : "text-slate-400 hover:text-white"
                      }`}
                    >
                      BACK TO MAIN REGISTRATION
                    </button>
                  </div>
                )}


                {role === UserRole.DOCTOR && (
                  /* ----------------------------------------- */
                  /* SECTION 3: DOCTOR LOGIN PORTAL            */
                  /* ----------------------------------------- */
                  <div className="space-y-6">
                    {/* Header block with Stethoscope Icon */}
                    <div className="flex flex-col items-center">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm border ${
                        isLight 
                          ? "bg-teal-50 border-teal-150 text-teal-600" 
                          : "bg-teal-500/10 text-teal-400 border border-teal-500/20"
                      }`}>
                        <Stethoscope className="w-7 h-7" />
                      </div>
                      <h2 className={`text-2.5xl font-extrabold font-sans tracking-tight ${isLight ? "text-slate-900" : "text-white"}`}>Doctor Login</h2>
                      <p className={`text-[11px] font-semibold tracking-wider uppercase mt-1 ${isLight ? "text-slate-500" : "text-slate-400"}`}>Lifestyle Diseases Predictor Network</p>
                    </div>

                    {/* Switcher Toggles (New Registration | Access Profile) */}
                    <div className={`flex p-1 rounded-2xl mt-4 border ${
                      isLight ? "bg-slate-100/90 border-slate-200" : "bg-slate-950/80 border-white/10"
                    }`}>
                      <button
                        type="button"
                        onClick={() => { setIsRegistering(true); setError(""); }}
                        className={`flex-1 py-3 rounded-xl text-xs font-bold tracking-wide transition duration-150 cursor-pointer ${
                          isLight ? "text-slate-505 hover:text-slate-900" : "text-slate-400 hover:text-white"
                        }`}
                      >
                        New Registration
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsRegistering(false); setError(""); }}
                        className="flex-1 py-3 rounded-xl text-xs font-bold tracking-wide transition duration-150 bg-indigo-600 text-white shadow-md cursor-pointer"
                      >
                        Access Profile
                      </button>
                    </div>

                    {/* Fields */}
                    <div className="space-y-4">
                      {/* License number / email */}
                      <div className="space-y-1.5 text-left">
                        <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Medical License Number or Email *</label>
                        <div className="relative">
                          <Clipboard className="absolute left-4 top-3.5 w-4 h-4 text-slate-450" />
                          <input
                            type="text"
                            required
                            placeholder="Enter clinician license number or email"
                            value={emailOrId}
                            onChange={(e) => setEmailOrId(e.target.value)}
                            className={`w-full rounded-2xl pl-12 pr-4 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                              isLight 
                                ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                                : "bg-slate-950 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-950"
                            }`}
                          />
                        </div>
                      </div>

                      {/* Access PIN or password */}
                      <div className="space-y-1.5 text-left">
                        <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Secure Access PIN / Password *</label>
                        <div className="relative">
                          <Lock className="absolute left-4 top-3.5 w-4 h-4 text-slate-455" />
                          <input
                            type={showPassword ? "text" : "password"}
                            required
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={`w-full rounded-2xl pl-12 pr-12 py-3.5 text-xs focus:outline-none transition focus:ring-1 focus:ring-indigo-500 border ${
                              isLight 
                                ? "bg-slate-50 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600" 
                                : "bg-slate-955 border-white/10 text-white placeholder:text-slate-500 focus:border-indigo-500 focus:bg-slate-955"
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className={`absolute right-4 top-3.5 cursor-pointer transition ${isLight ? "text-slate-400 hover:text-slate-750" : "text-slate-500 hover:text-white"}`}
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* CONFIRM INSTITUTIONAL ROLE * (exactly matches mockup 3) */}
                    <div className="space-y-2 text-left pt-2">
                      <div className="flex items-center justify-between">
                        <label className={`block text-[10px] font-extrabold tracking-wider uppercase font-mono ${isLight ? "text-slate-550" : "text-slate-400"}`}>Confirm Institutional Role *</label>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <button
                          type="button"
                          onClick={() => setRole(UserRole.STUDENT)}
                          className={`py-3.5 rounded-2xl border transition duration-150 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isLight
                              ? "border-slate-200 bg-slate-50 text-slate-550 hover:bg-slate-100 hover:text-slate-900"
                              : "border-white/10 bg-slate-950 text-slate-400 hover:text-white hover:bg-slate-905"
                          }`}
                        >
                          <UserCheck className="w-4 h-4" />
                          <span className="text-[9px] font-bold uppercase font-mono tracking-wide">Student</span>
                        </button>
                        
                        <button
                          type="button"
                          onClick={() => setRole(UserRole.DOCTOR)}
                          className={`py-3.5 rounded-2xl border transition duration-150 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isLight
                              ? "border-indigo-600 bg-indigo-50 text-indigo-700 font-bold"
                              : "border-2 border-indigo-500 bg-indigo-500/10 text-indigo-300 font-bold"
                          }`}
                        >
                          <Stethoscope className="w-4 h-4" />
                          <span className="text-[9px] font-bold uppercase font-mono tracking-wide">Doctor</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRole(UserRole.ADMIN)}
                          className={`py-3.5 rounded-2xl border transition duration-150 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            isLight
                              ? "border-slate-200 bg-slate-50 text-slate-550 hover:bg-slate-100 hover:text-slate-900"
                              : "border-white/10 bg-slate-950 text-slate-440 hover:text-white hover:bg-slate-905"
                          }`}
                        >
                          <Lock className="w-4 h-4" />
                          <span className="text-[9px] font-bold uppercase font-mono tracking-wide">Admin</span>
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2.5xl transition duration-200 flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:opacity-50 shadow-md shadow-indigo-950/20 font-sans"
                    >
                      <span>{loading ? "Authenticating Doctor..." : "Sign In to Portal"}</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    {/* Footer link */}
                    <button
                      type="button"
                      onClick={() => setError("Please contact your clinical administration board to recover credentials privately.")}
                      className="text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:underline py-1 cursor-pointer block text-center"
                    >
                      Forgot Credentials?
                    </button>
                  </div>
                )}

              </div>
            )}
          </form>

        </motion.div>

      </div>
    </div>
  );
}
