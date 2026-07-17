/**
 * Firebase Realtime Database and Mock Database Engine Service
 * 
 * This module handles all database reads/writes for FingerTrack.
 * It features a Dual-Engine architecture:
 * 1. Real Firebase RTDB: Used if valid Firebase credentials are provided.
 * 2. Mock LocalStorage DB: Activates automatically when placeholder credentials are used.
 *    This allows the application to be fully interactive and populated with 8 Indian student
 *    profiles and 7 days of historical logs for immediate testing in the sandbox preview.
 */

import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase, ref, onValue, set, update, get } from "firebase/database";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Student, AttendanceDatabase, AttendanceRecord, DailyAttendance } from "./types";

// ============================================================================
// 🔑 FIREBASE REALTIME DATABASE CONFIGURATION PLACEHOLDER
// Paste your real Firebase credentials here!
// Make sure databaseURL points to your Firebase Realtime Database instance.
// ============================================================================
export const firebaseConfig = {
  apiKey: "AIzaSyB29x4nG3j3udigbG0BpCwO9gFib8ZxPuE",
  authDomain: "finger-track.firebaseapp.com",
  databaseURL: "https://finger-track-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "finger-track",
  storageBucket: "finger-track.firebasestorage.app",
  messagingSenderId: "575815202148",
  appId: "1:575815202148:web:79e40f94cbcb4303f0b671",
  measurementId: "G-11GZT69WFP"
};

// Check if credentials are placeholders or empty
const isPlaceholder = (config: typeof firebaseConfig) => {
  return (
    !config ||
    config.apiKey === "YOUR_API_KEY" ||
    config.databaseURL === "YOUR_DATABASE_URL" ||
    config.apiKey.trim() === "" ||
    config.databaseURL.trim() === ""
  );
};

export const isUsingMockMode = isPlaceholder(firebaseConfig);

// Initialize Firebase App, Database, & Auth securely
let firebaseDb: any = null;
let firebaseAuth: any = null;
if (!isUsingMockMode) {
  try {
    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    firebaseDb = getDatabase(app);
    firebaseAuth = getAuth(app);
    console.log("🟢 FingerTrack: Real Firebase RTDB & Auth Initialized.");
  } catch (error) {
    console.error("🔴 FingerTrack: Failed to initialize real Firebase services. Falling back to Mock.", error);
  }
}

// Mock Authentication State
const mockAuthListeners: ((user: { email: string; displayName?: string } | null) => void)[] = [];

const getMockUser = () => {
  const stored = localStorage.getItem("fingertrack_mock_user");
  return stored ? JSON.parse(stored) : null;
};

const notifyMockAuthListeners = () => {
  const user = getMockUser();
  mockAuthListeners.forEach(cb => cb(user));
};

// ============================================================================
// 🪵 DEFAULT/MOCK DATASET (8 ECE Students with Indian names & 7-day history)
// ============================================================================

const DEFAULT_STUDENTS: { [fingerprintId: string]: Student } = {
  "1": { fingerprintId: "1", name: "Arjun Mehta", rollNo: "ECE202601", className: "ECE-A", registeredOn: "2026-07-01T09:00:00Z" },
  "2": { fingerprintId: "2", name: "Aravind Kumar", rollNo: "ECE202602", className: "ECE-A", registeredOn: "2026-07-01T09:15:00Z" },
  "3": { fingerprintId: "3", name: "Priya Sharma", rollNo: "ECE202603", className: "ECE-A", registeredOn: "2026-07-01T09:30:00Z" },
  "4": { fingerprintId: "4", name: "Ananya Nair", rollNo: "ECE202604", className: "ECE-B", registeredOn: "2026-07-02T10:00:00Z" },
  "5": { fingerprintId: "5", name: "Sai Teja", rollNo: "ECE202605", className: "ECE-B", registeredOn: "2026-07-02T10:15:00Z" },
  "6": { fingerprintId: "6", name: "Rohan Das", rollNo: "ECE202606", className: "ECE-B", registeredOn: "2026-07-02T10:30:00Z" },
  "7": { fingerprintId: "7", name: "Meera Pillai", rollNo: "ECE202607", className: "ECE-C", registeredOn: "2026-07-03T11:00:00Z" },
  "8": { fingerprintId: "8", name: "Vikram Singh", rollNo: "ECE202608", className: "ECE-C", registeredOn: "2026-07-03T11:15:00Z" }
};

