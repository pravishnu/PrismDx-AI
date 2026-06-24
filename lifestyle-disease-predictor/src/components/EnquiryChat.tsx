import React, { useState, useEffect, useRef } from "react";
import { User } from "../types";
import { MessageSquare, Send, X, ShieldAlert, Check, MessageCircle, Sparkles } from "lucide-react";

interface EnquiryChatProps {
  user?: User | null;
  theme?: "light" | "dark";
}

export default function EnquiryChat({ user, theme = "dark" }: EnquiryChatProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messageText, setMessageText] = useState<string>("");
  const [messages, setMessages] = useState<any[]>([]);
  const [threadLoading, setThreadLoading] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Fallback guest identifiers for unauthenticated visitors
  const [guestId] = useState<string>(() => {
    let id = localStorage.getItem("biopredict_guest_id");
    if (!id) {
      id = "guest_" + Math.random().toString(36).substring(2, 9);
      localStorage.setItem("biopredict_guest_id", id);
    }
    return id;
  });

  const activeUserId = user ? user.id : guestId;
  const activeUserName = user ? `${user.firstName} ${user.lastName}` : "Guest Visitor";
  const activeUserEmail = user ? user.email : "guest@biopredict.local";

  const [whatsappNumber, setWhatsappNumber] = useState<string>(() => {
    return localStorage.getItem("whatsapp_number") || "917416364981";
  });
  const [showWhatsappButton, setShowWhatsappButton] = useState<boolean>(() => {
    return localStorage.getItem("whatsapp_enabled") !== "false";
  });

  // Helper to obtain a valid bearer token (either from localStorage or generating a guest token)
  const getToken = async () => {
    let token = localStorage.getItem("biopredict_token");
    if (!token && activeUserId.startsWith("guest_")) {
      try {
        const res = await fetch(`/api/auth/guest-token/${activeUserId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.token) {
            localStorage.setItem("biopredict_token", data.token);
            token = data.token;
          }
        }
      } catch (e) {
        console.log("Error obtaining guest token fallback", e);
      }
    }
    return token;
  };

  // Poll chat messages periodically to support administrative replies too
  const fetchThread = async () => {
    if (!isOpen) return;
    try {
      const token = await getToken();
      const res = await fetch(`/api/enquiry/${activeUserId}`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.log("Unable to synchronize direct enquiry thread", err);
    }
  };

  useEffect(() => {
    fetchThread();
    let interval: any;
    if (isOpen) {
      interval = setInterval(fetchThread, 4500); // 4.5s polling
    }
    return () => clearInterval(interval);
  }, [isOpen, activeUserId]);

  useEffect(() => {
    // Auto Scroll to bottom
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) return;

    const textToSend = messageText.trim();
    setMessageText("");

    // optimistic update
    const tempMsg = {
      id: `temp_${Date.now()}`,
      senderId: activeUserId,
      senderName: activeUserName,
      text: textToSend,
      timestamp: new Date().toISOString()
    };
    setMessages((prev) => [...prev, tempMsg]);

    const textToSendLower = textToSend.toLowerCase();
    if (textToSendLower.includes("remove whatsapp") || textToSendLower.includes("delete whatsapp") || textToSendLower.includes("disable whatsapp")) {
      setShowWhatsappButton(false);
      localStorage.setItem("whatsapp_enabled", "false");
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: `sys_ai_${Date.now()}`,
            senderId: "ai-copilot",
            senderName: "AI Study Copilot",
            text: "✅ I have successfully processed your request and removed the WhatsApp contact integration button from your application.",
            timestamp: new Date().toISOString(),
            isAdminOrDoctorAnswer: true
          }
        ]);
      }, 500);
      return; 
    } else if (textToSendLower.includes("add whatsapp") || textToSendLower.includes("enable whatsapp") || textToSendLower.includes("set whatsapp")) {
      const digits = textToSend.replace(/\D/g, "");
      if (digits && digits.length >= 8) {
        setWhatsappNumber(digits);
        setShowWhatsappButton(true);
        localStorage.setItem("whatsapp_number", digits);
        localStorage.setItem("whatsapp_enabled", "true");
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `sys_ai_${Date.now()}`,
              senderId: "ai-copilot",
              senderName: "AI Study Copilot",
              text: `✅ WhatsApp contact has been successfully configured to +${digits} and is now active for direct messaging!`,
              timestamp: new Date().toISOString(),
              isAdminOrDoctorAnswer: true
            }
          ]);
        }, 500);
      } else {
        setTimeout(() => {
          setMessages((prev) => [
            ...prev,
            {
              id: `sys_ai_${Date.now()}`,
              senderId: "ai-copilot",
              senderName: "AI Study Copilot",
              text: "💡 To configure or restore the WhatsApp integration, please type: 'set whatsapp [number]' with digits only including country code (e.g., set whatsapp 917416364981). Or use the 'Configure' options above.",
              timestamp: new Date().toISOString(),
              isAdminOrDoctorAnswer: true
            }
          ]);
        }, 500);
      }
      return;
    }

    try {
      const token = await getToken();
      const res = await fetch("/api/enquiry/send", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          studentId: activeUserId,
          studentName: activeUserName,
          studentEmail: activeUserEmail,
          text: textToSend,
          senderId: activeUserId,
          senderName: activeUserName
        })
      });

      if (!res.ok) {
        throw new Error("Unable to transmit");
      }
      
      const data = await res.json();
      setMessages(data.thread.messages || []);
    } catch (err) {
      console.log("Error sending", err);
    }
  };

  const isLightTheme = theme === "light";

  return (
    <div className="fixed bottom-6 right-6 z-55 print:hidden font-sans flex items-center justify-end gap-3.5">
      
      {/* Dynamic WhatsApp Integration Button */}
      {!isOpen && showWhatsappButton && (() => {
        const shareMsg = `Hello Dr. Sophia Reed, I have completed my lifestyle disease risk assessment as a student participant. Could you please review my longitudinal disease profiles? My registered name is ${activeUserName}.`;
        return (
          <a
            href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(shareMsg)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-14 h-14 bg-emerald-600 hover:bg-emerald-500 hover:scale-105 active:scale-95 text-white rounded-full flex items-center justify-center shadow-2xl transition-all cursor-pointer border border-emerald-500/20"
            title="Contact Clinical Coordinator on WhatsApp"
          >
            <MessageCircle className="w-6 h-6 text-white" />
          </a>
        );
      })()}

      {/* AI Doubt-Clearance Chat Bot Trigger */}
      {!isOpen && (
        <button
          onClick={() => { setIsOpen(true); setThreadLoading(true); }}
          className="w-14 h-14 bg-indigo-600 hover:bg-indigo-505 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer relative group"
          title="Open AI Doubt Clearance Assistant"
        >
          <div className="absolute right-0 top-0 w-3 h-3 bg-indigo-400 border border-white rounded-full animate-ping" />
          <MessageSquare className="w-5.5 h-5.5 text-white" />
        </button>
      )}

      {/* Floating Chat Box Panel */}
      {isOpen && (
        <div className={`w-85 h-[480px] rounded-3xl shadow-2xl flex flex-col overflow-hidden relative border transition-colors duration-200 ${
          isLightTheme 
            ? "bg-white border-slate-200 text-slate-800" 
            : "bg-slate-900 border-slate-800 text-slate-100"
        }`}>
          
          {/* AI Automated Header Banner */}
          <div className="bg-gradient-to-r from-indigo-700 to-indigo-600 p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-white/20 text-white rounded-full flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-indigo-200 animate-spin-slow" />
              </div>
              <div className="text-left">
                <h4 className="font-bold text-xs leading-none">AI Study Copilot</h4>
                <span className="text-[10px] text-indigo-100 font-medium block mt-1">● Instantly Resolving Doubts</span>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 hover:bg-white/10 text-white/80 hover:text-white rounded-lg transition"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Secure disclaimer bar & WhatsApp Controller */}
          <div className={`px-3.5 py-2.5 border-b flex flex-col gap-1.5 font-mono ${
            isLightTheme 
              ? "bg-slate-50 border-slate-100 text-slate-600" 
              : "bg-slate-950/70 border-slate-900/50 text-slate-400"
          }`}>
            <div className="text-[9px] tracking-wide flex items-center gap-1.5 leading-none">
              <ShieldAlert className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
              <span>Encrypted AI Consultation Service Active</span>
            </div>
            
            <div className={`flex items-center justify-between text-[10px] mt-1 pt-1.5 border-t ${
              isLightTheme ? "border-slate-200/50" : "border-slate-800"
            }`}>
              <div className="flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>WhatsApp: {showWhatsappButton ? (
                  <strong className={`${isLightTheme ? "text-emerald-700" : "text-emerald-400"} font-bold`}>+{whatsappNumber}</strong>
                ) : (
                  <span className="text-slate-400 italic">Disengaged</span>
                )}</span>
              </div>
              <div className="flex gap-1.5 text-[9px] font-sans">
                <button
                  onClick={() => {
                    const num = prompt("Change WhatsApp Number (numbers/country-code only, e.g. 917416364981):", whatsappNumber);
                    if (num !== null) {
                      const clean = num.replace(/\D/g, "");
                      if (clean) {
                        setWhatsappNumber(clean);
                        setShowWhatsappButton(true);
                        localStorage.setItem("whatsapp_number", clean);
                        localStorage.setItem("whatsapp_enabled", "true");
                      }
                    }
                  }}
                  className={`px-2 py-0.5 rounded cursor-pointer font-bold leading-none border transition ${
                    isLightTheme 
                      ? "bg-white border-slate-300 text-slate-700 hover:bg-slate-110" 
                      : "bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700"
                  }`}
                >
                  Configure
                </button>
                {showWhatsappButton && (
                  <button
                    onClick={() => {
                      setShowWhatsappButton(false);
                      localStorage.setItem("whatsapp_enabled", "false");
                      setMessages((prev) => [
                        ...prev,
                        {
                          id: `local_warn_${Date.now()}`,
                          senderId: "system",
                          senderName: "System Notification",
                          text: "⚠️ WhatsApp contact button has been successfully removed.",
                          timestamp: new Date().toISOString()
                        }
                      ]);
                    }}
                    className={`px-2 py-0.5 rounded cursor-pointer font-bold leading-none border transition ${
                      isLightTheme 
                        ? "bg-red-50 border-red-200 text-red-600 hover:bg-red-100" 
                        : "bg-rose-950/40 border-rose-900/50 text-rose-400 hover:bg-rose-900/30"
                    }`}
                  >
                    Remove Contact
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Messages list scroller */}
          <div className={`flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin ${
            isLightTheme ? "bg-slate-50/40" : "bg-slate-950/40"
          }`}>
            {messages.length === 0 ? (
              <div className="py-12 text-center text-xs leading-relaxed max-w-[220px] mx-auto select-none mt-4 space-y-2">
                <p className={`font-extrabold ${isLightTheme ? "text-slate-700" : "text-slate-300"}`}>
                  Heard clinical terms or guidelines you don't recognize?
                </p>
                <p className={`${isLightTheme ? "text-slate-400" : "text-slate-500"} text-[11px]`}>
                  Type any doubt or question here! Our automated AI Research Assistant will respond immediately to clear details and help rectify things.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.senderId === activeUserId;
                const isSystem = msg.senderId === "system";

                if (isSystem) {
                  return (
                    <div key={msg.id} className="text-center py-1">
                      <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-md border inline-block ${
                        isLightTheme 
                          ? "bg-amber-50 border-amber-200 text-amber-800" 
                          : "bg-amber-950/30 border-amber-900/40 text-amber-400"
                      }`}>
                        {msg.text}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[88%] text-left ${isMe ? "ml-auto items-end" : "items-start"}`}
                  >
                    <span className="text-[9px] text-slate-400 font-mono mb-0.5">{msg.senderName}</span>
                    <div
                      className={`p-3 rounded-2xl text-xs relative leading-relaxed ${
                        isMe
                          ? "bg-indigo-600 text-white font-medium rounded-tr-none shadow-sm"
                          : isLightTheme
                            ? "bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow-xs"
                            : "bg-slate-800 text-slate-100 border border-slate-700 rounded-tl-none shadow-xs"
                      }`}
                    >
                      <p className="whitespace-pre-line">{msg.text}</p>
                      
                      {isMe && (
                        <span className="absolute bottom-1 right-1.5 flex items-center">
                          <Check className="w-2.5 h-2.5 text-white/50" />
                        </span>
                      )}
                    </div>
                    <span className="text-[8px] text-slate-400 font-mono mt-0.5">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Message send form */}
          <form onSubmit={handleSendMessage} className={`p-3 border-t flex items-center gap-1.5 ${
            isLightTheme ? "border-slate-200 bg-white" : "border-slate-800 bg-slate-900"
          }`}>
            <input
              type="text"
              required
              placeholder="Ask an AI automated doubt..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className={`flex-1 text-xs px-3.5 py-2.5 rounded-xl font-medium focus:outline-none transition font-sans border focus:ring-1 ${
                isLightTheme
                  ? "bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-indigo-600 focus:ring-indigo-605"
                  : "bg-slate-950 border-slate-800 text-white focus:bg-slate-950 focus:border-indigo-500 focus:ring-indigo-500"
              }`}
              style={{ color: isLightTheme ? "#0f172a" : "#ffffff" }} // Hard override to rule out any CSS bugs
            />
            
            <button
              type="submit"
              className="p-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl flex items-center justify-center transition cursor-pointer flex-shrink-0 shadow-sm"
              title="Send to study copilot"
            >
              <Send className="w-3.5 h-3.5 text-white" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
