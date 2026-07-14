import React, { useState } from "react";
import { 
  Plus, 
  Search, 
  User, 
  GraduationCap, 
  Hash, 
  History, 
  X, 
  ChevronRight, 
  FileSpreadsheet, 
  UserCheck,
  Clock,
  Calendar,
  Edit
} from "lucide-react";
import { Student, AttendanceDatabase, CombinedAttendanceItem } from "../types";
import { attendanceService } from "../firebaseService";

interface StudentsViewProps {
  students: Student[];
  attendance: AttendanceDatabase;
  onAddToast: (msg: string, type: "success" | "error" | "warning" | "info") => void;
}

export default function StudentsView({ students, attendance, onAddToast }: StudentsViewProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  
  // Add Student Form State
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newName, setNewName] = useState<string>("");
  const [newRollNo, setNewRollNo] = useState<string>("");
  const [newClass, setNewClass] = useState<string>("ECE-A");
  const [newFingerprintId, setNewFingerprintId] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Edit Student Form State
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editName, setEditName] = useState<string>("");
  const [editRollNo, setEditRollNo] = useState<string>("");
  const [editClass, setEditClass] = useState<string>("ECE-A");
  const [editFingerprintId, setEditFingerprintId] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState<boolean>(false);

  const handleStartEdit = (student: Student) => {
    setEditingStudent(student);
    setEditName(student.name);
    setEditRollNo(student.rollNo);
    setEditClass(student.className);
    setEditFingerprintId(student.fingerprintId);
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    const name = editName.trim();
    const rollNo = editRollNo.trim();
    const className = editClass.trim();
    const fingerprintId = editFingerprintId.trim();

    if (!name || !rollNo || !className || !fingerprintId) {
      onAddToast("All fields are required.", "error");
      return;
    }

    if (!/^\d+$/.test(fingerprintId)) {
      onAddToast("Fingerprint ID must be a numeric integer value.", "error");
      return;
    }

    setIsUpdating(true);

    try {
      await attendanceService.updateStudent(editingStudent.fingerprintId, {
        name,
        rollNo,
        className,
        fingerprintId
      });

      onAddToast(`Student profile for ${name} successfully updated.`, "success");
      setEditingStudent(null);
    } catch (error: any) {
      onAddToast(error.message || "Failed to update student profile.", "error");
    } finally {
      setIsUpdating(false);
    }
  };

  // Filter students based on search term (name or roll number)
  const filteredStudents = students.filter(student => 
    student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.rollNo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Get initials for Avatar
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  };

  // Count attendance records for a specific student
  const getAttendanceCount = (fingerprintId: string) => {
    let count = 0;
    Object.keys(attendance).forEach(date => {
      if (attendance[date] && attendance[date][fingerprintId]) {
        count++;
      }
    });
    return count;
  };

  // Get individual attendance records for history viewer
  const getStudentHistory = (fingerprintId: string): { date: string; inTime: string | null; outTime: string | null; status: string }[] => {
    const history: { date: string; inTime: string | null; outTime: string | null; status: string }[] = [];
    
    // Sort dates in descending order (newest first)
    const sortedDates = Object.keys(attendance).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    
    sortedDates.forEach(date => {
      if (attendance[date] && attendance[date][fingerprintId]) {
        const record = attendance[date][fingerprintId];
        history.push({
          date,
          inTime: record.inTime,
          outTime: record.outTime,
          status: record.status
        });
      }
    });
    return history;
  };

  // Handle Add Student Submission
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();

    const name = newName.trim();
    const rollNo = newRollNo.trim();
    const className = newClass.trim();
    const fingerprintId = newFingerprintId.trim();

    if (!name || !rollNo || !className || !fingerprintId) {
      onAddToast("All fields are required.", "error");
      return;
    }

    if (!/^\d+$/.test(fingerprintId)) {
      onAddToast("Fingerprint ID must be a numeric integer value.", "error");
      return;
    }

    setIsSubmitting(true);

    try {
      await attendanceService.addStudent({
        name,
        rollNo,
        className,
        fingerprintId
      });

      onAddToast(`Student ${name} successfully enrolled with ID #${fingerprintId}.`, "success");
      
      // Reset form fields
      setNewName("");
      setNewRollNo("");
      setNewFingerprintId("");
      setNewClass("ECE-A");
      setShowAddForm(false);
    } catch (error: any) {
      onAddToast(error.message || "Failed to add student. Ensure ID is unique.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in relative">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-brand-sage-700 tracking-tight">
            Students Directory
          </h1>
          <p className="text-brand-muted font-sans text-sm mt-1">
            Enroll new students and browse detailed biometric logs.
          </p>
        </div>
        
        <button
          id="btn-open-enroll"
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 bg-brand-sage-500 hover:bg-brand-sage-700 text-brand-white px-4 py-2.5 rounded-xl font-sans text-sm font-medium shadow-sm transition-all hover:scale-[1.02] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Enroll New Student
        </button>
      </div>

      {/* Search & Statistics Overview */}
      <div className="flex flex-col md:flex-row gap-4 items-center">
        {/* Search Input */}
        <div className="relative w-full md:flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-muted" />
          <input
            id="student-search-input"
            type="text"
            placeholder="Search students by name or roll number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-brand-white border border-brand-sage-100 rounded-xl pl-10 pr-4 py-3 text-sm text-brand-ink font-sans focus:outline-none focus:border-brand-sage-500 focus:ring-1 focus:ring-brand-sage-500/30 transition-all shadow-sm"
          />
        </div>
        <div className="bg-brand-white px-4 py-3 rounded-xl border border-brand-sage-100 text-xs font-sans text-brand-muted shrink-0 shadow-sm w-full md:w-auto text-center md:text-left">
          Showing <span className="font-semibold text-brand-sage-700">{filteredStudents.length}</span> of <span className="font-semibold text-brand-ink">{students.length}</span> students
        </div>
      </div>

      {/* Grid container */}
      {filteredStudents.length === 0 ? (
        <div className="bg-brand-white p-12 text-center rounded-2xl border border-brand-sage-100 shadow-sm">
          <User className="h-12 w-12 text-brand-sage-300 mx-auto stroke-[1.25] mb-3" />
          <h3 className="font-display font-semibold text-lg text-brand-ink">
            No Students Found
          </h3>
          <p className="text-sm text-brand-muted mt-1 max-w-sm mx-auto">
            {searchTerm 
              ? `No student matching "${searchTerm}" was discovered. Try checking your spelling.`
              : "No students are enrolled in FingerTrack yet. Press the 'Enroll New Student' button above to register your first biometric profile!"
            }
          </p>
          {!searchTerm && (
            <button
              onClick={() => setShowAddForm(true)}
              className="mt-4 inline-flex items-center gap-1.5 bg-brand-sage-100 hover:bg-brand-sage-300 text-brand-sage-700 px-4 py-2 rounded-xl text-xs font-sans font-medium transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Student
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredStudents.map((student) => {
            const attCount = getAttendanceCount(student.fingerprintId);
            return (
              <div 
                key={student.fingerprintId}
                className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Top Bar with Avatar & Fingerprint Badge */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-brand-sage-100 text-brand-sage-700 flex items-center justify-center font-display font-bold text-base border border-brand-sage-300/30">
                        {getInitials(student.name)}
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-brand-ink text-base leading-snug">
                          {student.name}
                        </h3>
                        <p className="font-sans text-xs text-brand-muted leading-tight">
                          Class: <span className="font-medium text-brand-ink">{student.className}</span>
                        </p>
                      </div>
                    </div>

                    <div className="bg-brand-bg px-2.5 py-1 rounded-lg border border-brand-sage-300/20 text-right flex flex-col">
                      <span className="text-[9px] font-sans text-brand-muted uppercase tracking-wider font-semibold">
                        R307 ID
                      </span>
                      <span className="font-mono text-xs text-brand-sage-700 font-bold">
                        #{student.fingerprintId.padStart(3, "0")}
                      </span>
                    </div>
                  </div>

                  {/* Core details */}
                  <div className="space-y-2 border-t border-b border-brand-sage-100/50 py-3 my-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-muted flex items-center gap-1.5">
                        <Hash className="h-3.5 w-3.5 text-brand-sage-300" /> Roll Number
                      </span>
                      <span className="font-mono font-medium text-brand-ink">{student.rollNo}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-muted flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 text-brand-sage-300" /> Academic Class
                      </span>
                      <span className="font-sans font-medium text-brand-ink">{student.className}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-brand-muted flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-brand-sage-300" /> Enrolled Date
                      </span>
                      <span className="font-mono text-brand-muted text-[11px]">
                        {new Date(student.registeredOn).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="flex items-center justify-between mt-3 pt-1">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-brand-muted font-sans uppercase">Attendance</span>
                    <span className="font-display font-bold text-sm text-brand-sage-700">
                      {attCount} {attCount === 1 ? "record" : "records"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      id={`btn-edit-${student.fingerprintId}`}
                      onClick={() => handleStartEdit(student)}
                      className="flex items-center gap-1 text-xs font-sans font-semibold text-brand-sage-600 hover:text-brand-sage-800 bg-brand-sage-100/40 hover:bg-brand-sage-100/80 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      id={`btn-history-${student.fingerprintId}`}
                      onClick={() => setSelectedStudent(student)}
                      className="flex items-center gap-1 text-xs font-sans font-semibold text-brand-sage-700 hover:text-brand-sage-900 bg-brand-sage-100/60 hover:bg-brand-sage-100 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <History className="h-3.5 w-3.5" />
                      View Log
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =====================================================================
          DIALOG: ADD STUDENT FORM MODAL
          ===================================================================== */}
      {showAddForm && (
        <div className="fixed inset-0 bg-brand-sage-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-brand-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-brand-sage-100 animate-fade-in relative">
            <button
              id="btn-close-enroll"
              onClick={() => setShowAddForm(false)}
              className="absolute right-4 top-4 text-brand-muted hover:text-brand-ink transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="bg-brand-sage-100 p-2 rounded-xl">
                <User className="h-5 w-5 text-brand-sage-700" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-brand-ink">
                  Enroll Biometric Profile
                </h3>
                <p className="text-xs text-brand-muted">
                  Create a new database link matching R307 fingerprint ID.
                </p>
              </div>
            </div>

            <form onSubmit={handleAddStudent} className="space-y-4">
              {/* Student Name */}
              <div>
                <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                  Student Name *
                </label>
                <input
                  id="enroll-name"
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink focus:outline-none focus:border-brand-sage-500"
                />
              </div>

              {/* Roll Number & Class */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                    Roll Number *
                  </label>
                  <input
                    id="enroll-roll"
                    type="text"
                    required
                    placeholder="e.g. ECE202615"
                    value={newRollNo}
                    onChange={(e) => setNewRollNo(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink font-mono focus:outline-none focus:border-brand-sage-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                    Academic Class *
                  </label>
                  <select
                    id="enroll-class"
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink focus:outline-none focus:border-brand-sage-500 cursor-pointer"
                  >
                    <option value="ECE-A">ECE-A</option>
                    <option value="ECE-B">ECE-B</option>
                    <option value="ECE-C">ECE-C</option>
                    <option value="ECE-D">ECE-D</option>
                  </select>
                </div>
              </div>

              {/* R307 Biometric Fingerprint ID */}
              <div>
                <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                  Biometric Fingerprint ID *
                </label>
                <input
                  id="enroll-fingerprint"
                  type="text"
                  required
                  placeholder="Numeric hardware index, e.g. 9"
                  value={newFingerprintId}
                  onChange={(e) => setNewFingerprintId(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink font-mono focus:outline-none focus:border-brand-sage-500"
                />
                <p className="text-[10px] text-brand-muted mt-1 leading-relaxed">
                  ⚠️ This MUST exactly match the numeric index (1, 2, 3...) assigned to the student's finger when enrolled physically on the R307 optical scanner.
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-brand-ink rounded-xl text-xs font-sans font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-enroll"
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-brand-sage-500 hover:bg-brand-sage-700 text-brand-white rounded-xl text-xs font-sans font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting ? "Enrolling..." : "Complete Registration"}
                </button>
              </div>
            </form>
          </div>
         </div>
       )}

      {/* =====================================================================
          DIALOG: EDIT STUDENT FORM MODAL
          ===================================================================== */}
      {editingStudent && (
        <div className="fixed inset-0 bg-brand-sage-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-brand-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-brand-sage-100 animate-fade-in relative">
            <button
              id="btn-close-edit"
              onClick={() => setEditingStudent(null)}
              className="absolute right-4 top-4 text-brand-muted hover:text-brand-ink transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="bg-brand-sage-100 p-2 rounded-xl">
                <Edit className="h-5 w-5 text-brand-sage-700" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-brand-ink">
                  Edit Student Profile
                </h3>
                <p className="text-xs text-brand-muted">
                  Update database records or correct typographic entries.
                </p>
              </div>
            </div>

            <form onSubmit={handleUpdateStudent} className="space-y-4">
              {/* Student Name */}
              <div>
                <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                  Student Name *
                </label>
                <input
                  id="edit-name"
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink focus:outline-none focus:border-brand-sage-500"
                />
              </div>

              {/* Roll Number & Class */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                    Roll Number *
                  </label>
                  <input
                    id="edit-roll"
                    type="text"
                    required
                    placeholder="e.g. ECE202615"
                    value={editRollNo}
                    onChange={(e) => setEditRollNo(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink font-mono focus:outline-none focus:border-brand-sage-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                    Academic Class *
                  </label>
                  <select
                    id="edit-class"
                    value={editClass}
                    onChange={(e) => setEditClass(e.target.value)}
                    className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink focus:outline-none focus:border-brand-sage-500 cursor-pointer"
                  >
                    <option value="ECE-A">ECE-A</option>
                    <option value="ECE-B">ECE-B</option>
                    <option value="ECE-C">ECE-C</option>
                    <option value="ECE-D">ECE-D</option>
                  </select>
                </div>
              </div>

              {/* R307 Biometric Fingerprint ID */}
              <div>
                <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
                  Biometric Fingerprint ID *
                </label>
                <input
                  id="edit-fingerprint"
                  type="text"
                  required
                  placeholder="Numeric hardware index, e.g. 9"
                  value={editFingerprintId}
                  onChange={(e) => setEditFingerprintId(e.target.value)}
                  className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-sm text-brand-ink font-mono focus:outline-none focus:border-brand-sage-500"
                />
                <p className="text-[10px] text-brand-muted mt-1 leading-relaxed">
                  ⚠️ Changing this ID will automatically transfer and re-link all matching historical attendance log records to this new biometric slot.
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-brand-ink rounded-xl text-xs font-sans font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-edit"
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 bg-brand-sage-500 hover:bg-brand-sage-700 text-brand-white rounded-xl text-xs font-sans font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isUpdating ? "Updating..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          DIALOG: INDIVIDUAL ATTENDANCE HISTORY LIST
          ===================================================================== */}
      {selectedStudent && (
        <div className="fixed inset-0 bg-brand-sage-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-brand-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-brand-sage-100 animate-fade-in relative flex flex-col max-h-[85vh]">
            
            <button
              id="btn-close-history"
              onClick={() => setSelectedStudent(null)}
              className="absolute right-4 top-4 text-brand-muted hover:text-brand-ink transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Profile Overview */}
            <div className="flex items-center gap-4 border-b border-brand-sage-100 pb-4 mb-4">
              <div className="w-14 h-14 rounded-xl bg-brand-sage-900 text-brand-sage-100 flex items-center justify-center font-display font-bold text-lg">
                {getInitials(selectedStudent.name)}
              </div>
              <div>
                <h3 className="font-display font-bold text-xl text-brand-ink leading-snug">
                  {selectedStudent.name}
                </h3>
                <p className="font-sans text-xs text-brand-muted">
                  Roll: <span className="font-mono font-medium text-brand-ink">{selectedStudent.rollNo}</span> • Class: <span className="font-semibold text-brand-ink">{selectedStudent.className}</span> • Biometric ID: <span className="font-mono font-bold text-brand-sage-700">#{selectedStudent.fingerprintId}</span>
                </p>
              </div>
            </div>

            {/* History Table Container */}
            <div className="flex-1 overflow-y-auto">
              <h4 className="text-xs font-sans font-semibold text-brand-muted uppercase tracking-wider mb-2">
                Biometric Scan History
              </h4>
              
              {getStudentHistory(selectedStudent.fingerprintId).length === 0 ? (
                <div className="text-center py-12 bg-brand-bg rounded-xl border border-brand-sage-100">
                  <Calendar className="h-10 w-10 text-brand-sage-300 mx-auto mb-2" />
                  <p className="text-sm font-display font-semibold text-brand-ink">No Attendance Logs Discovered</p>
                  <p className="text-xs text-brand-muted mt-0.5">This student hasn't logged any fingerprint swipes yet.</p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-brand-sage-100 text-brand-muted text-[11px] font-sans uppercase tracking-wider">
                      <th className="py-2.5 px-3 font-semibold">Calendar Date</th>
                      <th className="py-2.5 px-3 font-semibold">In Time</th>
                      <th className="py-2.5 px-3 font-semibold">Out Time</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getStudentHistory(selectedStudent.fingerprintId).map((row, index) => {
                      let badgeColor = "";
                      if (row.status === "Completed") {
                        badgeColor = "bg-[#EBF7F0] text-brand-sage-700 border-[#CBEAD7]";
                      } else {
                        badgeColor = "bg-blue-50 text-blue-700 border-blue-100";
                      }

                      return (
                        <tr 
                          key={`${selectedStudent.fingerprintId}_hist_${index}`}
                          className="border-b border-brand-sage-100/40 hover:bg-brand-bg/30 text-xs"
                        >
                          <td className="py-3 px-3 font-mono text-brand-ink font-semibold">
                            {row.date}
                          </td>
                          <td className="py-3 px-3 font-mono text-brand-sage-700">
                            {row.inTime ? (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-brand-sage-300" />
                                {row.inTime}
                              </span>
                            ) : "—"}
                          </td>
                          <td className="py-3 px-3 font-mono text-brand-coral">
                            {row.outTime ? (
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-brand-sage-300" />
                                {row.outTime}
                              </span>
                            ) : "—"}
                          </td>
                          <td className="py-3 px-3">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${badgeColor}`}>
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>

            <div className="border-t border-brand-sage-100 pt-4 mt-4 flex justify-end">
              <button
                onClick={() => setSelectedStudent(null)}
                className="px-5 py-2 bg-brand-sage-900 text-brand-white rounded-xl text-xs font-sans font-semibold hover:bg-brand-sage-700 cursor-pointer"
              >
                Close History
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
