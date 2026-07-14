import React, { useState } from "react";
import { 
  GraduationCap, 
  Trash2, 
  AlertTriangle, 
  Calendar, 
  ShieldAlert, 
  CheckCircle2, 
  RotateCcw,
  BookOpen
} from "lucide-react";
import { Student, AttendanceDatabase } from "../types";
import { attendanceService, isUsingMockMode } from "../firebaseService";
import { motion } from "motion/react";

interface SemesterViewProps {
  students: Student[];
  attendance: AttendanceDatabase;
  onAddToast: (msg: string, type: "success" | "error" | "warning" | "info") => void;
}

export default function SemesterView({ students, attendance, onAddToast }: SemesterViewProps) {
  const [resetType, setResetType] = useState<"logs-only" | "all">("logs-only");
  const [confirmCheckbox, setConfirmCheckbox] = useState<boolean>(false);
  const [confirmPhrase, setConfirmPhrase] = useState<string>("");
  const [isResetting, setIsResetting] = useState<boolean>(false);

  // Compute stats of what will be affected
  const studentsCount = students.length;
  let totalLogsCount = 0;
  Object.values(attendance).forEach((day) => {
    totalLogsCount += Object.keys(day).length;
  });

  const REQUIRED_PHRASE = "RESET";

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!confirmCheckbox) {
      onAddToast("Please check the confirmation checkbox first.", "warning");
      return;
    }

    if (confirmPhrase !== REQUIRED_PHRASE) {
      onAddToast(`Please type "${REQUIRED_PHRASE}" in the input box to confirm.`, "warning");
      return;
    }

    setIsResetting(true);
    onAddToast("Initiating semester database wipe...", "info");

    try {
      // Small visual delay for realism & clean transitions
      setTimeout(async () => {
        const wipeStudents = resetType === "all";
        await attendanceService.performSemesterReset(wipeStudents);
        
        setIsResetting(false);
        setConfirmCheckbox(false);
        setConfirmPhrase("");
        
        if (wipeStudents) {
          onAddToast("Semester Reset Complete! All attendance logs and student records have been wiped.", "success");
        } else {
          onAddToast("Semester Reset Complete! Attendance logs cleared. Student directory is preserved.", "success");
        }
      }, 1200);
    } catch (error: any) {
      setIsResetting(false);
      onAddToast(error.message || "An error occurred during semester reset.", "error");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-brand-sage-700 tracking-tight">
          Semester Administration
        </h1>
        <p className="text-brand-muted font-sans text-sm mt-1">
          Perform standard end-of-semester data archiving, clean-ups, and biometric log resets for new terms.
        </p>
      </div>

      {/* Info Warning Alert */}
      <div className="bg-[#FFF9F6] border border-[#FBE1DA] rounded-2xl p-5 flex flex-col md:flex-row gap-4 items-start">
        <div className="bg-[#FDE3DC] p-3 rounded-xl text-brand-coral shrink-0">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h4 className="text-sm font-display font-semibold text-brand-ink">
            Critical Data Wiping Operations
          </h4>
          <p className="text-xs font-sans text-brand-muted leading-relaxed">
            These actions permanently clear historical biometric clock logs. If you are using the real Firebase Cloud Integration, please ensure your records are exported to CSV/Excel or backup databases before carrying out a wipe. This operation cannot be undone.
          </p>
        </div>
      </div>

      {/* Grid: Statistics & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Statistics Column */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm space-y-4">
            <h3 className="font-display font-semibold text-brand-ink text-sm flex items-center gap-2 border-b border-brand-sage-100 pb-3">
              <Calendar className="h-4 w-4 text-brand-sage-500" />
              Active Term Metrics
            </h3>
            
            <div className="space-y-3">
              <div className="flex justify-between items-center py-1">
                <span className="text-xs text-brand-muted">Current Semester</span>
                <span className="text-xs font-mono font-bold text-brand-sage-700 bg-brand-sage-100 px-2.5 py-0.5 rounded-full border border-brand-sage-300/30">
                  Fall Term 2026
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-xs text-brand-muted">Database Engine</span>
                <span className="text-xs font-mono font-bold text-brand-sage-700">
                  {isUsingMockMode ? "Mock Simulator (Local)" : "Firebase Realtime DB"}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-xs text-brand-muted">Student Accounts Affected</span>
                <span className="text-sm font-mono font-bold text-brand-ink">
                  {studentsCount}
                </span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-xs text-brand-muted">Clock-In Logs Pending Wipe</span>
                <span className="text-sm font-mono font-bold text-brand-coral">
                  {totalLogsCount}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm space-y-3">
            <h3 className="font-display font-semibold text-brand-ink text-sm flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-brand-sage-500" />
              Standard Semester Checklist
            </h3>
            <ul className="space-y-2 text-xs text-brand-muted leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4.5 w-4.5 text-brand-sage-500 shrink-0 mt-0.5" />
                <span>Export current student logs using "Export All Logs" in the Logs tab.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4.5 w-4.5 text-brand-sage-500 shrink-0 mt-0.5" />
                <span>Decide if current enrolled students should continue in the next term.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-4.5 w-4.5 text-brand-sage-500 shrink-0 mt-0.5" />
                <span>Perform reset operation to yield an empty biometric clock stack.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Action Panel Column */}
        <div className="lg:col-span-8">
          <form onSubmit={handleResetSubmit} className="bg-brand-white p-6 rounded-2xl border border-brand-sage-100 shadow-sm space-y-6">
            <div>
              <h2 className="text-lg font-display font-semibold text-brand-ink">
                Configure Reset Action
              </h2>
              <p className="text-xs text-brand-muted mt-0.5">
                Choose what data will be cleared from local storage or Firebase to start the next semester.
              </p>
            </div>

            {/* Reset Types Option Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Option A: Logs Only */}
              <div 
                onClick={() => setResetType("logs-only")}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                  resetType === "logs-only"
                    ? "border-brand-sage-500 bg-brand-sage-100/30 ring-1 ring-brand-sage-500/20"
                    : "border-brand-sage-100 bg-brand-bg hover:border-brand-sage-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-brand-ink font-display">
                      Wipe Attendance Logs Only
                    </span>
                    <input 
                      type="radio" 
                      name="reset-type"
                      checked={resetType === "logs-only"}
                      onChange={() => setResetType("logs-only")}
                      className="text-brand-sage-700 focus:ring-brand-sage-500/30"
                    />
                  </div>
                  <p className="text-xs text-brand-muted leading-relaxed">
                    Clears every historical calendar date and student attendance log record. Keeps all enrolled student profiles, class names, and roll numbers intact.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-brand-sage-100 text-[10px] uppercase font-mono tracking-wider text-brand-sage-700">
                  Recommended for standard terms
                </div>
              </div>

              {/* Option B: Full Wipe */}
              <div 
                onClick={() => setResetType("all")}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                  resetType === "all"
                    ? "border-brand-coral bg-[#FDF3F1]/50 ring-1 ring-brand-coral/20"
                    : "border-brand-sage-100 bg-brand-bg hover:border-brand-sage-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-brand-ink font-display text-brand-coral">
                      Full Clean Slate Reset
                    </span>
                    <input 
                      type="radio" 
                      name="reset-type"
                      checked={resetType === "all"}
                      onChange={() => setResetType("all")}
                      className="text-brand-coral focus:ring-brand-coral/30"
                    />
                  </div>
                  <p className="text-xs text-brand-muted leading-relaxed">
                    Completely resets the database schema. Wipes all attendance clock history AND completely registers out all student accounts and biometric hashes.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-brand-sage-100 text-[10px] uppercase font-mono tracking-wider text-brand-coral">
                  DANGEROUS • Hard Clear
                </div>
              </div>
            </div>

            {/* Warning Checklist and Hold Confirmation */}
            <div className="space-y-4 pt-4 border-t border-brand-sage-100">
              <h3 className="text-sm font-display font-semibold text-brand-ink flex items-center gap-1.5">
                <AlertTriangle className="h-4.5 w-4.5 text-brand-coral animate-pulse" />
                Required Confirmation Guards
              </h3>

              {/* Checkbox */}
              <label className="flex items-start gap-3 p-3 bg-brand-bg rounded-xl border border-brand-sage-100 select-none cursor-pointer hover:bg-brand-sage-100/10 transition-colors">
                <input 
                  id="checkbox-reset-confirm"
                  type="checkbox"
                  checked={confirmCheckbox}
                  onChange={(e) => setConfirmCheckbox(e.target.checked)}
                  className="mt-0.5 rounded border-brand-sage-300 text-brand-sage-700 focus:ring-brand-sage-500/30 h-4 w-4"
                />
                <span className="text-xs text-brand-ink leading-relaxed">
                  I understand that this action is strictly irreversible. All specified historical biometric data will be permanently purged from {isUsingMockMode ? "this browser session" : "the cloud Firebase RTDB database node"}.
                </span>
              </label>

              {/* Text Confirmation field */}
              <div className="space-y-1.5">
                <label className="block text-xs font-sans text-brand-muted">
                  Type <span className="font-mono font-bold text-brand-ink bg-brand-sage-100 px-1.5 py-0.5 rounded border border-brand-sage-300/30">RESET</span> below to authorize this semester-wide wipe:
                </label>
                <input 
                  id="input-reset-phrase"
                  type="text"
                  placeholder="Type RESET"
                  value={confirmPhrase}
                  onChange={(e) => setConfirmPhrase(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2 text-sm text-brand-ink font-mono focus:outline-none focus:border-brand-sage-500 focus:ring-1 focus:ring-brand-sage-500/30 transition-all"
                />
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-2">
              <button
                id="btn-perform-semester-reset"
                type="submit"
                disabled={isResetting || !confirmCheckbox || confirmPhrase !== REQUIRED_PHRASE}
                className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 font-display font-bold text-sm text-brand-white transition-all duration-300 shadow-md ${
                  isResetting
                    ? "bg-brand-sage-300 cursor-not-allowed"
                    : !confirmCheckbox || confirmPhrase !== REQUIRED_PHRASE
                    ? "bg-brand-sage-300/60 cursor-not-allowed opacity-60"
                    : resetType === "all"
                    ? "bg-brand-coral hover:bg-[#c96f57] active:scale-[0.99] cursor-pointer"
                    : "bg-brand-sage-700 hover:bg-brand-sage-900 active:scale-[0.99] cursor-pointer"
                }`}
              >
                {isResetting ? (
                  <>
                    <RotateCcw className="h-4 w-4 animate-spin" />
                    <span>Wiping Database Nodes...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    <span>
                      {resetType === "all" 
                        ? "Execute Full Clean Slate Reset" 
                        : "Purge Attendance Logs for Next Sem"}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}
