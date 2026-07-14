/**
 * Types for FingerTrack student attendance monitoring dashboard
 */

export interface Student {
  fingerprintId: string; // numeric ID as string (e.g., "1", "2")
  name: string;
  rollNo: string;
  className: string;
  registeredOn: string; // ISO date string
}

export interface AttendanceRecord {
  inTime: string | null; // "HH:MM" format
  outTime: string | null; // "HH:MM" format
  status: "In" | "Completed";
}

export interface DailyAttendance {
  [fingerprintId: string]: AttendanceRecord;
}

export interface AttendanceDatabase {
  [date: string]: DailyAttendance; // Key is formatted as YYYY-MM-DD
}

export interface CombinedAttendanceItem {
  id: string; // e.g., "2026-07-13_1"
  date: string; // YYYY-MM-DD
  fingerprintId: string;
  studentName: string;
  rollNo: string;
  className: string;
  inTime: string | null;
  outTime: string | null;
  status: "In" | "Completed" | "Absent";
}
