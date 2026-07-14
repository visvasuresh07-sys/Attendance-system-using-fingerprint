import React, { useState, useEffect } from "react";
import { 
  Users, 
  UserCheck, 
  DoorOpen, 
  UserMinus, 
  Fingerprint, 
  Clock, 
  ArrowRight,
  ShieldCheck,
  Zap
} from "lucide-react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from "recharts";
import { Student, AttendanceDatabase, CombinedAttendanceItem } from "../types";
import { attendanceService } from "../firebaseService";
import { motion } from "motion/react";

interface DashboardViewProps {
  students: Student[];
  attendance: AttendanceDatabase;
  onAddToast: (msg: string, type: "success" | "error" | "warning" | "info") => void;
}

export default function DashboardView({ students, attendance, onAddToast }: DashboardViewProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanResultText, setScanResultText] = useState<string>("");
  const [scannedId, setScannedId] = useState<string | null>(null);

  // Set default student select
  useEffect(() => {
    if (students.length > 0 && !selectedStudentId) {
      setSelectedStudentId(students[0].fingerprintId);
    }
  }, [students, selectedStudentId]);

  const todayStr = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

  // Statistics calculation
  const totalStudentsCount = students.length;
  
  const todayRecords = attendance[todayStr] || {};
  const presentTodayCount = Object.keys(todayRecords).length;
  
  const currentlyCheckedInCount = Object.values(todayRecords).filter(
    (r) => r.status === "In"
  ).length;
  
  const absentTodayCount = Math.max(0, totalStudentsCount - presentTodayCount);

  // Generate Recharts data for last 7 days
  const getLast7DaysData = () => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0]; // YYYY-MM-DD
      
      const records = attendance[dateStr] || {};
      const presentCount = Object.keys(records).length;

      // Extract beautiful label (e.g. "Mon 13")
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      const dayNum = d.getDate();
      const monthName = d.toLocaleDateString("en-US", { month: "short" });

      data.push({
        dateStr,
        label: `${dayName} ${dayNum} ${monthName}`,
        present: presentCount,
      });
    }
    return data;
  };

  const chartData = getLast7DaysData();

  // "Today's Activity" record creation
  const getTodayActivity = (): CombinedAttendanceItem[] => {
    return students.map((student) => {
      const record = todayRecords[student.fingerprintId];
      return {
        id: `${todayStr}_${student.fingerprintId}`,
        date: todayStr,
        fingerprintId: student.fingerprintId,
        studentName: student.name,
        rollNo: student.rollNo,
        className: student.className,
        inTime: record ? record.inTime : null,
        outTime: record ? record.outTime : null,
        status: record ? record.status : "Absent",
      };
    });
  };

  const todayActivityList = getTodayActivity();

  // Handles simulator click
  const handleSimulateScan = async () => {
    if (!selectedStudentId) {
      onAddToast("Please register or select a student first.", "error");
      return;
    }

    setIsScanning(true);
    setScanResultText("Placing finger on sensor...");
    setScannedId(selectedStudentId);

    // Dynamic scanning state delays to simulate tactile R307 capture
    setTimeout(async () => {
      setScanResultText("R307 matching biometric hash...");
      
      setTimeout(async () => {
        try {
          const res = await attendanceService.simulateScan(selectedStudentId);
          setIsScanning(false);
          setScannedId(null);
          
          if (res.success) {
            if (res.action === "IN") {
              onAddToast(`${res.studentName} marked IN at ${res.time}`, "success");
            } else if (res.action === "OUT") {
              onAddToast(`${res.studentName} marked OUT at ${res.time}`, "info");
            }
          } else {
            onAddToast(res.message, "warning");
          }
        } catch (error: any) {
          setIsScanning(false);
          setScannedId(null);
          onAddToast(error.message || "An error occurred during biometric scan simulation.", "error");
        }
      }, 800);
    }, 700);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-brand-sage-700 tracking-tight">
            Dashboard
          </h1>
          <p className="text-brand-muted font-sans text-sm mt-1">
            Biometric activity monitoring log and device status metrics.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-brand-white px-4 py-2 rounded-xl border border-brand-sage-100 shadow-sm text-sm">
          <Clock className="h-4 w-4 text-brand-sage-500" />
          <span className="font-mono text-brand-sage-700">
            {new Date().toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
          </span>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm flex items-center gap-4">
          <div className="bg-brand-sage-100 p-3 rounded-xl">
            <Users className="h-6 w-6 text-brand-sage-700" />
          </div>
          <div>
            <p className="text-xs font-sans text-brand-muted uppercase tracking-wider">
              Total Students
            </p>
            <h3 className="text-3xl font-display font-bold text-brand-ink mt-0.5">
              {totalStudentsCount}
            </h3>
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm flex items-center gap-4">
          <div className="bg-[#EBF7F0] p-3 rounded-xl">
            <UserCheck className="h-6 w-6 text-brand-sage-700" />
          </div>
          <div>
            <p className="text-xs font-sans text-brand-muted uppercase tracking-wider">
              Present Today
            </p>
            <h3 className="text-3xl font-display font-bold text-brand-sage-700 mt-0.5">
              {presentTodayCount}
            </h3>
          </div>
        </div>

        {/* Currently Checked In */}
        <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm flex items-center gap-4">
          <div className="bg-blue-50 p-3 rounded-xl">
            <DoorOpen className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <p className="text-xs font-sans text-brand-muted uppercase tracking-wider">
              Currently In
            </p>
            <h3 className="text-3xl font-display font-bold text-blue-700 mt-0.5">
              {currentlyCheckedInCount}
            </h3>
          </div>
        </div>

        {/* Absent Today */}
        <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm flex items-center gap-4">
          <div className="bg-[#FDF3F1] p-3 rounded-xl">
            <UserMinus className="h-6 w-6 text-brand-coral" />
          </div>
          <div>
            <p className="text-xs font-sans text-brand-muted uppercase tracking-wider">
              Absent Today
            </p>
            <h3 className="text-3xl font-display font-bold text-brand-coral mt-0.5">
              {absentTodayCount}
            </h3>
          </div>
        </div>
      </div>

      {/* Main Grid: Weekly Chart & Simulate R307 Scan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Weekly Bar Chart (lg:col-span-8) */}
        <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm lg:col-span-8 flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-display font-semibold text-brand-ink">
              Biometric Logs - Last 7 Days
            </h2>
            <p className="text-xs font-sans text-brand-muted mt-0.5">
              Reflects the cumulative attendance count processed per calendar date node.
            </p>
          </div>
          <div className="h-64 mt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F2" />
                <XAxis 
                  dataKey="label" 
                  tick={{ fill: "#708076", fontSize: 11 }} 
                  axisLine={false} 
                  tickLine={false} 
                />
                <YAxis 
                  allowDecimals={false} 
                  tick={{ fill: "#708076", fontSize: 11 }} 
                  axisLine={false} 
                  tickLine={false} 
                />
                <Tooltip 
                  cursor={{ fill: '#F6FAF7' }}
                  contentStyle={{ 
                    backgroundColor: "#FFFFFF", 
                    border: "1px solid #E3F3E9", 
                    borderRadius: "12px",
                    boxShadow: "0 4px 12px rgba(31, 74, 52, 0.05)",
                    fontFamily: "Inter, sans-serif"
                  }}
                />
                <Bar dataKey="present" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => {
                    const isToday = entry.dateStr === todayStr;
                    return (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={isToday ? "#3D8361" : "#6FB98F"} 
                        className="transition-all duration-300 hover:opacity-85"
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Simulate R307 Scan Biometric Panel (lg:col-span-4) */}
        <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm lg:col-span-4 flex flex-col justify-between relative overflow-hidden">
          {/* Subtle design element */}
          <div className="absolute right-[-20px] top-[-20px] text-brand-sage-100/30 -z-0">
            <Fingerprint className="h-32 w-32 stroke-[1]" />
          </div>

          <div className="relative z-10 space-y-4">
            <div>
              <div className="flex items-center gap-1.5 bg-brand-sage-100 border border-brand-sage-300/30 text-brand-sage-700 px-2 py-1 rounded-md w-fit text-[10px] font-mono uppercase tracking-wider mb-2">
                <Zap className="h-3 w-3" />
                ESP8266 HW Emulator
              </div>
              <h2 className="text-lg font-display font-semibold text-brand-ink">
                Simulate R307 Scan
              </h2>
              <p className="text-xs font-sans text-brand-muted mt-0.5 leading-relaxed">
                Trigger a virtual scan on behalf of a student. This mirrors real sensor writes to Firebase and validates cycle logic.
              </p>
            </div>

            {/* Dropdown Selection */}
            <div>
              <label className="block text-xs font-sans font-medium text-brand-ink mb-1.5">
                Select Enrolled Student
              </label>
              {students.length === 0 ? (
                <div className="text-xs text-brand-coral bg-[#FDF3F1] border border-[#FBE1DA] p-3 rounded-xl font-sans">
                  No registered students yet. Go to Students Directory to enroll a student!
                </div>
              ) : (
                <select
                  id="student-simulator-select"
                  disabled={isScanning}
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink font-sans focus:outline-none focus:border-brand-sage-500 focus:ring-1 focus:ring-brand-sage-500/30 transition-all cursor-pointer disabled:opacity-60"
                >
                  {students.map((student) => (
                    <option key={student.fingerprintId} value={student.fingerprintId}>
                      ID {student.fingerprintId} — {student.name} ({student.className})
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Pulse Button Container */}
          <div className="relative z-10 flex flex-col items-center justify-center my-6 py-2">
            <div className="relative flex items-center justify-center">
              {/* Outer soft ring */}
              {isScanning && (
                <div className="absolute w-24 h-24 rounded-full border-2 border-brand-sage-500 animate-ping opacity-35" />
              )}
              {/* Second soft wave */}
              <div className="absolute w-20 h-20 rounded-full bg-brand-sage-300/30 animate-pulse" />

              {/* Core button */}
              <button
                id="btn-trigger-scan"
                disabled={isScanning || students.length === 0}
                onClick={handleSimulateScan}
                className={`relative w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 border-2 active:scale-95 group disabled:opacity-60 disabled:pointer-events-none ${
                  isScanning 
                    ? "bg-brand-sage-700 border-brand-sage-300 text-brand-white"
                    : "bg-brand-sage-500 hover:bg-brand-sage-700 border-brand-white/40 text-brand-white cursor-pointer"
                }`}
              >
                <Fingerprint className={`h-8 w-8 ${isScanning ? "animate-pulse" : "group-hover:scale-110 duration-200"}`} />
              </button>
            </div>

            {/* Helper status text */}
            <div className="h-6 mt-4 text-center">
              {isScanning ? (
                <span className="text-xs font-mono text-brand-sage-700 animate-pulse">
                  {scanResultText}
                </span>
              ) : (
                <span className="text-xs text-brand-muted font-sans">
                  {students.length > 0 ? "Tap sensor to simulate match scan" : "Enroll students first"}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Today's Activity Table */}
      <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 border-b border-brand-sage-100 pb-4">
          <div>
            <h2 className="text-lg font-display font-semibold text-brand-ink">
              Today's Activity Log
            </h2>
            <p className="text-xs font-sans text-brand-muted mt-0.5">
              Live status list of all registered student biometrics for {todayStr}.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-brand-bg px-3 py-1 rounded-xl border border-brand-sage-100">
            <span className="h-2 w-2 rounded-full bg-brand-sage-500 animate-pulse"></span>
            <span className="text-xs font-mono text-brand-sage-700">Real-Time Sync Ready</span>
          </div>
        </div>

        {todayActivityList.length === 0 ? (
          <div className="text-center py-10">
            <Users className="h-12 w-12 text-brand-sage-300 mx-auto stroke-[1.25] mb-3" />
            <p className="font-display font-semibold text-brand-ink">No Registered Students Found</p>
            <p className="text-xs text-brand-muted mt-1 max-w-sm mx-auto">
              You must register students in the "Students Directory" tab before you can monitor daily attendance.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-brand-sage-100 text-brand-muted text-xs font-sans uppercase tracking-wider">
                  <th className="py-3 px-4 font-semibold">Fingerprint ID</th>
                  <th className="py-3 px-4 font-semibold">Student Name</th>
                  <th className="py-3 px-4 font-semibold">Roll Number</th>
                  <th className="py-3 px-4 font-semibold">Class</th>
                  <th className="py-3 px-4 font-semibold">In Time</th>
                  <th className="py-3 px-4 font-semibold">Out Time</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {todayActivityList.map((item) => {
                  let badgeClass = "";
                  let textClass = "";

                  if (item.status === "Completed") {
                    badgeClass = "bg-[#EBF7F0] text-brand-sage-700 border-[#CBEAD7]";
                    textClass = "text-brand-ink";
                  } else if (item.status === "In") {
                    badgeClass = "bg-blue-50 text-blue-700 border-blue-100";
                    textClass = "text-brand-ink";
                  } else {
                    badgeClass = "bg-[#FDF3F1] text-brand-coral border-[#FBE1DA]";
                    textClass = "text-brand-muted";
                  }

                  return (
                    <tr 
                      key={item.id} 
                      className="border-b border-brand-sage-100/50 hover:bg-brand-bg/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono text-xs text-brand-sage-700 font-bold">
                        #{item.fingerprintId.padStart(3, "0")}
                      </td>
                      <td className="py-3.5 px-4 font-sans font-medium text-sm text-brand-ink">
                        {item.studentName}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-brand-muted">
                        {item.rollNo}
                      </td>
                      <td className="py-3.5 px-4 font-sans text-xs text-brand-ink bg-brand-sage-100/40 w-fit px-2 py-0.5 rounded-md border border-brand-sage-300/20 text-center">
                        {item.className}
                      </td>
                      <td className={`py-3.5 px-4 font-mono text-xs ${item.inTime ? 'text-brand-ink font-semibold' : 'text-brand-muted'}`}>
                        {item.inTime ? (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-brand-sage-500" />
                            {item.inTime}
                          </span>
                        ) : "—"}
                      </td>
                      <td className={`py-3.5 px-4 font-mono text-xs ${item.outTime ? 'text-brand-ink font-semibold' : 'text-brand-muted'}`}>
                        {item.outTime ? (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3 text-brand-coral" />
                            {item.outTime}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeClass}`}>
                          {item.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
