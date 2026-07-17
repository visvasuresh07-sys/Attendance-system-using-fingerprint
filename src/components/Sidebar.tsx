import React from "react";
import { LayoutDashboard, Users, ClipboardList, Fingerprint, RefreshCw, GraduationCap, LogOut } from "lucide-react";
import { isUsingMockMode, attendanceService } from "../firebaseService";

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onResetMock: () => void;
  user: { email: string; displayName?: string } | null;
  onLogout: () => void;
}

export default function Sidebar({ currentTab, setCurrentTab, onResetMock, user, onLogout }: SidebarProps) {
  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "students", label: "Students Directory", icon: Users },
    { id: "log", label: "Attendance Log", icon: ClipboardList },
    { id: "semester", label: "Semester Admin", icon: GraduationCap }
  ];

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2) || "AD";
  };

  return (
    <aside className="w-20 md:w-64 bg-gradient-to-b from-brand-sage-900 to-brand-sage-700 text-brand-white flex flex-col justify-between transition-all duration-300 select-none shadow-xl shrink-0 h-screen sticky top-0">
      <div>
        {/* Brand/Header */}
        <div className="p-4 md:p-6 border-b border-brand-sage-700/50 flex items-center justify-center md:justify-start gap-3">
          <div className="bg-brand-sage-500/20 p-2 rounded-xl border border-brand-sage-300/20 flex items-center justify-center">
            <Fingerprint className="h-6 w-6 text-brand-sage-300 animate-pulse" />
          </div>
          <span className="hidden md:block font-display font-bold text-xl tracking-tight text-brand-sage-100">
            FingerTrack
          </span>
        </div>

        {/* Navigation Items */}
        <nav className="p-3 space-y-2 mt-4">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                id={`nav-${item.id}`}
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-center md:justify-start gap-3 px-3 py-3 rounded-xl transition-all duration-200 group text-left ${
                  isActive
                    ? "bg-brand-white text-brand-sage-900 font-medium shadow-md shadow-brand-sage-900/10 scale-[1.02]"
                    : "text-brand-sage-100 hover:bg-brand-sage-700/50 hover:text-brand-white"
                }`}
              >
                <Icon
                  className={`h-5 w-5 transition-transform duration-200 group-hover:scale-110 ${
                    isActive ? "text-brand-sage-700" : "text-brand-sage-300"
                  }`}
                />
                <span className="hidden md:inline font-sans text-sm">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* User Session Profile & Log Out */}
      <div className="px-3 md:px-4">
        {user && (
          <div className="bg-brand-sage-900/50 border border-brand-sage-700/30 rounded-2xl p-2.5 md:p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-xl bg-[#3D8361] flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-xs border border-white/10">
                {getInitials(user.displayName || user.email)}
              </div>
              <div className="hidden md:block text-left overflow-hidden">
                <p className="text-xs font-semibold text-brand-sage-100 truncate">
                  {user.displayName || "Administrator"}
                </p>
                <p className="text-[10px] text-brand-sage-300 truncate font-mono">
                  {user.email}
                </p>
              </div>
            </div>
            <button
              id="btn-sidebar-logout"
              onClick={onLogout}
              title="Sign Out Session"
              className="p-1.5 hover:bg-brand-sage-700 rounded-lg text-brand-sage-300 hover:text-white transition-all cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Footer Info & Dev controls */}
      <div className="p-3 md:p-4 border-t border-brand-sage-700/40 text-center">
        {isUsingMockMode ? (
          <div className="hidden md:block bg-brand-sage-900/40 border border-brand-sage-700/40 rounded-xl p-3 mb-3 text-left">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="h-2 w-2 rounded-full bg-brand-sage-300 animate-pulse"></span>
              <span className="text-[10px] font-mono tracking-widest text-brand-sage-300 uppercase">
                Mock Sandbox
              </span>
            </div>
            <p className="text-[11px] text-brand-sage-100/80 leading-relaxed font-sans">
              Running in local simulation mode. Real-time updates are saved to localStorage.
            </p>
            <button
              id="btn-reset-mock"
              onClick={onResetMock}
              className="mt-2 w-full flex items-center justify-center gap-1.5 py-1.5 px-2 bg-brand-sage-700 hover:bg-brand-sage-500 hover:text-brand-sage-900 transition-colors rounded-lg text-[10px] font-mono text-brand-sage-100 border border-brand-sage-300/20"
            >
              <RefreshCw className="h-3 w-3" />
              Reset Mock Data
            </button>
          </div>
        ) : (
          <div className="hidden md:block bg-brand-sage-900/40 border border-brand-sage-700/40 rounded-xl p-3 mb-1 text-left">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-sage-500"></span>
              <span className="text-[10px] font-mono tracking-widest text-brand-sage-300 uppercase">
                Firebase Live
              </span>
            </div>
            <p className="text-[11px] text-brand-sage-100/80 mt-1 leading-relaxed">
              Connected to real-time database cloud.
            </p>
          </div>
        )}
        <div className="text-[10px] text-brand-sage-300 font-mono hidden md:block">
          v1.0.4 • ESP8266 Link
        </div>
        <div className="block md:hidden text-center text-brand-sage-300 py-1 font-mono text-xs">
          {isUsingMockMode ? "M" : "F"}
        </div>
      </div>
    </aside>
  );
}
