import React, { useState, useEffect } from "react";
import { PersonalDetails, User } from "../types";
import { ClipboardList, UserCheck, Phone, Heart, Activity, ArrowRight, Info } from "lucide-react";

interface PersonalDetailsFormProps {
  user: User;
  onSubmitted: (details: PersonalDetails) => void;
  theme?: "light" | "dark";
}

export default function PersonalDetailsForm({ user, onSubmitted, theme = "dark" }: PersonalDetailsFormProps) {
  const [name, setName] = useState<string>(`${user.firstName} ${user.lastName}`);
  const [age, setAge] = useState<string>("");
  const [gender, setGender] = useState<string>("Male");
  const [presentIllness, setPresentIllness] = useState<string>("None");
  const [pastIllness, setPastIllness] = useState<string>("None");
  const [otherIssues, setOtherIssues] = useState<string>("None");
  const [contactNumber, setContactNumber] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [photoUrl, setPhotoUrl] = useState<string>("");
  const [dragActive, setDragActive] = useState<boolean>(false);

  const isLight = theme === "light";

  // Fetch pre-existing details if they exist in state
  useEffect(() => {
    const fetchExisting = async () => {
      try {
        const res = await fetch(`/api/student/personal-details/${user.id}`);
        if (res.ok) {
          const data = await res.json();
          if (data.details) {
            setName(data.details.name);
            setAge(data.details.age.toString());
            setGender(data.details.gender);
            setPresentIllness(data.details.presentIllness || "None");
            setPastIllness(data.details.pastIllness || "None");
            setOtherIssues(data.details.otherIssues || "None");
            setContactNumber(data.details.contactNumber);
            if (data.details.photoUrl) {
              setPhotoUrl(data.details.photoUrl);
            }
          }
        }
      } catch (err) {
        console.log("No previous details stored, showing empty template");
      }
    };
    fetchExisting();
  }, [user.id]);

  const handleFile = (file: File) => {
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name || !age || !gender || !contactNumber) {
      setError("Please fill in all mandatory clinical properties marked with an asterisk (*).");
      return;
    }

    if (isNaN(Number(age)) || Number(age) <= 5 || Number(age) >= 110) {
      setError("Please input a logical biological age (6 - 110).");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        userId: user.id,
        name,
        age: Number(age),
        gender,
        presentIllness: presentIllness.trim() || "None",
        pastIllness: pastIllness.trim() || "None",
        otherIssues: otherIssues.trim() || "None",
        contactNumber: contactNumber.trim(),
        photoUrl,
      };

      const res = await fetch("/api/student/personal-details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to commit intake details");
      }

      onSubmitted(data.details);
    } catch (err: any) {
      setError(err.message || "Network issue committing details.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col justify-center py-12 px-6 bg-transparent transition-colors duration-200 ${
      isLight ? "text-slate-800" : "text-white"
    }`}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(99,102,241,0.05),transparent_50%)] pointer-events-none" />

      <div className={`w-full max-w-2xl mx-auto backdrop-blur-md rounded-3xl p-8 shadow-2xl relative border ${
        isLight ? "bg-white border-slate-200 shadow-slate-200/50" : "bg-slate-900/60 border-white/10"
      }`}>
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-6 mb-8 ${isLight ? "border-slate-200" : "border-white/10"}`}>
          <div>
            <span className={`text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full font-bold border ${
              isLight 
                ? "text-indigo-600 bg-indigo-50 border-indigo-200" 
                : "text-indigo-305 bg-indigo-500/15 border-indigo-500/10"
            }`}>
              Step 2 of 3 • Research Intake
            </span>
            <h2 className={`text-2xl font-bold font-sans mt-2 flex items-center gap-2 ${isLight ? "text-slate-900" : "text-white"}`}>
              <ClipboardList className={`w-6 h-6 ${isLight ? "text-indigo-600" : "text-indigo-400"}`} />
              <span>Personal Clinical Profile</span>
            </h2>
          </div>
          <div className={`p-3 border rounded-2xl text-[11px] ${
            isLight ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-slate-950 border-white/10 text-slate-400"
          }`}>
            Participant ID: <span className="font-mono text-indigo-505 font-bold">{user.id}</span>
          </div>
        </div>

        {error && (
          <div className={`mb-6 p-4 border text-xs rounded-xl flex items-center gap-2 ${
            isLight 
              ? "bg-rose-50 border-rose-200 text-rose-800" 
              : "bg-rose-950/40 border-rose-500/35 text-rose-300"
          }`}>
            <span>⚠️</span>
            <p className="font-semibold">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* PHOTO UPLOAD BOX with interactive styling representing a premium clinical device */}
          <div className={`border rounded-2xl p-5 flex flex-col md:flex-row items-center gap-5 ${
            isLight ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-white/10"
          }`}>
            <div 
              onDragEnter={handleDrag}
              onDragOver={handleDrag}
              onDragLeave={handleDrag}
              onDrop={handleDrop}
              className={`w-32 h-32 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center relative overflow-hidden transition-all ${
                dragActive 
                  ? "border-indigo-500 bg-indigo-500/20" 
                  : isLight 
                    ? "border-slate-300 bg-slate-100/70 hover:border-indigo-550 hover:bg-slate-100" 
                    : "border-white/20 bg-slate-900 hover:border-indigo-400"
              }`}
            >
              {photoUrl ? (
                <>
                  <img src={photoUrl} alt="Participant Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotoUrl("")}
                    className="absolute bottom-1 right-1 bg-red-650 hover:bg-red-700 text-white rounded p-1 text-[9px] font-bold cursor-pointer transition uppercase"
                  >
                    Clear
                  </button>
                </>
              ) : (
                <label className="flex flex-col items-center justify-center cursor-pointer p-3 text-center w-full h-full">
                  <span className="text-2xl mb-1">📷</span>
                  <span className={`text-[10px] font-extrabold uppercase tracking-wide ${isLight ? "text-slate-700" : "text-slate-300"}`}>Select Photo</span>
                  <span className={`text-[8px] mt-0.5 ${isLight ? "text-slate-400 font-medium" : "text-slate-500"}`}>Drag-and-Drop</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        handleFile(e.target.files[0]);
                      }
                    }}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <div className="flex-1 text-center md:text-left">
              <h4 className={`text-xs font-bold uppercase tracking-wider font-sans ${isLight ? "text-slate-805" : "text-white"}`}>Research Profile Photo</h4>
              <p className={`text-[11px] mt-1 leading-relaxed ${isLight ? "text-slate-600" : "text-slate-400"}`}>
                Confirm institutional fidelity by uploading an identification passport photo (JPG/PNG). This photo persists within the secure administrative registry. Ensure it is cropped neatly to focus on facial features.
              </p>
              <div className="mt-2 flex flex-wrap gap-2 justify-center md:justify-start">
                <span className={`text-[9px] rounded-md px-2 py-0.5 font-mono uppercase font-extrabold tracking-wide border ${
                  isLight ? "bg-slate-20s border-slate-200 text-slate-700" : "bg-slate-800 border-white/5 text-slate-300"
                }`}>
                  Durable Cloud Database Persistence
                </span>
                <span className={`text-[9px] rounded-md px-2 py-0.5 font-mono uppercase font-extrabold tracking-wide border ${
                  isLight ? "bg-indigo-50 border-indigo-200 text-indigo-700" : "bg-indigo-500/20 border-indigo-500/20 text-indigo-305"
                }`}>
                  JPEG / PNG Limit 5MB
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={`block text-[10px] font-mono tracking-wider uppercase mb-1.5 font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Full Name *
              </label>
              <div className="relative">
                <UserCheck className={`absolute left-4 top-3.5 w-4 h-4 ${isLight ? "text-slate-400" : "text-slate-500"}`} />
                <input
                  type="text"
                  required
                  placeholder="Vijay Anand"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={`w-full border rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none transition ${
                    isLight 
                      ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white placeholder:text-slate-400" 
                      : "bg-slate-950/80 border-white/10 text-white focus:border-indigo-500 placeholder:text-slate-500"
                  }`}
                  style={{ color: isLight ? "#0f172a" : "#ffffff" }}
                />
              </div>
            </div>

            <div>
              <label className={`block text-[10px] font-mono tracking-wider uppercase mb-1.5 font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Biological Age *
              </label>
              <input
                type="number"
                required
                min="6"
                max="110"
                placeholder="21"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none transition ${
                  isLight 
                    ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white placeholder:text-slate-400" 
                    : "bg-slate-950/80 border-white/10 text-white focus:border-indigo-500 placeholder:text-slate-500"
                }`}
                style={{ color: isLight ? "#0f172a" : "#ffffff" }}
              />
            </div>

            <div>
              <label className={`block text-[10px] font-mono tracking-wider uppercase mb-1.5 font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Biological Gender *
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none transition h-11 ${
                  isLight 
                    ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white" 
                    : "bg-slate-950/80 border-white/10 text-white focus:border-indigo-505"
                }`}
                style={{ color: isLight ? "#0f172a" : "#ffffff" }}
              >
                <option value="Male" className={isLight ? "bg-white text-slate-900" : "bg-slate-950 text-white"}>Male</option>
                <option value="Female" className={isLight ? "bg-white text-slate-900" : "bg-slate-950 text-white"}>Female</option>
                <option value="Non-Binary" className={isLight ? "bg-white text-slate-900" : "bg-slate-950 text-white"}>Non-Binary / Intersex</option>
                <option value="Prefer not to say" className={isLight ? "bg-white text-slate-900" : "bg-slate-950 text-white"}>Prefer not to say</option>
              </select>
            </div>

            <div>
              <label className={`block text-[10px] font-mono tracking-wider uppercase mb-1.5 font-bold ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                Contact Number *
              </label>
              <div className="relative">
                <Phone className={`absolute left-4 top-3.5 w-4 h-4 ${isLight ? "text-slate-400" : "text-slate-500"}`} />
                <input
                  type="tel"
                  required
                  placeholder="+91-9876543210"
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  className={`w-full border rounded-xl pl-12 pr-4 py-3 text-sm focus:outline-none transition font-sans ${
                    isLight 
                      ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white placeholder:text-slate-400" 
                      : "bg-slate-950/80 border-white/10 text-white focus:border-indigo-505 placeholder:text-slate-500"
                  }`}
                  style={{ color: isLight ? "#0f172a" : "#ffffff" }}
                />
              </div>
            </div>
          </div>

          <div className={`border-t my-6 ${isLight ? "border-slate-200" : "border-white/10"}`} />

          <div className="space-y-4">
            <div>
              <label className={`block text-[10px] font-mono tracking-wider uppercase mb-1.5 font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-650" : "text-slate-400"}`}>
                <Heart className="w-3.5 h-3.5 text-rose-500" />
                <span>Present illness (e.g., chronic fatigue, headache, blood pressure issues)</span>
              </label>
              <textarea
                rows={3}
                placeholder="None, or outline active physiological complications, diagnostic parameters..."
                value={presentIllness}
                onChange={(e) => setPresentIllness(e.target.value)}
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none transition resize-none ${
                  isLight 
                    ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white placeholder:text-slate-400" 
                    : "bg-slate-950/80 border-white/10 text-white focus:border-indigo-500 placeholder:text-slate-500"
                }`}
                style={{ color: isLight ? "#0f172a" : "#ffffff" }}
              />
            </div>

            <div>
              <label className={`block text-[10px] font-mono tracking-wider uppercase mb-1.5 font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-650" : "text-slate-400"}`}>
                <Activity className="w-3.5 h-3.5 text-sky-505" />
                <span>Past illness history (e.g., surgeries, asthma, cardiovascular trends)</span>
              </label>
              <textarea
                rows={3}
                placeholder="None, or provide family history, childhood illnesses, cardiovascular trends, historic diagnostic states..."
                value={pastIllness}
                onChange={(e) => setPastIllness(e.target.value)}
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none transition resize-none ${
                  isLight 
                    ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white placeholder:text-slate-400" 
                    : "bg-slate-950/80 border-white/10 text-white focus:border-indigo-500 placeholder:text-slate-500"
                }`}
                style={{ color: isLight ? "#0f172a" : "#ffffff" }}
              />
            </div>

            <div>
              <label className={`block text-[10px] font-mono tracking-wider uppercase mb-1.5 font-semibold flex items-center gap-1.5 ${isLight ? "text-slate-650" : "text-slate-400"}`}>
                <Info className="w-3.5 h-3.5 text-yellow-555" />
                <span>Any other metabolic or lifestyle issues (e.g., screen times, extreme study loads)</span>
              </label>
              <textarea
                rows={3}
                placeholder="High sedentary hours due to exam studies, shift patterns, sleep issues..."
                value={otherIssues}
                onChange={(e) => setOtherIssues(e.target.value)}
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none transition resize-none ${
                  isLight 
                    ? "bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-600 focus:bg-white placeholder:text-slate-400" 
                    : "bg-slate-950/80 border-white/10 text-white focus:border-indigo-500 placeholder:text-slate-500"
                }`}
                style={{ color: isLight ? "#0f172a" : "#ffffff" }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-550 text-white font-semibold rounded-xl transition duration-300 shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 mt-4 cursor-pointer disabled:opacity-50"
          >
            <span>{saving ? "Registering Profile Intakes..." : "Commit Profile & Proceed"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
