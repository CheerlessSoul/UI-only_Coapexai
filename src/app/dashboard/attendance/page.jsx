"use client";

import React, { useState, useEffect } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { parseStudentAttendanceSnapshot } from "@/lib/attendanceUtils";
import { dbPush, getIstTodayKey, objectToList } from "@/lib/erpDb";
import {
  CalendarCheck2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  ChevronDown
} from "lucide-react";

export default function AttendanceDetailPage() {
  const { student } = useStudentAuth();
  const [timeRange, setTimeRange] = useState("month"); // "7days" | "month" | "year"
  const [attSummary, setAttSummary] = useState(() => parseStudentAttendanceSnapshot(null, null, null));
  const [leaveFrom, setLeaveFrom] = useState(getIstTodayKey());
  const [leaveTo, setLeaveTo] = useState(getIstTodayKey());
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveSaving, setLeaveSaving] = useState(false);
  const [leaveFeedback, setLeaveFeedback] = useState(null);

  useEffect(() => {
    const myIds = new Set(
      [student?.studentId, student?.uid, student?.srNumber]
        .filter(Boolean)
        .map((x) => String(x).trim().toLowerCase())
    );
    const leaveRef = ref(database, "leaveRequests");
    const unsub = onValue(
      leaveRef,
      (snap) => {
        const data = snap.exists() ? snap.val() : null;
        if (myIds.size === 0) {
          setLeaveRequests([]);
          return;
        }
        const list = objectToList(data).filter(
          (l) =>
            l.requesterRole === "student" &&
            myIds.has(String(l.requesterId || "").trim().toLowerCase())
        );
        setLeaveRequests(list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      },
      () => {}
    );
    return () => unsub();
  }, [student?.studentId, student?.uid, student?.srNumber]);

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    if (leaveTo < leaveFrom) {
      setLeaveFeedback({ type: "error", msg: "To Date must be on or after From Date." });
      return;
    }
    const requesterId = student?.studentId || student?.uid;
    if (!requesterId) {
      setLeaveFeedback({ type: "error", msg: "Student account not loaded yet." });
      return;
    }
    setLeaveSaving(true);
    setLeaveFeedback(null);
    try {
      const payload = {
        requesterRole: "student",
        requesterId,
        name: student?.name || "Student",
        class: student?.class || "Class 5th",
        fromDate: leaveFrom,
        toDate: leaveTo,
        reason: leaveReason.trim(),
        status: "pending",
        createdAt: Date.now()
      };
      await dbPush("leaveRequests", payload);
      setLeaveReason("");
      setLeaveFeedback({ type: "success", msg: "Leave application submitted to Teacher & Principal." });
    } catch (err) {
      setLeaveFeedback({ type: "error", msg: "Could not submit leave request: " + err.message });
    } finally {
      setLeaveSaving(false);
    }
  };

  useEffect(() => {
    const schoolId = student?.schoolId || "KDSS001";
    const attRef = ref(database, `studentAttendance/${schoolId}`);
    const unsub = onValue(
      attRef,
      (snap) => {
        setAttSummary(
          parseStudentAttendanceSnapshot(snap.exists() ? snap.val() : null, student?.uid, student?.studentId)
        );
      },
      () => {}
    );
    return () => unsub();
  }, [student?.uid, student?.studentId, student?.schoolId]);

  const allPunchLogs = attSummary.logs;
  const nowMonthPrefix = getIstTodayKey().slice(0, 7);
  const cutoff7Days = (() => {
    const d = new Date(Date.now() + 5.5 * 3600 * 1000 - 7 * 86400000);
    return d.toISOString().slice(0, 10);
  })();

  const filteredLogs = timeRange === "7days"
    ? allPunchLogs.filter((l) => String(l.date || "") >= cutoff7Days)
    : timeRange === "month"
    ? allPunchLogs.filter((l) => String(l.date || "").startsWith(nowMonthPrefix))
    : allPunchLogs;

  const workingDays = filteredLogs.filter(l => l.status !== "Holiday").length;
  const presentDays = filteredLogs.filter(l => l.status === "Present").length;
  const lateDays = filteredLogs.filter(l => l.status === "Late").length;
  const absentDays = filteredLogs.filter(l => l.status === "Absent").length;
  const attendancePercentage = workingDays > 0 ? Math.round(((presentDays + lateDays) / workingDays) * 100) : 0;

  return (
    <StudentLayout>
      {/* Page Headline with Mobile Optimization */}
      <div className="mb-4 sm:mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 border border-brand-200">
                <CalendarCheck2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-brand-600">
                Attendance Intelligence
              </span>
            </div>
            <h1 className="mt-1 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 font-heading">
              Gate Entry & Attendance Records
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Synced with RFID Gates. Cutoff enforced at <strong>09:15 AM IST</strong>.
            </p>
          </div>

          {/* Draw Bar / Filter Selector Dropdown */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <label className="text-xs font-semibold text-slate-500 whitespace-nowrap">View:</label>
            <div className="relative w-full sm:w-auto">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full sm:w-auto appearance-none rounded-xl border border-slate-300 bg-slate-50/70 py-2 pl-3.5 pr-8 text-xs font-semibold text-slate-800 transition-colors focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
              >
                <option value="7days">Last 7 Days</option>
                <option value="month">Current Month</option>
                <option value="year">Full Academic Session (All Time)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-3 h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Aggregate KPI Cards - Responsive Grid */}
      <div className="mb-4 sm:mb-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500">Attendance Rate</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-brand-600 font-heading">{attendancePercentage}%</p>
          <p className="mt-0.5 text-[10px] text-slate-400">Target: 75% min</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500">Working Days</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 font-heading">{workingDays}</p>
          <p className="mt-0.5 text-[10px] text-slate-400">Total in period</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500">On-Time</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-emerald-600 font-heading">{presentDays}</p>
          <p className="mt-0.5 text-[10px] text-slate-400">&lt; 09:15 AM</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500">Late Punches</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-amber-600 font-heading">{lateDays}</p>
          <p className="mt-0.5 text-[10px] text-slate-400">&gt; 09:15 AM</p>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
          <p className="text-[10px] sm:text-[11px] font-medium text-slate-500">Absences</p>
          <p className="mt-1 text-xl sm:text-2xl font-bold text-red-600 font-heading">{absentDays}</p>
          <p className="mt-0.5 text-[10px] text-slate-400">Unexcused leaves</p>
        </div>
      </div>

      {/* Main RFID Logs Feed */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3.5 sm:p-4">
          <div>
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 font-heading">
              RFID Punch History
            </h2>
            <p className="text-[11px] text-slate-500">
              Showing: <span className="font-semibold text-slate-700 capitalize">{timeRange === "7days" ? "Last 7 Days" : timeRange === "month" ? "Current Month" : "All Session"}</span> • <span className={attSummary.isLive ? "text-emerald-700 font-semibold" : "text-slate-500"}>{attSummary.isLive ? "Live RFID Synced" : "Campus Schedule"}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px]">
            <span className="flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
              On Time (&lt; 9:15)
            </span>
            <span className="flex items-center gap-1 text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
              Late
            </span>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Day</th>
                <th className="px-4 py-3">Gate In</th>
                <th className="px-4 py-3">Gate Out</th>
                <th className="px-4 py-3">Terminal Gate</th>
                <th className="px-4 py-3">Cutoff Status</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log, idx) => (
                <tr key={idx} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3.5 font-semibold text-slate-900">{log.date}</td>
                  <td className="px-4 py-3.5 text-slate-500">{log.day}</td>
                  <td className="px-4 py-3.5 font-mono font-medium text-slate-700">{log.timeIn}</td>
                  <td className="px-4 py-3.5 font-mono text-slate-500">{log.timeOut}</td>
                  <td className="px-4 py-3.5 text-slate-600">{log.gate}</td>
                  <td className="px-4 py-3.5">
                    <span className={`text-[11px] ${
                      log.status === "Present"
                        ? "text-emerald-700"
                        : log.status === "Late"
                        ? "text-amber-700 font-medium"
                        : log.status === "Holiday"
                        ? "text-slate-400"
                        : "text-red-700 font-medium"
                    }`}>
                      {log.delta}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      log.status === "Present"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : log.status === "Late"
                        ? "bg-amber-50 text-amber-800 border border-amber-200"
                        : log.status === "Holiday"
                        ? "bg-slate-100 text-slate-600 border border-slate-200"
                        : "bg-red-50 text-red-700 border border-red-200"
                    }`}>
                      {log.status === "Present" && <CheckCircle2 className="h-3 w-3" />}
                      {log.status === "Late" && <AlertTriangle className="h-3 w-3" />}
                      {log.status === "Absent" && <XCircle className="h-3 w-3" />}
                      <span>{log.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile-Optimized Card List View (For seamless smartphone reading) */}
        <div className="sm:hidden divide-y divide-slate-100">
          {filteredLogs.map((log, idx) => (
            <div key={idx} className="p-3.5 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">{log.date}</span>
                  <span className="text-[10px] text-slate-400">({log.day})</span>
                </div>
                <div className="mt-1 flex items-center gap-2 text-[11px] font-mono text-slate-600">
                  <span>In: <strong>{log.timeIn}</strong></span>
                  <span>•</span>
                  <span>Out: {log.timeOut}</span>
                </div>
                <p className={`mt-0.5 text-[10px] ${log.status === 'Present' ? 'text-emerald-700' : log.status === 'Late' ? 'text-amber-700 font-medium' : 'text-slate-400'}`}>
                  {log.delta}
                </p>
              </div>

              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${
                log.status === "Present"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : log.status === "Late"
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : log.status === "Holiday"
                  ? "bg-slate-100 text-slate-600 border border-slate-200"
                  : "bg-red-50 text-red-700 border border-red-200"
              }`}>
                {log.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Institutional Policy Notice + Shortage Alert */}
      {attendancePercentage < 75 && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 flex items-center gap-2 font-semibold">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Attendance Shortage Alert: Your current attendance ({attendancePercentage}%) is below the mandatory 75% threshold.
        </div>
      )}

      <div className="mt-4 sm:mt-6 flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 sm:p-4 text-xs text-slate-600">
        <Info className="h-4 w-4 shrink-0 text-brand-600 mt-0.5" />
        <div>
          <p className="font-semibold text-slate-800">Attendance Policy Reminder</p>
          <p className="mt-0.5 text-[11px] text-slate-600 leading-relaxed">
            Arrival after 09:15 AM is flagged as 'Late'. A minimum 75% attendance rate is mandatory for school exams.
          </p>
        </div>
      </div>

        {/* Monthly Summary + Calendar + Leave Application */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Attendance Breakdown & Calendar</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="font-semibold text-slate-500">Working Days</p>
              <p className="mt-1 text-slate-900 font-bold text-base">{workingDays}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <p className="font-semibold text-emerald-700">Present</p>
              <p className="mt-1 text-emerald-800 font-bold text-base">{presentDays}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
              <p className="font-semibold text-amber-700">Late</p>
              <p className="mt-1 text-amber-800 font-bold text-base">{lateDays}</p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3">
              <p className="font-semibold text-rose-700">Absent</p>
              <p className="mt-1 text-rose-800 font-bold text-base">{absentDays}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-700 mb-2">Recent Calendar Status</p>
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px]">
              {filteredLogs.length === 0 ? (
                <p className="col-span-7 text-slate-500 py-3">No attendance logs recorded in this period.</p>
              ) : filteredLogs.slice(0, 21).map((log, i) => {
                const parts = String(log.date || "").split("-");
                const shortLabel = parts.length === 3 ? `${parts[2]}/${parts[1]}` : String(log.date || "").slice(0, 5);
                return (
                <div
                  key={i}
                  title={`${log.date}: ${log.status}`}
                  className={`rounded-lg py-1.5 font-bold ${
                    log.status === "Present"
                      ? "bg-emerald-100 text-emerald-800"
                      : log.status === "Late"
                      ? "bg-amber-100 text-amber-800"
                      : log.status === "Holiday"
                      ? "bg-slate-100 text-slate-500"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {shortLabel}
                </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Leave Application & Status</h2>
          {leaveFeedback && (
            <div className={`rounded-xl border px-3 py-2 text-xs font-semibold ${leaveFeedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-rose-200 bg-rose-50 text-rose-800"}`}>
              {leaveFeedback.msg}
            </div>
          )}
          <form onSubmit={handleLeaveSubmit} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">From Date</label>
                <input type="date" value={leaveFrom} onChange={(e) => setLeaveFrom(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">To Date</label>
                <input type="date" value={leaveTo} onChange={(e) => setLeaveTo(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Reason</label>
              <input
                type="text"
                required
                value={leaveReason}
                onChange={(e) => setLeaveReason(e.target.value)}
                placeholder="Medical leave / family function..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
            </div>
            <button type="submit" disabled={leaveSaving} className="w-full rounded-xl bg-brand-600 py-2.5 font-bold text-white hover:bg-brand-700 cursor-pointer">
              {leaveSaving ? "Submitting..." : "Submit Leave Application"}
            </button>
          </form>
          <div className="space-y-2 pt-2 border-t border-slate-100">
            {leaveRequests.slice(0, 4).map((lr) => (
              <div key={lr.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <div>
                  <p className="font-bold text-slate-800">{lr.fromDate} to {lr.toDate}</p>
                  <p className="text-slate-500">{lr.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {lr.teacherRecommendation && (
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-brand-700 border border-blue-200">
                      {lr.teacherRecommendation}
                    </span>
                  )}
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    lr.status === "approved" ? "bg-emerald-100 text-emerald-700" : lr.status === "rejected" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                  }`}>
                    {lr.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