// Generates 7 days of realistic history leading up to 2026-07-13 (today)
const generateDefaultAttendance = (): AttendanceDatabase => {
  return {
    "2026-07-07": {
      "1": { inTime: "08:45", outTime: "16:30", status: "Completed" },
      "2": { inTime: "09:02", outTime: "16:45", status: "Completed" },
      "3": { inTime: "08:50", outTime: "16:15", status: "Completed" },
      "4": { inTime: "09:10", outTime: "17:05", status: "Completed" },
      "6": { inTime: "09:25", outTime: "16:55", status: "Completed" }
    },
    "2026-07-08": {
      "1": { inTime: "08:40", outTime: "16:20", status: "Completed" },
      "2": { inTime: "09:15", outTime: "17:00", status: "Completed" },
      "3": { inTime: "08:55", outTime: "16:10", status: "Completed" },
      "5": { inTime: "09:05", outTime: "16:40", status: "Completed" },
      "6": { inTime: "09:30", outTime: "17:10", status: "Completed" },
      "8": { inTime: "09:12", outTime: "16:50", status: "Completed" }
    },
    "2026-07-09": {
      "1": { inTime: "08:42", outTime: "16:35", status: "Completed" },
      "2": { inTime: "09:05", outTime: "16:52", status: "Completed" },
      "3": { inTime: "08:48", outTime: "16:15", status: "Completed" },
      "4": { inTime: "09:00", outTime: "17:00", status: "Completed" },
      "5": { inTime: "09:15", outTime: "16:30", status: "Completed" },
      "7": { inTime: "08:55", outTime: "16:05", status: "Completed" },
      "8": { inTime: "09:10", outTime: "16:45", status: "Completed" }
    },
    "2026-07-10": {
      "2": { inTime: "09:00", outTime: "16:50", status: "Completed" },
      "3": { inTime: "08:52", outTime: "16:20", status: "Completed" },
      "4": { inTime: "09:08", outTime: "17:02", status: "Completed" },
      "6": { inTime: "09:20", outTime: "16:40", status: "Completed" },
      "7": { inTime: "09:05", outTime: "16:15", status: "Completed" }
    },
    "2026-07-11": { // Saturday
      "1": { inTime: "09:00", outTime: "13:00", status: "Completed" },
      "3": { inTime: "08:45", outTime: "12:45", status: "Completed" },
      "8": { inTime: "09:15", outTime: "13:15", status: "Completed" }
    },
    "2026-07-12": {
      // Sunday - Zero scans/holiday
    },
    "2026-07-13": { // Today (Simulated current state)
      "1": { inTime: "08:45", outTime: "16:30", status: "Completed" },
      "2": { inTime: "09:12", outTime: null, status: "In" },
      "3": { inTime: "08:50", outTime: "16:15", status: "Completed" },
      "4": { inTime: "09:05", outTime: null, status: "In" },
      "6": { inTime: "09:30", outTime: "17:00", status: "Completed" },
      "8": { inTime: "09:15", outTime: null, status: "In" }
    }
  };
};

// ============================================================================
// 💾 MOCK DATABASE / LOCAL STORAGE ENGINE (For standalone local preview)
// ============================================================================

const KEYS = {
  STUDENTS: "fingertrack_students",
  ATTENDANCE: "fingertrack_attendance"
};

