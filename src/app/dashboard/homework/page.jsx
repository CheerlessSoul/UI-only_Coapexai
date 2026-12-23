"use client";

import React, { useState, useEffect } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { normalizeClassKey } from "@/lib/erpDb";
import { database } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import {
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Filter,
  UserCheck,
  Coins,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Search
} from "lucide-react";

export default function HomeworkDetailPage() {
  const { student, coins, completedHwIds, awardCoCoins } = useStudentAuth();
  const [assignments, setAssignments] = useState([]);
  const [hwDate, setHwDate] = useState("");
  const [isLatestFallback, setIsLatestFallback] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // "all" | "pending" | "completed"
  const [submittingId, setSubmittingId] = useState(null);

  // Fetch real homework for the student's class + subscribe live to daily_homework
  useEffect(() => {
    let active = true;
    const studentClass = student?.rawClass || student?.class || "5th";
    const classKey = normalizeClassKey(student?.class || studentClass);
    async function fetchHomework() {
      try {
        const res = await fetch(`/api/homework?class=${encodeURIComponent(studentClass)}`);
        const data = await res.json();
        if (active && data.success && Array.isArray(data.items)) {
          setAssignments(data.items);
          setHwDate(data.date || "");
          setIsLatestFallback(Boolean(data.isLatestFallback));
        }
      } catch (err) {
        console.warn("Could not fetch coursework", err);
      } finally {
        if (active) setLoadingTasks(false);
      }
    }
    fetchHomework();
    const unsub = onValue(ref(database, `daily_homework/${classKey}`), () => fetchHomework(), () => {});
    return () => {
      active = false;
      unsub();
    };
  }, [student?.class, student?.rawClass]);

  const handleMarkDone = async (hw) => {
    if (completedHwIds.includes(hw.id)) return; // Already completed

    setSubmittingId(hw.id);
    const success = await awardCoCoins(1, `${hw.subject} Homework Completed (${hw.title.slice(0, 35)})`, hw.id);
    setSubmittingId(null);
  };

  const filteredTasks = assignments.filter((hw) => {
    const matchesSub = selectedSubject === "all" || hw.subject.toLowerCase().includes(selectedSubject.toLowerCase());
    const isDone = completedHwIds.includes(hw.id);
    const matchesStatus =
      statusFilter === "all" || (statusFilter === "completed" && isDone) || (statusFilter === "pending" && !isDone);
    return matchesSub && matchesStatus;
  });

  const subjectsList = ["all", ...new Set(assignments.map((a) => a.subject))];
  const doneCount = assignments.filter((a) => completedHwIds.includes(a.id)).length;
  const progressPct = assignments.length > 0 ? Math.round((doneCount / assignments.length) * 100) : 0;

  return (
    <StudentLayout>
      {/* Page Headline with Theme Accent */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 border border-brand-200">
              <BookOpenCheck className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Coursework & Homework
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 font-heading">
            Daily Academic Assignments {hwDate ? `(${hwDate})` : ""}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Assigned for <strong>{student?.class || "Class 5th"}</strong>{isLatestFallback ? " • Latest Active Homework" : ""}
          </p>
        </div>

        {/* CoCoin Reward Banner */}
        <div className="flex items-center gap-3 self-start sm:self-auto rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2 text-xs font-semibold text-amber-900">
          <Coins className="h-5 w-5 text-amber-600 shrink-0" />
          <div>
            <p className="leading-tight">Earn +1 CoCoin per finished task</p>
            <p className="text-[10px] text-amber-700 font-normal">Stored in your personal CoWallet</p>
          </div>
        </div>
      </div>

      {/* Coursework Completion Progress Bar */}
      <div className="mb-4 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-bold text-slate-800">Today's Coursework Progress</span>
          <span className="font-semibold text-brand-600">
            {doneCount} / {assignments.length} Completed ({progressPct}%)
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Filter and Quick Stats Bar */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
        {/* Subject Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {subjectsList.map((sub) => (
            <button
              key={sub}
              onClick={() => setSelectedSubject(sub)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
                selectedSubject === sub
                  ? "bg-brand-600 text-white shadow-xs"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/80"
              }`}
            >
              {sub === "all" ? "All Subjects" : sub}
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <label className="text-xs font-semibold text-slate-500">Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            <option value="all">All ({assignments.length})</option>
            <option value="pending">Pending ({assignments.filter((a) => !completedHwIds.includes(a.id)).length})</option>
            <option value="completed">Completed ({assignments.filter((a) => completedHwIds.includes(a.id)).length})</option>
          </select>
        </div>
      </div>

      {/* Homework Cards List */}
      {loadingTasks ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin text-brand-600 mb-2" />
          <p className="font-semibold text-slate-600">Loading daily coursework...</p>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          <BookOpenCheck className="mx-auto h-8 w-8 text-slate-300 mb-2" />
          <p className="font-semibold text-slate-600">No coursework matches your filter.</p>
          <p className="mt-1 text-[11px]">Select another subject or switch back to "All".</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredTasks.map((hw) => {
            const isDone = completedHwIds.includes(hw.id);
            const isSubmitting = submittingId === hw.id;

            return (
              <div
                key={hw.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                  isDone
                    ? "border-emerald-200 bg-emerald-50/30"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 border border-blue-200">
                        {hw.subject}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Due: {hw.dueDate}
                      </span>
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                        {hw.reward || "+1 CoCoin"}
                      </span>
                      {isDone && (
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Reward Credited
                        </span>
                      )}
                    </div>

                    <h2 className={`text-sm sm:text-base font-bold ${isDone ? "text-slate-500 line-through" : "text-slate-900 font-heading"}`}>
                      {hw.title}
                    </h2>

                    {hw.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">{hw.description}</p>
                    )}

                    <p className="text-[11px] text-slate-400">Assigned by: <strong>{hw.teacher}</strong></p>
                  </div>

                  {/* Action Button */}
                  <div className="sm:self-center shrink-0">
                    <button
                      onClick={() => handleMarkDone(hw)}
                      disabled={isDone || isSubmitting}
                      className={`flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all w-full sm:w-auto ${
                        isDone
                          ? "bg-emerald-600 text-white cursor-default shadow-xs"
                          : "bg-brand-600 text-white hover:bg-brand-700 active:scale-95 shadow-xs"
                      }`}
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          <span>Crediting...</span>
                        </>
                      ) : isDone ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Completed</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Mark Done (+1 CoCoin)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </StudentLayout>
  );
}
