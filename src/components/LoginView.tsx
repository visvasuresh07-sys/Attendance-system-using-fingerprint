import React, { useState } from "react";
import { 
  Fingerprint, 
  Mail, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Info,
  Server,
  CloudLightning
} from "lucide-react";
import { attendanceService, isUsingMockMode, firebaseConfig } from "../firebaseService";
import { motion } from "motion/react";

interface LoginViewProps {
  onAddToast: (msg: string, type: "success" | "error" | "warning" | "info") => void;
}

export default function LoginView({ onAddToast }: LoginViewProps) {
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("admin123"); // populated for testing convenience
  const [name, setName] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Set default values helper
  React.useEffect(() => {
    if (isSignUp) {
      setEmail("");
      setPassword("");
    } else {
      setEmail("admin@fingertrack.com");
      setPassword("admin123");
    }
  }, [isSignUp]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!email.trim() || !password) {
      onAddToast("Please fill in all required fields.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignUp) {
        if (!name.trim()) {
          onAddToast("Please enter your name for registration.", "warning");
          setIsSubmitting(false);
          return;
        }
        await attendanceService.signup(email, password, name);
        onAddToast(`Welcome to FingerTrack, ${name}! Your account was created successfully.`, "success");
      } else {
        await attendanceService.login(email, password);
        onAddToast("Successfully authenticated! Welcome back to FingerTrack.", "success");
      }
    } catch (err: any) {
      onAddToast(err.message || "An authentication error occurred.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = () => {
    setIsSignUp(false);
    setEmail("admin@fingertrack.com");
    setPassword("admin123");
    onAddToast("Demo admin credentials pre-loaded.", "info");
  };

  return (
    <div className="min-h-screen bg-[#F6FAF7] flex flex-col items-center justify-center p-4 md:p-8 font-['Helvetica_Neue',_Helvetica,_Arial,_sans-serif]">
      {/* Decorative background blurs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#6FB98F] rounded-full blur-[140px] opacity-10 pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#3D8361] rounded-full blur-[140px] opacity-10 pointer-events-none"></div>

      <div className="w-full max-w-md z-10 space-y-6">
        {/* LOGO & TITLE */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#1F4A34] to-[#3D8361] shadow-md border border-white/10 text-white animate-pulse">
            <Fingerprint className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-[#1F4A34] tracking-tight" style={{ fontFamily: "'Arial Black', sans-serif" }}>
              FingerTrack
            </h1>
            <p className="text-[#708076] text-sm mt-1 font-medium">
              R307 Biometric Attendance System
            </p>
          </div>
        </div>

        {/* MAIN AUTHENTICATION CARD */}
        <div className="bg-white p-8 rounded-3xl shadow-xl border border-[#E3F3E9] space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold text-[#1F4A34] tracking-tight">
              {isSignUp ? "Create Administrator Account" : "Sign In to Console"}
            </h2>
            <p className="text-xs text-[#708076] mt-1">
              {isSignUp 
                ? "Register a brand new biometric manager profile." 
                : "Enter your manager credentials to access logs and stats."
              }
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name Field (Sign Up Only) */}
            {isSignUp && (
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#1F4A34] uppercase tracking-wider">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#708076]" />
                  <input
                    id="login-name"
                    type="text"
                    required
                    placeholder="e.g. Dr. Ramesh Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#F6FAF7] border border-[#E3F3E9] focus:border-[#3D8361] rounded-xl pl-10 pr-4 py-3 text-sm text-[#1E2A24] placeholder-[#708076]/50 focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#1F4A34] uppercase tracking-wider">
                Administrator Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#708076]" />
                <input
                  id="login-email"
                  type="email"
                  required
                  placeholder="admin@fingertrack.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#F6FAF7] border border-[#E3F3E9] focus:border-[#3D8361] rounded-xl pl-10 pr-4 py-3 text-sm text-[#1E2A24] placeholder-[#708076]/50 focus:outline-none transition-colors font-mono"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="block text-xs font-semibold text-[#1F4A34] uppercase tracking-wider">
                  Access Password
                </label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#708076]" />
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#F6FAF7] border border-[#E3F3E9] focus:border-[#3D8361] rounded-xl pl-10 pr-10 py-3 text-sm text-[#1E2A24] placeholder-[#708076]/50 focus:outline-none transition-colors font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#708076] hover:text-[#1F4A34] transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              id="btn-login-submit"
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 bg-gradient-to-r from-[#1F4A34] to-[#3D8361] hover:from-[#142D21] hover:to-[#1F4A34] text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition-all duration-300 flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
            >
              <span>{isSubmitting ? "Authenticating Account..." : isSignUp ? "Create Admin Profile" : "Secure Sign In"}</span>
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          {/* TOGGLE LINK */}
          <div className="pt-4 border-t border-[#E3F3E9] text-center">
            <button
              id="btn-toggle-auth-mode"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-xs font-semibold text-[#3D8361] hover:text-[#1F4A34] hover:underline cursor-pointer"
            >
              {isSignUp 
                ? "Already have an admin account? Sign in here" 
                : "Need a new admin account? Create one here"
              }
            </button>
          </div>
        </div>

        {/* DEMO / STANDALONE INFORMATION HUB */}
        <div className="space-y-3">
          {isUsingMockMode ? (
            <div className="bg-[#E3F3E9] border border-[#B9E0C7] text-[#1F4A34] rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <Info className="h-4 w-4 text-[#3D8361] shrink-0" />
                <span>Simulated Offline/Sandbox Environment</span>
              </div>
              <p className="leading-relaxed text-[#1E2A24]/80">
                You are currently running in **Sandbox Mode**. You can sign up with any email, or click the button below to instantly load the system administrator profile.
              </p>
              <button
                id="btn-fill-demo"
                type="button"
                onClick={handleQuickFill}
                className="w-full py-2 px-3 bg-white hover:bg-[#F6FAF7] border border-[#B9E0C7] text-[#1F4A34] font-bold text-[11px] uppercase tracking-wider rounded-lg shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CloudLightning className="h-3.5 w-3.5 text-[#3D8361]" />
                Instant Fill Demo Credentials
              </button>
            </div>
          ) : (
            <div className="bg-white border border-[#E3F3E9] text-[#1F4A34] rounded-2xl p-4 text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold text-[#3D8361]">
                <Server className="h-4 w-4 shrink-0" />
                <span>Live Firebase Application Link</span>
              </div>
              <p className="leading-relaxed text-[#1E2A24]/70">
                This console is communicating with your live project <code className="font-mono bg-[#F6FAF7] px-1 py-0.5 rounded border border-[#E3F3E9]">{firebaseConfig.projectId}</code>. User registrations and sign-ins will directly communicate with Firebase Authentication.
              </p>
            </div>
          )}

          {/* Footer credentials info */}
          <div className="text-center text-[11px] text-[#708076] font-mono select-none">
            FingerTrack Console v2.1 • Secure WebSocket Biometric Ingress
          </div>
        </div>
      </div>
    </div>
  );
}