const getMockStudents = (): Student[] => {
  const stored = localStorage.getItem(KEYS.STUDENTS);
  if (!stored) {
    localStorage.setItem(KEYS.STUDENTS, JSON.stringify(DEFAULT_STUDENTS));
    return Object.values(DEFAULT_STUDENTS);
  }
  const parsed = JSON.parse(stored);
  return Object.values(parsed);
};

const getMockAttendance = (): AttendanceDatabase => {
  const stored = localStorage.getItem(KEYS.ATTENDANCE);
  if (!stored) {
    const data = generateDefaultAttendance();
    localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(data));
    return data;
  }
  return JSON.parse(stored);
};

const saveMockStudents = (studentsObj: { [id: string]: Student }) => {
  localStorage.setItem(KEYS.STUDENTS, JSON.stringify(studentsObj));
  notifyStudentListeners();
};

const saveMockAttendance = (attendanceObj: AttendanceDatabase) => {
  localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify(attendanceObj));
  notifyAttendanceListeners();
};

// Simple PubSub system for real-time live preview simulation
type Listener<T> = (data: T) => void;
const studentListeners: Listener<Student[]>[] = [];
const attendanceListeners: Listener<AttendanceDatabase>[] = [];

const notifyStudentListeners = () => {
  const students = getMockStudents();
  studentListeners.forEach(cb => cb(students));
};

const notifyAttendanceListeners = () => {
  const attendance = getMockAttendance();
  attendanceListeners.forEach(cb => cb(attendance));
};

// ============================================================================
// 🌐 UNIFIED PUBLIC API (Switches dynamically between Real Firebase and Mock)
// ============================================================================

