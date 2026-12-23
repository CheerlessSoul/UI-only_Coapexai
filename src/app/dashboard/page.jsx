"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import StudentLayout from "@/components/layout/StudentLayout";
import HeroBannerSlider from "@/components/shared/HeroBannerSlider";
import { useStudentAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { parseStudentAttendanceSnapshot } from "@/lib/attendanceUtils";
import { dbGet, normalizeClassKey, objectToList } from "@/lib/erpDb";
import {
  Clock,
  CalendarCheck2,
  BookOpenCheck,
  Coins,
  CheckCircle2,
  ChevronRight,
  Megaphone,
  ArrowRight,
  RefreshCw
} from "lucide-react";

export default function StudentDashboard() {
  const { student, coins, completedHwIds, awardCoCoins } = useStudentAuth();
  const studentName = student?.name || "Student";
  const studentClass = student?.class || "Class 5th";
  const rollNo = student?.rollNo || "01";

  const [homework, setHomework] = useState([]);
  const [totalHomeworkCount, setTotalHomeworkCount] = useState(0);
  const [latestNotice, setLatestNotice] = useState(null);
  const [liveTimetable, setLiveTimetable] = useState([]);
  const [liveExams, setLiveExams] = useState([]);
  const [submittingId, setSubmittingId] = useState(null);
  const [attSummary, setAttSummary] = useState(() => parseStudentAttendanceSnapshot(null, null, null));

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

  // Fetch real coursework and notices + subscribe live to RTDB updates
  useEffect(() => {
    const studentClassParam = student?.rawClass || student?.class || "5th";
    const classKey = normalizeClassKey(student?.class || studentClassParam);
    let active = true;

    async function fetchDashboardData() {
      try {
        const [hwRes, noticeRes, ttData, exData] = await Promise.all([
          fetch(`/api/homework?class=${encodeURIComponent(studentClassParam)}`).then((r) => r.json()),
          fetch(`/api/notices?class=${encodeURIComponent(studentClassParam)}`).then((r) => r.json()),
          dbGet(`timetables/${classKey}`),
          dbGet("exams")
        ]);
        if (!active) return;

        if (hwRes?.success && Array.isArray(hwRes.items)) {
          setTotalHomeworkCount(hwRes.items.length);
          setHomework(hwRes.items);
        } else {
          setTotalHomeworkCount(0);
          setHomework([]);
        }
        if (noticeRes?.success && Array.isArray(noticeRes.notices) && noticeRes.notices.length > 0) {
          setLatestNotice(noticeRes.notices[0]);
        } else {
          setLatestNotice(null);
        }
        if (ttData && typeof ttData === "object") {
          const istDay = new Date(Date.now() + 5.5 * 3600 * 1000).toLocaleDateString("en-US", { weekday: "long" });
          const periods = ttData[istDay] || [];
          setLiveTimetable(Array.isArray(periods) ? periods.slice(0, 4) : []);
        } else {
          setLiveTimetable([]);
        }
        const exList = objectToList(exData).filter(
          (ex) => !ex.classKey || normalizeClassKey(ex.classKey) === classKey
        );
        setLiveExams(exList.slice(0, 3));
      } catch (e) {
        console.warn("Dashboard data fetch error:", e);
      }
    }

    const unsubNotices = onValue(ref(database, "notices"), () => fetchDashboardData(), () => {});
    const unsubHw = onValue(ref(database, `daily_homework/${classKey}`), () => fetchDashboardData(), () => {});
    const unsubExams = onValue(ref(database, "exams"), () => fetchDashboardData(), () => {});
    const unsubTimetable = onValue(ref(database, `timetables/${classKey}`), () => fetchDashboardData(), () => {});
    return () => {
      active = false;
      unsubNotices();
      unsubHw();
      unsubExams();
      unsubTimetable();
    };
  }, [student?.class, student?.rawClass]);

  const handleToggleHomework = async (hw) => {
    if (completedHwIds.includes(hw.id)) return; // Already done

    setSubmittingId(hw.id);
    await awardCoCoins(1, `${hw.subject} Homework Completed (${hw.title.slice(0, 35)})`, hw.id);
    setSubmittingId(null);
  };

  const pendingCount = Math.max(0, totalHomeworkCount - completedHwIds.filter((id) => homework.some((h) => h.id === id)).length);
  const completedCount = homework.filter((h) => completedHwIds.includes(h.id)).length;
  const previewHomework = homework.slice(0, 4);

  return (
    <StudentLayout>
      {/* Promotional / Announcement Hero Banner Slider */}
      <HeroBannerSlider />

      {/* Top Welcome Card */}
      <div className="mb-4 sm:mb-6 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-white via-white to-blue-50/40 p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Greeting Info */}
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-brand-600">
                Student Workspace
              </span>
            </div>

            <h1 className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-heading">
              Welcome back, <span className="text-brand-600">{studentName}</span>
            </h1>

            <p className="mt-0.5 text-xs text-slate-500">
              Roll #{rollNo} • <strong className="text-slate-700">{studentClass}</strong> • Session 2026–2027
            </p>
          </div>

          {/* CoCoins Fast Badge */}
          <Link
            href="/dashboard/wallet"
            className="flex items-center gap-2 self-start sm:self-auto rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2 text-xs font-bold text-amber-900 transition-all hover:bg-amber-100 active:scale-95 shadow-xs"
          >
            <Coins className="h-4 w-4 text-amber-600" />
            <span>{coins ?? 0} CoCoins</span>
            <span className="text-[10px] text-amber-700 font-normal border-l border-amber-300/80 pl-2">View Hub &rarr;</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid (Fully Responsive on Mobile & Desktop) */}
      <div className="mb-5 sm:mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {/* Card 1: Gate Attendance Punch */}
        <Link
          href="/dashboard/attendance"
          className="group rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100">
                <Clock className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold text-slate-700">Today's Gate Punch</span>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold border ${
              attSummary.todayLog?.status === "Late"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : attSummary.todayLog?.status === "Absent"
                ? "bg-red-50 text-red-700 border-red-200"
                : attSummary.todayLog?.status === "Present"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-600 border-slate-200"
            }`}>
              {attSummary.todayLog?.status || "Pending"}
            </span>
          </div>

          <p className="mt-2.5 text-xl sm:text-2xl font-bold text-slate-900 font-heading">
            {attSummary.todayLog?.timeIn && attSummary.todayLog.timeIn !== "--"
              ? `${attSummary.todayLog.timeIn} IST`
              : "Awaiting Tap"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 font-medium">
            {attSummary.todayLog?.delta || "Gate punch will appear once marked today"}
          </p>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-brand-600">
            <span>{attSummary.isLive ? "Live RFID Gate Synced" : "7-Day / Month / Year Logs"}</span>
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>

        {/* Card 2: Attendance Rate % */}
        <Link
          href="/dashboard/attendance"
          className="group rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-brand-600 border border-blue-100">
                <CalendarCheck2 className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold text-slate-700">Attendance Rate</span>
            </div>
            <span className="text-xs font-semibold text-brand-600">Session</span>
          </div>

          <p className="mt-2.5 text-xl sm:text-2xl font-bold text-brand-600 font-heading">
            {attSummary.attendanceRate}%
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {attSummary.presentDays + attSummary.lateDays} of {attSummary.workingDays} school days attended
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-500"
              style={{ width: `${Math.min(100, attSummary.attendanceRate || 0)}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-brand-600">
            <span>Detailed Breakdown</span>
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>

        {/* Card 3: Pending Homework */}
        <Link
          href="/dashboard/homework"
          className="group rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md active:scale-[0.99] cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-purple-700 border border-purple-100">
                <BookOpenCheck className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold text-slate-700">Pending Tasks</span>
            </div>
            <span className="text-xs font-semibold text-amber-700">
              {pendingCount} Left
            </span>
          </div>

          <p className="mt-2.5 text-xl sm:text-2xl font-bold text-slate-900 font-heading">
            {completedCount} / {homework.length} Completed
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Earn +1 CoCoin per finished task</p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${homework.length > 0 ? Math.round((completedCount / homework.length) * 100) : 0}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-brand-600">
            <span>Coursework Hub</span>
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      </div>

      {/* Main Grid: Homework List & Circulars */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
        {/* Homework Tasklist */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs lg:col-span-2">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-brand-500" />
                <h2 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                  Active Coursework ({homework.length})
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                Target: <strong>{studentClass}</strong> • Instant sync
              </p>
            </div>

            <Link
              href="/dashboard/homework"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 flex items-center gap-0.5"
            >
              <span>View All</span>
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {previewHomework.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
                No daily coursework posted for {studentClass} today yet.
              </div>
            ) : previewHomework.map((hw) => {
              const isDone = completedHwIds.includes(hw.id);
              const isSubmitting = submittingId === hw.id;

              return (
                <div
                  key={hw.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 sm:p-4 transition-all ${
                    isDone
                      ? "border-emerald-200 bg-emerald-50/40 text-slate-500"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-slate-700">
                        {hw.subject}
                      </span>
                      <span className="text-[11px] text-slate-400">Due: {hw.dueDate}</span>
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                        {hw.reward || "+1 CoCoin"}
                      </span>
                    </div>
                    <h3 className={`mt-2 text-xs sm:text-sm font-bold ${isDone ? "line-through text-slate-500" : "text-slate-900"}`}>
                      {hw.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-400">Assigned by {hw.teacher}</p>
                  </div>

                  <button
                    onClick={() => handleToggleHomework(hw)}
                    disabled={isDone || isSubmitting}
                    className={`flex items-center justify-center gap-1.5 shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      isDone
                        ? "bg-emerald-600 text-white cursor-default"
                        : "border border-slate-200 bg-white text-slate-700 hover:border-brand-500 hover:text-brand-600 active:scale-95"
                    }`}
                  >
                    {isSubmitting ? (
                      <RefreshCw className="h-4 w-4 animate-spin text-brand-600" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" />
                    )}
                    <span>{isDone ? "Completed" : "Mark Done"}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Latest School Notice Card (Links to /dashboard/notices/recent) */}
        <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/20 to-white p-4 sm:p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="mb-3 flex items-center justify-between border-b border-blue-100 pb-3">
              <div className="flex items-center gap-1.5">
                <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-brand-600 font-heading">
                  Latest School Notice
                </span>
              </div>
              <span className="rounded-full bg-blue-100/70 px-2 py-0.5 text-[10px] font-bold text-brand-700">
                {latestNotice?.date || "Notice Board"}
              </span>
            </div>

            {/* Clickable Notice Content */}
            <Link
              href={latestNotice ? "/dashboard/notices/recent" : "/dashboard/notices"}
              className="group block rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs transition-all hover:border-brand-400 hover:shadow-xs cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 border border-blue-200">
                  {latestNotice?.category || "Notice"}
                </span>
                <span className="text-[11px] font-mono text-slate-400">{latestNotice?.id || "--"}</span>
              </div>

              <h3 className="mt-2 text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors leading-snug line-clamp-2">
                {latestNotice?.title || "No notices published yet"}
              </h3>

              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed line-clamp-3">
                {latestNotice?.summary || latestNotice?.fullContent || "Check the notice board for updates from teachers and the Principal."}
              </p>

              <div className="mt-3.5 flex items-center justify-between pt-2.5 border-t border-slate-100 text-[11px]">
                <span className="text-slate-400 font-medium">{latestNotice?.issuedBy || "Principal Office"}</span>
                <span className="font-semibold text-brand-600 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Read Full Notice &rarr;
                </span>
              </div>
            </Link>
          </div>

          {/* Quick Link to Notice History */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">Older notices?</span>
            <Link
              href="/dashboard/notices"
              className="font-semibold text-brand-600 hover:underline flex items-center gap-1"
            >
              <span>Notice History (All Circulars)</span>
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Extended ERP Overview: Timetable, Upcoming Exams, Academic Performance & Quick Modules */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-600" />
              Today's Timetable
            </h3>
            <Link href="/dashboard/timetable" className="text-xs font-semibold text-brand-600 hover:underline">
              Full Schedule &rarr;
            </Link>
          </div>
          <div className="space-y-2 text-xs">
            {liveTimetable.length === 0 ? (
              <p className="text-slate-500 py-3">No timetable published for today yet.</p>
            ) : (
              liveTimetable.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 border border-slate-100">
                  <span className="font-bold text-slate-800">{p.subject}</span>
                  <span className="text-slate-500">{p.time} • {p.room || "Classroom"}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
              <CalendarCheck2 className="h-4 w-4 text-amber-600" />
              Upcoming Examinations
            </h3>
            <Link href="/dashboard/exams" className="text-xs font-semibold text-brand-600 hover:underline">
              Report Card &rarr;
            </Link>
          </div>
          <div className="space-y-2 text-xs">
            {liveExams.length === 0 ? (
              <p className="text-slate-500 py-3">No upcoming examinations scheduled yet.</p>
            ) : (
              liveExams.map((ex) => (
                <div key={ex.id} className="rounded-xl bg-amber-50/70 border border-amber-200 px-3 py-2">
                  <p className="font-bold text-slate-900">{ex.title || "Exam"}: {ex.subject}</p>
                  <p className="text-slate-600">{ex.date} • {ex.time || "09:30 AM"} • {ex.hall || "Main Hall"}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900 font-heading">Academic & Campus Hub</h3>
          <p className="text-xs text-slate-500">
            Student ID: <strong>{student?.studentId || "STU-001"}</strong> • Admission: <strong>{student?.admissionNo || "ADM-2026"}</strong> • Section: <strong>{student?.section || "A"}</strong>
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Link href="/dashboard/academics" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">
              Syllabus & Notes
            </Link>
            <Link href="/dashboard/messages" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">
              Doubts & Messages
            </Link>
            <Link href="/dashboard/fees" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">
              Fees & Receipts
            </Link>
            <Link href="/dashboard/activities" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">
              Activities & Awards
            </Link>
            <Link href="/dashboard/notices" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700">
              Notice Board
            </Link>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
