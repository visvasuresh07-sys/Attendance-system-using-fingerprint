import React, { useState, useEffect } from "react";
import Sidebar from "./components/Sidebar";
import DashboardView from "./components/DashboardView";
import StudentsView from "./components/StudentsView";
import AttendanceLogView from "./components/AttendanceLogView";
import SemesterView from "./components/SemesterView";
import ToastContainer, { ToastItem } from "./components/Toast";
import { Student, AttendanceDatabase } from "./types";
import { attendanceService } from "./firebaseService";
import { Fingerprint } from "lucide-react";
import LoginView from "./components/LoginView";

export default function App() {
  const [currentTab, setCurrentTab] = useState<string>("dashboard");
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceDatabase>({});
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [user, setUser] = useState<{ email: string; displayName?: string } | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  // Subscribe to real-time changes
  useEffect(() => {
    // Artificial slight loading delay for skeleton feel on initial load
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 600);

    const unsubAuth = attendanceService.subscribeAuth((currentUser) => {
      setUser(currentUser);
      setIsAuthLoading(false);
    });

    const unsubStudents = attendanceService.subscribeStudents((updatedStudents) => {
      setStudents(updatedStudents);
    });

    const unsubAttendance = attendanceService.subscribeAttendance((updatedAttendance) => {
      setAttendance(updatedAttendance);
    });

    return () => {
      clearTimeout(timer);
      unsubAuth();
      unsubStudents();
      unsubAttendance();
    };
  }, []);

  // Toast controls
  const handleAddToast = (message: string, type: "success" | "error" | "warning" | "info" = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
      handleRemoveToast(id);
    }, 5000);
  };

  const handleRemoveToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Factory reset action for testing purposes
  const handleResetMock = () => {
    if (window.confirm("Are you sure you want to reset all students and attendance history to factory defaults?")) {
      attendanceService.resetToMockDefaults();
      handleAddToast("Database reset to initial 8 students and 7-day logs.", "info");
    }
  };

  const handleLogout = async () => {
    try {
      await attendanceService.logout();
      handleAddToast("Successfully signed out of the manager console.", "info");
    } catch (error: any) {
      handleAddToast(error.message || "Failed to sign out.", "error");
    }
  };

  // Auth Loading Gating
  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#F6FAF7] flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4 animate-pulse text-center">
          <div className="w-14 h-14 bg-brand-sage-100 rounded-2xl flex items-center justify-center">
            <Fingerprint className="h-8 w-8 text-brand-sage-500 animate-pulse" />
          </div>
          <div className="h-4 w-32 bg-brand-sage-200 rounded-xl"></div>
          <div className="text-xs text-brand-sage-500 font-medium">Securing connection to R307 terminal...</div>
        </div>
      </div>
    );
  }

  // Not Authenticated Gating
  if (!user) {
    return (
      <div className="relative">
        <LoginView onAddToast={handleAddToast} />
        {/* Floating Global Toast Stack */}
        <ToastContainer toasts={toasts} removeToast={handleRemoveToast} />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-brand-bg text-brand-ink selection:bg-brand-sage-300 selection:text-brand-sage-900">
      
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setCurrentTab={setCurrentTab} 
        onResetMock={handleResetMock}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header Panel (Responsive indicator for small viewports) */}
        <header className="md:hidden bg-brand-sage-900 text-brand-white p-4 flex items-center justify-between border-b border-brand-sage-700/30">
          <div className="flex items-center gap-2">
            <Fingerprint className="h-5 w-5 text-brand-sage-300" />
            <span className="font-display font-bold tracking-tight text-brand-sage-100">
              FingerTrack
            </span>
          </div>
          <span className="text-[10px] bg-brand-sage-700 px-2.5 py-0.5 rounded-full font-mono uppercase">
            Active Tab: {currentTab}
          </span>
        </header>

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {isLoading ? (
            // Modern, beautiful skeleton state during initialization
            <div className="space-y-6 max-w-7xl mx-auto animate-pulse">
              <div className="h-8 w-48 bg-brand-sage-300/30 rounded-xl"></div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 bg-brand-sage-300/20 rounded-2xl border border-brand-sage-100/50"></div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="h-64 bg-brand-sage-300/20 rounded-2xl md:col-span-2"></div>
                <div className="h-64 bg-brand-sage-300/20 rounded-2xl"></div>
              </div>
            </div>
          ) : (
            // Full application container
            <div className="max-w-7xl mx-auto">
              {currentTab === "dashboard" && (
                <DashboardView 
                  students={students} 
                  attendance={attendance} 
                  onAddToast={handleAddToast}
                />
              )}
              {currentTab === "students" && (
                <StudentsView 
                  students={students} 
                  attendance={attendance} 
                  onAddToast={handleAddToast}
                />
              )}
              {currentTab === "log" && (
                <AttendanceLogView 
                  students={students} 
                  attendance={attendance} 
                  onAddToast={handleAddToast}
                />
              )}
              {currentTab === "semester" && (
                <SemesterView
                  students={students}
                  attendance={attendance}
                  onAddToast={handleAddToast}
                />
              )}
            </div>
          )}
        </div>
      </main>

      {/* Floating Global Toast Stack */}
      <ToastContainer toasts={toasts} removeToast={handleRemoveToast} />
    </div>
  );
}