export const attendanceService = {
  /**
   * Subscribes to authentication state changes (real or mock)
   */
  subscribeAuth(onUpdate: (user: { email: string; displayName?: string } | null) => void): () => void {
    if (isUsingMockMode || !firebaseAuth) {
      mockAuthListeners.push(onUpdate);
      // Trigger immediately with current mock user
      onUpdate(getMockUser());
      return () => {
        const index = mockAuthListeners.indexOf(onUpdate);
        if (index > -1) mockAuthListeners.splice(index, 1);
      };
    } else {
      const unsubscribe = onAuthStateChanged(firebaseAuth, (firebaseUser) => {
        if (firebaseUser) {
          onUpdate({
            email: firebaseUser.email || "",
            displayName: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "User"
          });
        } else {
          onUpdate(null);
        }
      }, (error) => {
        console.error("Firebase auth state listener error:", error);
      });
      return unsubscribe;
    }
  },

  /**
   * Authenticates an administrator / user
   */
  async login(email: string, password: string): Promise<void> {
    const trimmedEmail = email.trim().toLowerCase();
    
    if (isUsingMockMode || !firebaseAuth) {
      // 1. Check if Default Demo Credentials
      if (trimmedEmail === "admin@fingertrack.com" && password === "admin123") {
        const user = { email: trimmedEmail, displayName: "System Admin" };
        localStorage.setItem("fingertrack_mock_user", JSON.stringify(user));
        notifyMockAuthListeners();
        return;
      }

      // 2. Check if Registered Mock Accounts
      const registeredStr = localStorage.getItem("fingertrack_mock_accounts");
      const accounts = registeredStr ? JSON.parse(registeredStr) : {};
      
      if (accounts[trimmedEmail] && accounts[trimmedEmail].password === password) {
        const user = { email: trimmedEmail, displayName: accounts[trimmedEmail].name || "Admin" };
        localStorage.setItem("fingertrack_mock_user", JSON.stringify(user));
        notifyMockAuthListeners();
        return;
      }

      throw new Error("Invalid credentials. Use admin@fingertrack.com with password admin123, or sign up for a new account.");
    } else {
      await signInWithEmailAndPassword(firebaseAuth, email, password);
    }
  },

  /**
   * Registers a new administrator / user
   */
  async signup(email: string, password: string, name: string): Promise<void> {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedName = name.trim();

    if (!trimmedEmail || !password || !trimmedName) {
      throw new Error("All registration fields are required.");
    }

    if (password.length < 6) {
      throw new Error("Password must be at least 6 characters long.");
    }

    if (isUsingMockMode || !firebaseAuth) {
      // Check if duplicate in mock accounts
      const registeredStr = localStorage.getItem("fingertrack_mock_accounts");
      const accounts = registeredStr ? JSON.parse(registeredStr) : {};

      if (trimmedEmail === "admin@fingertrack.com" || accounts[trimmedEmail]) {
        throw new Error("An account with this email already exists.");
      }

      // Register
      accounts[trimmedEmail] = { password, name: trimmedName };
      localStorage.setItem("fingertrack_mock_accounts", JSON.stringify(accounts));

      // Auto login
      const user = { email: trimmedEmail, displayName: trimmedName };
      localStorage.setItem("fingertrack_mock_user", JSON.stringify(user));
      notifyMockAuthListeners();
      return;
    } else {
      const userCredential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      if (userCredential.user) {
        await updateProfile(userCredential.user, {
          displayName: trimmedName
        });
      }
    }
  },

  /**
   * Sign out the active session
   */
  async logout(): Promise<void> {
    if (isUsingMockMode || !firebaseAuth) {
      localStorage.removeItem("fingertrack_mock_user");
      notifyMockAuthListeners();
      return Promise.resolve();
    } else {
      await signOut(firebaseAuth);
    }
  },

  /**
   * Subscribes to real-time student updates
   */
  subscribeStudents(onUpdate: (students: Student[]) => void): () => void {
    if (isUsingMockMode || !firebaseDb) {
      studentListeners.push(onUpdate);
      // Immediate trigger with initial values
      onUpdate(getMockStudents());
      return () => {
        const index = studentListeners.indexOf(onUpdate);
        if (index > -1) studentListeners.splice(index, 1);
      };
    } else {
      const studentsRef = ref(firebaseDb, "students");
      const unsubscribe = onValue(studentsRef, (snapshot) => {
        const val = snapshot.val();
        if (val) {
          onUpdate(Object.values(val));
        } else {
          onUpdate([]);
        }
      }, (error) => {
        console.error("Firebase read error (students):", error);
      });
      return unsubscribe;
    }
  },

  /**
   * Subscribes to real-time attendance updates (all nodes)
   */
  subscribeAttendance(onUpdate: (attendance: AttendanceDatabase) => void): () => void {
    if (isUsingMockMode || !firebaseDb) {
      attendanceListeners.push(onUpdate);
      onUpdate(getMockAttendance());
      return () => {
        const index = attendanceListeners.indexOf(onUpdate);
        if (index > -1) attendanceListeners.splice(index, 1);
      };
    } else {
      const attendanceRef = ref(firebaseDb, "attendance");
      const unsubscribe = onValue(attendanceRef, (snapshot) => {
        const val = snapshot.val() || {};
        onUpdate(val);
      }, (error) => {
        console.error("Firebase read error (attendance):", error);
      });
      return unsubscribe;
    }
  },

  /**
   * Adds a new student record
   */
  async addStudent(studentData: Omit<Student, "registeredOn">): Promise<void> {
    const fingerprintId = studentData.fingerprintId.trim();
    const rollNo = studentData.rollNo.trim();
    if (!fingerprintId) {
      throw new Error("Fingerprint ID is required.");
    }
    if (!/^\d+$/.test(fingerprintId)) {
      throw new Error("Fingerprint ID must be a valid numeric ID.");
    }
    if (!rollNo) {
      throw new Error("Roll Number is required.");
    }

    const newStudent: Student = {
      ...studentData,
      fingerprintId,
      rollNo,
      registeredOn: new Date().toISOString()
    };

    if (isUsingMockMode || !firebaseDb) {
      const stored = localStorage.getItem(KEYS.STUDENTS);
      const parsed = stored ? JSON.parse(stored) : { ...DEFAULT_STUDENTS };
      
      if (parsed[fingerprintId]) {
        throw new Error(`Fingerprint ID #${fingerprintId} is already assigned to ${parsed[fingerprintId].name}.`);
      }

      // Check Roll Number uniqueness
      const rollNoNormalized = rollNo.toUpperCase();
      const dupStudent = Object.values(parsed).find(
        (s: any) => s.rollNo.trim().toUpperCase() === rollNoNormalized
      ) as Student | undefined;
      
      if (dupStudent) {
        throw new Error(`Roll Number "${rollNo}" is already assigned to ${dupStudent.name}.`);
      }

      parsed[fingerprintId] = newStudent;
      saveMockStudents(parsed);
      return Promise.resolve();
    } else {
      // Real Firebase check
      const studentsSnap = await get(ref(firebaseDb, "students"));
      const studentsVal = studentsSnap.val() || {};

      if (studentsVal[fingerprintId]) {
        throw new Error(`Fingerprint ID #${fingerprintId} is already assigned to ${studentsVal[fingerprintId].name}.`);
      }

      // Check Roll Number uniqueness
      const rollNoNormalized = rollNo.toUpperCase();
      const dupStudent = Object.values(studentsVal).find(
        (s: any) => s.rollNo.trim().toUpperCase() === rollNoNormalized
      ) as Student | undefined;

      if (dupStudent) {
        throw new Error(`Roll Number "${rollNo}" is already assigned to ${dupStudent.name}.`);
      }

      const studentRef = ref(firebaseDb, `students/${fingerprintId}`);
      return set(studentRef, newStudent);
    }
  },

  /**
   * Updates an existing student record (including changing ID / Name / details)
   */
  async updateStudent(
    oldFingerprintId: string,
    studentData: Omit<Student, "registeredOn">
  ): Promise<void> {
    const newFingerprintId = studentData.fingerprintId.trim();
    const rollNo = studentData.rollNo.trim();
    if (!newFingerprintId) {
      throw new Error("Fingerprint ID is required.");
    }
    if (!/^\d+$/.test(newFingerprintId)) {
      throw new Error("Fingerprint ID must be a valid numeric ID.");
    }
    if (!rollNo) {
      throw new Error("Roll Number is required.");
    }

    if (isUsingMockMode || !firebaseDb) {
      const storedStudents = localStorage.getItem(KEYS.STUDENTS);
      const parsedStudents = storedStudents ? JSON.parse(storedStudents) : { ...DEFAULT_STUDENTS };
      
      const existingStudent = parsedStudents[oldFingerprintId];
      if (!existingStudent) {
        throw new Error(`Student with old ID #${oldFingerprintId} not found.`);
      }

      // If ID changed, verify the new ID is free
      if (newFingerprintId !== oldFingerprintId && parsedStudents[newFingerprintId]) {
        throw new Error(`Fingerprint ID #${newFingerprintId} is already assigned to ${parsedStudents[newFingerprintId].name}.`);
      }

      // Check Roll Number uniqueness (excluding current student being edited)
      const rollNoNormalized = rollNo.toUpperCase();
      const dupStudent = Object.values(parsedStudents).find(
        (s: any) => s.fingerprintId !== oldFingerprintId && s.rollNo.trim().toUpperCase() === rollNoNormalized
      ) as Student | undefined;

      if (dupStudent) {
        throw new Error(`Roll Number "${rollNo}" is already assigned to ${dupStudent.name}.`);
      }

      const updatedStudent: Student = {
        ...studentData,
        fingerprintId: newFingerprintId,
        rollNo,
        registeredOn: existingStudent.registeredOn || new Date().toISOString()
      };

      if (newFingerprintId !== oldFingerprintId) {
        // Delete old student, add new student
        delete parsedStudents[oldFingerprintId];
        parsedStudents[newFingerprintId] = updatedStudent;

        // Migrate attendance logs
        const storedAtt = localStorage.getItem(KEYS.ATTENDANCE);
        if (storedAtt) {
          const parsedAtt = JSON.parse(storedAtt) as AttendanceDatabase;
          let changed = false;
          Object.keys(parsedAtt).forEach((date) => {
            if (parsedAtt[date] && parsedAtt[date][oldFingerprintId]) {
              parsedAtt[date][newFingerprintId] = parsedAtt[date][oldFingerprintId];
              delete parsedAtt[date][oldFingerprintId];
              changed = true;
            }
          });
          if (changed) {
            saveMockAttendance(parsedAtt);
          }
        }
      } else {
        // Just update existing student
        parsedStudents[oldFingerprintId] = updatedStudent;
      }

      saveMockStudents(parsedStudents);
      return Promise.resolve();
    } else {
      // Real Firebase Mode
      const studentsRef = ref(firebaseDb, "students");
      const studentsSnap = await get(studentsRef);
      const allStudents = studentsSnap.val() || {};

      const existingStudent = allStudents[oldFingerprintId];
      if (!existingStudent) {
        throw new Error(`Student with old ID #${oldFingerprintId} not found.`);
      }

      // If ID changed, verify the new ID is free
      if (newFingerprintId !== oldFingerprintId && allStudents[newFingerprintId]) {
        throw new Error(`Fingerprint ID #${newFingerprintId} is already assigned to ${allStudents[newFingerprintId].name}.`);
      }

      // Check Roll Number uniqueness (excluding current student being edited)
      const rollNoNormalized = rollNo.toUpperCase();
      const dupStudent = Object.values(allStudents).find(
        (s: any) => s.fingerprintId !== oldFingerprintId && s.rollNo.trim().toUpperCase() === rollNoNormalized
      ) as Student | undefined;

      if (dupStudent) {
        throw new Error(`Roll Number "${rollNo}" is already assigned to ${dupStudent.name}.`);
      }

      const updatedStudent: Student = {
        ...studentData,
        fingerprintId: newFingerprintId,
        rollNo,
        registeredOn: existingStudent.registeredOn || new Date().toISOString()
      };

      if (newFingerprintId !== oldFingerprintId) {
        const newStudentRef = ref(firebaseDb, `students/${newFingerprintId}`);
        // Write new node and delete old node
        await set(newStudentRef, updatedStudent);
        await set(ref(firebaseDb, `students/${oldFingerprintId}`), null);

        // Migrate attendance records in Firebase
        const attendanceRef = ref(firebaseDb, "attendance");
        const attendanceSnap = await get(attendanceRef);
        if (attendanceSnap.exists()) {
          const attendanceData = attendanceSnap.val() as AttendanceDatabase;
          for (const date of Object.keys(attendanceData)) {
            if (attendanceData[date] && attendanceData[date][oldFingerprintId]) {
              const record = attendanceData[date][oldFingerprintId];
              await set(ref(firebaseDb, `attendance/${date}/${newFingerprintId}`), record);
              await set(ref(firebaseDb, `attendance/${date}/${oldFingerprintId}`), null);
            }
          }
        }
      } else {
        // Just update existing node
        await set(ref(firebaseDb, `students/${oldFingerprintId}`), updatedStudent);
      }
    }
  },

  /**
   * Simulates a fingerprint scanner match action.
   * This logic matches exactly what the hardware script executes.
   * First scan on date = IN. Second scan = OUT. Third scan = IGNORED.
   */
  async simulateScan(
    fingerprintId: string,
    customTime?: string, // optional for historic loading
    customDate?: string  // optional (e.g. YYYY-MM-DD)
  ): Promise<{
    success: boolean;
    studentName: string;
    action: "IN" | "OUT" | "IGNORED";
    time: string;
    message: string;
  }> {
    // Determine target date and time
    const now = new Date();
    const dateStr = customDate || now.toISOString().split("T")[0]; // YYYY-MM-DD
    
    // Format current time as HH:MM
    let timeStr = customTime;
    if (!timeStr) {
      const hrs = String(now.getHours()).padStart(2, "0");
      const mins = String(now.getMinutes()).padStart(2, "0");
      timeStr = `${hrs}:${mins}`;
    }

    // Step 1: Find student details to confirm existence
    let student: Student | null = null;
    if (isUsingMockMode || !firebaseDb) {
      const students = getMockStudents();
      student = students.find(s => s.fingerprintId === fingerprintId) || null;
    } else {
      const studentSnap = await get(ref(firebaseDb, `students/${fingerprintId}`));
      if (studentSnap.exists()) {
        student = studentSnap.val() as Student;
      }
    }

    if (!student) {
      throw new Error(`Sensor error: Unregistered fingerprint ID #${fingerprintId} placed on scanner.`);
    }

    // Step 2: Read current attendance record for this student today
    let currentRecord: AttendanceRecord | null = null;
    if (isUsingMockMode || !firebaseDb) {
      const att = getMockAttendance();
      if (att[dateStr] && att[dateStr][fingerprintId]) {
        currentRecord = att[dateStr][fingerprintId];
      }
    } else {
      const recordSnap = await get(ref(firebaseDb, `attendance/${dateStr}/${fingerprintId}`));
      if (recordSnap.exists()) {
        currentRecord = recordSnap.val() as AttendanceRecord;
      }
    }

    // Step 3: Execute hardware matching logic
    let updatedRecord: AttendanceRecord;
    let actionResult: "IN" | "OUT" | "IGNORED";
    let msg = "";

    if (!currentRecord) {
      // First scan of the day -> Check In!
      updatedRecord = {
        inTime: timeStr,
        outTime: null,
        status: "In"
      };
      actionResult = "IN";
      msg = `${student.name} marked IN at ${timeStr}.`;
    } else if (currentRecord.status === "In") {
      // Second scan of the day -> Check Out!
      updatedRecord = {
        ...currentRecord,
        outTime: timeStr,
        status: "Completed"
      };
      actionResult = "OUT";
      msg = `${student.name} checked OUT at ${timeStr}.`;
    } else {
      // Third or subsequent scan -> Already completed! Ignore.
      actionResult = "IGNORED";
      msg = `${student.name} has already completed their attendance cycle for today (${dateStr}).`;
      return {
        success: false,
        studentName: student.name,
        action: actionResult,
        time: timeStr,
        message: msg
      };
    }

    // Step 4: Write to Database
    if (isUsingMockMode || !firebaseDb) {
      const att = getMockAttendance();
      if (!att[dateStr]) {
        att[dateStr] = {};
      }
      att[dateStr][fingerprintId] = updatedRecord;
      saveMockAttendance(att);
    } else {
      await set(ref(firebaseDb, `attendance/${dateStr}/${fingerprintId}`), updatedRecord);
    }

    return {
      success: true,
      studentName: student.name,
      action: actionResult,
      time: timeStr,
      message: msg
    };
  },

  /**
   * Resets local storage mock data back to factory defaults
   */
  resetToMockDefaults() {
    localStorage.removeItem(KEYS.STUDENTS);
    localStorage.removeItem(KEYS.ATTENDANCE);
    notifyStudentListeners();
    notifyAttendanceListeners();
    console.log("♻️ FingerTrack: Mock database reset to default 8-student dataset.");
  },

  /**
   * Performs an end-of-semester data reset.
   * Can clear only attendance logs (preserving enrolled students) or clear everything.
   */
  async performSemesterReset(clearStudents: boolean): Promise<void> {
    if (isUsingMockMode || !firebaseDb) {
      if (clearStudents) {
        localStorage.setItem(KEYS.STUDENTS, JSON.stringify({}));
      }
      localStorage.setItem(KEYS.ATTENDANCE, JSON.stringify({}));
      notifyStudentListeners();
      notifyAttendanceListeners();
    } else {
      // Real Firebase RTDB Reset
      if (clearStudents) {
        await set(ref(firebaseDb, "students"), null);
      }
      await set(ref(firebaseDb, "attendance"), null);
    }
  }
};
