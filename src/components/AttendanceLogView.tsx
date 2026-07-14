import React, { useState, useMemo } from "react";
import { 
  FileSpreadsheet, 
  Calendar, 
  Filter, 
  Search, 
  Clock, 
  ArrowLeft, 
  ArrowRight,
  RefreshCw,
  Info
} from "lucide-react";
import { Student, AttendanceDatabase, CombinedAttendanceItem } from "../types";

interface AttendanceLogViewProps {
  students: Student[];
  attendance: AttendanceDatabase;
  onAddToast: (msg: string, type: "success" | "error" | "warning" | "info") => void;
}

export default function AttendanceLogView({ students, attendance, onAddToast }: AttendanceLogViewProps) {
  // Set default dates for range: last 7 days from today (2026-07-13)
  const todayStr = new Date().toISOString().split("T")[0];
  const sevenDaysAgoStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split("T")[0];
  })();

  const [startDate, setStartDate] = useState<string>(sevenDaysAgoStr);
  const [endDate, setEndDate] = useState<string>(todayStr);
  const [statusFilter, setStatusFilter] = useState<string>("All"); // All, In, Completed, Absent
  const [searchQuery, setSearchQuery] = useState<string>("");
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 15;

  // Generate all dates in selected range (inclusive)
  const datesInRange = useMemo(() => {
    const dates: string[] = [];
    if (!startDate || !endDate) return dates;
    
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    // Safety guard to avoid locking browser on massive range inputs
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 60) {
      // Limit to max 60 days in UI for performance, notify user in component if needed
      const maxDate = new Date(start);
      maxDate.setDate(maxDate.getDate() + 60);
      let curr = new Date(start);
      while (curr <= maxDate) {
        dates.push(curr.toISOString().split("T")[0]);
        curr.setDate(curr.getDate() + 1);
      }
    } else {
      let curr = new Date(start);
      while (curr <= end) {
        dates.push(curr.toISOString().split("T")[0]);
        curr.setDate(curr.getDate() + 1);
      }
    }
    
    return dates.reverse(); // Show newest dates first
  }, [startDate, endDate]);

  // Construct combined items list for filtering
  const allLogs = useMemo(() => {
    const logs: CombinedAttendanceItem[] = [];
    if (students.length === 0) return logs;

    datesInRange.forEach(date => {
      const dailyRecords = attendance[date] || {};
      
      students.forEach(student => {
        const record = dailyRecords[student.fingerprintId];
        const status = record ? record.status : "Absent";
        
        logs.push({
          id: `${date}_${student.fingerprintId}`,
          date,
          fingerprintId: student.fingerprintId,
          studentName: student.name,
          rollNo: student.rollNo,
          className: student.className,
          inTime: record ? record.inTime : null,
          outTime: record ? record.outTime : null,
          status
        });
      });
    });

    return logs;
  }, [students, attendance, datesInRange]);

  // Filter logs based on search query and status filter
  const filteredLogs = useMemo(() => {
    return allLogs.filter(item => {
      // Search matches name, roll no, class or fingerprint ID
      const matchesSearch = 
        item.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.className.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `#${item.fingerprintId}`.includes(searchQuery);

      // Status matches
      const matchesStatus = 
        statusFilter === "All" || 
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [allLogs, searchQuery, statusFilter]);

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate, statusFilter, searchQuery]);

  // Paginated Logs
  const paginatedLogs = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredLogs, currentPage]);

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage) || 1;

  // Handle Export to CSV
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) {
      onAddToast("No records available to export.", "warning");
      return;
    }

    try {
      const headers = ["Calendar Date", "Fingerprint ID", "Student Name", "Roll Number", "Class", "In Time", "Out Time", "Attendance Status"];
      
      const rows = filteredLogs.map(item => [
        item.date,
        `ID ${item.fingerprintId}`,
        item.studentName,
        item.rollNo,
        item.className,
        item.inTime || "—",
        item.outTime || "—",
        item.status
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(","))
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      
      link.setAttribute("href", url);
      link.setAttribute("download", `FingerTrack_Attendance_Report_${startDate}_to_${endDate}.csv`);
      document.body.appendChild(link);
      
      link.click();
      document.body.removeChild(link);
      onAddToast("CSV export compiled successfully. Downloading file...", "success");
    } catch (err) {
      onAddToast("Failed to compile CSV file.", "error");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-brand-sage-700 tracking-tight">
            Attendance Log
          </h1>
          <p className="text-brand-muted font-sans text-sm mt-1">
            Browse, filter, and extract cumulative historical attendance reports.
          </p>
        </div>
        
        <button
          id="btn-export-csv"
          onClick={handleExportCSV}
          disabled={filteredLogs.length === 0}
          className="flex items-center gap-2 bg-brand-sage-500 hover:bg-brand-sage-700 disabled:opacity-50 text-brand-white px-4 py-2.5 rounded-xl font-sans text-sm font-medium shadow-sm transition-all hover:scale-[1.02] cursor-pointer disabled:pointer-events-none"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Export CSV Report
        </button>
      </div>

      {/* Filters Card */}
      <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm space-y-4">
        <div className="flex items-center gap-2 text-brand-sage-700 font-display font-bold text-sm">
          <Filter className="h-4 w-4 text-brand-sage-500" />
          Report Query Filters
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Start Date */}
          <div>
            <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
              Start Date
            </label>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-muted" />
              <input
                id="filter-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl pl-10 pr-3 py-2 text-xs text-brand-ink font-mono focus:outline-none focus:border-brand-sage-500"
              />
            </div>
          </div>

          {/* End Date */}
          <div>
            <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
              End Date
            </label>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-muted" />
              <input
                id="filter-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl pl-10 pr-3 py-2 text-xs text-brand-ink font-mono focus:outline-none focus:border-brand-sage-500"
              />
            </div>
          </div>

          {/* Status Select */}
          <div>
            <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
              Attendance Status
            </label>
            <select
              id="filter-status-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl px-3 py-2.5 text-xs text-brand-ink font-sans focus:outline-none focus:border-brand-sage-500 cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="In">In (Checked In)</option>
              <option value="Completed">Completed (Checked Out)</option>
              <option value="Absent">Absent (No Scan)</option>
            </select>
          </div>

          {/* Text Query Search */}
          <div>
            <label className="block text-xs font-sans font-semibold text-brand-ink mb-1">
              Search Text
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-brand-muted" />
              <input
                id="filter-query-input"
                type="text"
                placeholder="Name, roll, or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-brand-bg border border-brand-sage-300 rounded-xl pl-9 pr-3 py-2 text-xs text-brand-ink font-sans focus:outline-none focus:border-brand-sage-500"
              />
            </div>
          </div>
        </div>

        {/* Dynamic warning about range bounds */}
        {datesInRange.length > 30 && (
          <div className="flex items-center gap-2 bg-brand-sage-100 p-3 rounded-xl border border-brand-sage-300/30 text-xs text-brand-sage-700 font-sans">
            <Info className="h-4 w-4 shrink-0 text-brand-sage-500" />
            Query range is broad ({datesInRange.length} days). Showing matching records. You can download the full CSV export.
          </div>
        )}
      </div>

      {/* Results Table */}
      <div className="bg-brand-white p-5 rounded-2xl border border-brand-sage-100 shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-brand-sage-100">
          <span className="text-xs font-sans text-brand-muted font-medium">
            Found <span className="font-semibold text-brand-sage-700">{filteredLogs.length}</span> matching entries
          </span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 text-brand-sage-300 mx-auto stroke-[1.25] mb-3" />
            <h3 className="font-display font-semibold text-brand-ink">No Logs Match Filters</h3>
            <p className="text-sm text-brand-muted mt-1 max-w-sm mx-auto">
              No matching records exist for this combination of date-range and criteria. Try adjusting your query parameters.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-brand-sage-100 text-brand-muted text-xs font-sans uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold">Biometric ID</th>
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Roll Number</th>
                    <th className="py-3 px-4 font-semibold">Class</th>
                    <th className="py-3 px-4 font-semibold">In Time</th>
                    <th className="py-3 px-4 font-semibold">Out Time</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLogs.map((log) => {
                    let badgeClass = "";
                    if (log.status === "Completed") {
                      badgeClass = "bg-[#EBF7F0] text-brand-sage-700 border-[#CBEAD7]";
                    } else if (log.status === "In") {
                      badgeClass = "bg-blue-50 text-blue-700 border-blue-100";
                    } else {
                      badgeClass = "bg-[#FDF3F1] text-brand-coral border-[#FBE1DA]";
                    }

                    return (
                      <tr 
                        key={log.id}
                        className="border-b border-brand-sage-100/50 hover:bg-brand-bg/40 transition-colors text-sm"
                      >
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-brand-ink">
                          {log.date}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-brand-sage-700 font-bold">
                          #{log.fingerprintId.padStart(3, "0")}
                        </td>
                        <td className="py-3 px-4 font-sans font-medium text-brand-ink">
                          {log.studentName}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-brand-muted">
                          {log.rollNo}
                        </td>
                        <td className="py-3 px-4 font-sans text-xs">
                          <span className="bg-brand-sage-100/50 px-2 py-0.5 rounded border border-brand-sage-300/10 text-brand-sage-900 font-medium">
                            {log.className}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-brand-ink">
                          {log.inTime ? (
                            <span className="flex items-center gap-1 font-semibold">
                              <Clock className="h-3 w-3 text-brand-sage-500" />
                              {log.inTime}
                            </span>
                          ) : "—"}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-brand-ink">
                          {log.outTime ? (
                            <span className="flex items-center gap-1 font-semibold">
                              <Clock className="h-3 w-3 text-brand-coral" />
                              {log.outTime}
                            </span>
                          ) : "—"}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badgeClass}`}>
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination controls */}
            <div className="flex justify-between items-center border-t border-brand-sage-100 pt-4">
              <span className="text-xs font-sans text-brand-muted">
                Page <span className="font-semibold text-brand-ink">{currentPage}</span> of <span className="font-semibold text-brand-ink">{totalPages}</span>
              </span>

              <div className="flex gap-2">
                <button
                  id="btn-prev-page"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  className="flex items-center gap-1 bg-brand-bg hover:bg-brand-sage-100 border border-brand-sage-300/30 disabled:opacity-40 px-3 py-1.5 rounded-xl text-xs font-sans font-semibold transition-colors cursor-pointer disabled:pointer-events-none text-brand-sage-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  id="btn-next-page"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  className="flex items-center gap-1 bg-brand-bg hover:bg-brand-sage-100 border border-brand-sage-300/30 disabled:opacity-40 px-3 py-1.5 rounded-xl text-xs font-sans font-semibold transition-colors cursor-pointer disabled:pointer-events-none text-brand-sage-900"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
