"use client";

import React, { useEffect, useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { calculateGrade, normalizeClassKey, objectToList, SCHOOL_NAME } from "@/lib/erpDb";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { Award, Calendar, Download, FileSpreadsheet, MapPin, TrendingUp } from "lucide-react";

const DEFAULT_EXAMS = [
  { id: "ex-1", title: "Half-Yearly Examination", subject: "Mathematics", classKey: "Class 5th", date: "2026-12-22", time: "09:30 AM - 12:00 PM", hall: "Room 201", seat: "Row B - Seat 04", maxMarks: 100 },
  { id: "ex-2", title: "Half-Yearly Examination", subject: "Science", classKey: "Class 5th", date: "2026-12-24", time: "09:30 AM - 12:00 PM", hall: "Room 201", seat: "Row B - Seat 04", maxMarks: 100 },
  { id: "ex-3", title: "Half-Yearly Examination", subject: "English", classKey: "Class 5th", date: "2026-12-26", time: "09:30 AM - 12:00 PM", hall: "Room 201", seat: "Row B - Seat 04", maxMarks: 100 }
];

const DEFAULT_RESULTS = [
  { subject: "Mathematics", theory: 68, internal: 18, practical: 9, assignment: 9, maxMarks: 100, classAvg: 78 },
  { subject: "English", theory: 64, internal: 17, practical: 8, assignment: 9, maxMarks: 100, classAvg: 75 },
  { subject: "Science", theory: 66, internal: 18, practical: 9, assignment: 8, maxMarks: 100, classAvg: 76 },
  { subject: "Hindi", theory: 65, internal: 17, practical: 8, assignment: 9, maxMarks: 100, classAvg: 77 },
  { subject: "Social Science", theory: 62, internal: 16, practical: 8, assignment: 8, maxMarks: 100, classAvg: 74 },
  { subject: "Computer", theory: 69, internal: 19, practical: 10, assignment: 9, maxMarks: 100, classAvg: 82 }
];

export default function StudentExamsPage() {
  const { student } = useStudentAuth();
  const classKey = normalizeClassKey(student?.class || "Class 5th");
  const [exams, setExams] = useState([]);
  const [results, setResults] = useState([]);

  useEffect(() => {
    const examsRef = ref(database, "exams");
    const resultsRef = ref(database, "examResults");

    const unsubExams = onValue(
      examsRef,
      (snap) => {
        const examData = snap.exists() ? snap.val() : null;
        const examList = objectToList(examData).filter(
          (ex) => !ex.classKey || normalizeClassKey(ex.classKey) === classKey
        );
        setExams(examList);
      },
      () => {}
    );

    const unsubResults = onValue(
      resultsRef,
      (snap) => {
        const resData = snap.exists() ? snap.val() : null;
        const myIds = new Set(
          [student?.studentId, student?.uid, student?.srNumber, student?.id]
            .filter(Boolean)
            .map((v) => String(v).trim().toLowerCase())
        );

        if (resData && typeof resData === "object" && myIds.size > 0) {
          const approvedRows = [];
          for (const [k1, v1] of Object.entries(resData)) {
            if (!v1 || typeof v1 !== "object") continue;
            for (const [k2, v2] of Object.entries(v1)) {
              if (!v2 || typeof v2 !== "object") continue;
              if ("total" in v2 || "theory" in v2 || "marks" in v2) {
                const matchK2 = myIds.has(String(k2).trim().toLowerCase()) || myIds.has(String(v2.studentId || "").trim().toLowerCase());
                if (matchK2 && (v2.approved === true || v2.published === true)) {
                  approvedRows.push({
                    id: `${k1}_${k2}`,
                    subject: v2.subject || k1,
                    theory: Number(v2.theory ?? v2.marks ?? 0),
                    internal: Number(v2.internal ?? 0),
                    practical: Number(v2.practical ?? 0),
                    assignment: Number(v2.assignment ?? 0),
                    maxMarks: Number(v2.maxMarks ?? 100),
                    classAvg: v2.classAvg ?? "--"
                  });
                }
              } else {
                for (const [stuKey, rec] of Object.entries(v2)) {
                  if (!rec || typeof rec !== "object") continue;
                  const matchStu =
                    myIds.has(String(stuKey).trim().toLowerCase()) ||
                    myIds.has(String(rec.studentId || "").trim().toLowerCase());
                  if (matchStu && (rec.approved === true || rec.published === true)) {
                    approvedRows.push({
                      id: `${k1}_${k2}_${stuKey}`,
                      subject: rec.subject || k2,
                      theory: Number(rec.theory ?? rec.marks ?? 0),
                      internal: Number(rec.internal ?? 0),
                      practical: Number(rec.practical ?? 0),
                      assignment: Number(rec.assignment ?? 0),
                      maxMarks: Number(rec.maxMarks ?? 100),
                      classAvg: rec.classAvg ?? "--"
                    });
                  }
                }
              }
            }
          }
          setResults(approvedRows);
        } else {
          setResults([]);
        }
      },
      () => {}
    );

    return () => {
      unsubExams();
      unsubResults();
    };
  }, [classKey, student?.studentId, student?.uid, student?.srNumber, student?.id]);

  const totalObtained = results.reduce(
    (sum, r) => sum + (Number(r.theory) + Number(r.internal) + Number(r.practical) + Number(r.assignment)),
    0
  );
  const totalMax = results.reduce((sum, r) => sum + (Number(r.maxMarks) || 100), 0);
  const overallPercent = totalMax > 0 ? ((totalObtained / totalMax) * 100).toFixed(1) : "0.0";
  const overallGrade = calculateGrade(overallPercent);

  const handlePrintReportCard = () => {
    if (typeof window !== "undefined") window.print();
  };

  return (
    <StudentLayout>
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-brand-600 text-xs font-bold uppercase tracking-wider">
            <FileSpreadsheet className="h-4 w-4" />
            Examination & Results
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900 font-heading">
            Exam Schedule, Hall Ticket & Report Card
          </h1>
          <p className="text-xs text-slate-500">
            {SCHOOL_NAME} • {student?.name} ({student?.studentId}) • {student?.class}
          </p>
        </div>
        <button
          onClick={handlePrintReportCard}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Download / Print Report Card
        </button>
      </div>

      {/* Performance KPI Summary */}
      <div className="mb-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 font-semibold">Overall Percentage</p>
          <p className="mt-1 text-2xl font-bold text-brand-600 font-heading">{overallPercent}%</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 font-semibold">Overall Grade</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 font-heading">{overallGrade}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 font-semibold">Total Marks</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-heading">{totalObtained} / {totalMax}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 font-semibold">Upcoming Exams</p>
          <p className="mt-1 text-2xl font-bold text-amber-600 font-heading">{exams.length}</p>
        </div>
      </div>

      {/* Upcoming Exam Datesheet & Hall Seating */}
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Calendar className="h-4 w-4 text-brand-600" />
          Upcoming Examination Timetable & Hall Seating
        </h2>
        {exams.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">No examinations scheduled for {student?.class || "your class"} yet.</p>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {exams.map((ex) => (
            <div key={ex.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-brand-700">{ex.subject}</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">{ex.date}</span>
              </div>
              <p className="text-xs font-semibold text-slate-800">{ex.title}</p>
              <p className="text-[11px] text-slate-500">Time: {ex.time || "TBA"} • Max Marks: {ex.maxMarks || 100}</p>
              {(ex.hall || ex.seat) && (
                <p className="text-[11px] text-slate-600 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-emerald-600" />
                  {ex.hall || "Exam Hall"} {ex.seat ? `• ${ex.seat}` : ""}
                </p>
              )}
            </div>
          ))}
        </div>
        )}
      </div>

      {/* Subject-wise Report Card Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Award className="h-4 w-4 text-brand-600" />
          Subject-Wise Marks Breakdown & Class Comparison
        </h2>
        {results.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No Principal-approved examination results have been published for your Student ID yet.
          </p>
        ) : (
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-4">Subject</th>
              <th className="py-2.5 px-3">Theory</th>
              <th className="py-2.5 px-3">Internal</th>
              <th className="py-2.5 px-3">Practical</th>
              <th className="py-2.5 px-3">Assignment</th>
              <th className="py-2.5 px-3">Total</th>
              <th className="py-2.5 px-3">Class Avg</th>
              <th className="py-2.5 pl-3">Grade</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {results.map((r, idx) => {
              const total = Number(r.theory) + Number(r.internal) + Number(r.practical) + Number(r.assignment);
              const pct = (total / (Number(r.maxMarks) || 100)) * 100;
              return (
                <tr key={idx}>
                  <td className="py-3 pr-4 font-bold text-slate-900">{r.subject}</td>
                  <td className="py-3 px-3">{r.theory}</td>
                  <td className="py-3 px-3">{r.internal}</td>
                  <td className="py-3 px-3">{r.practical}</td>
                  <td className="py-3 px-3">{r.assignment}</td>
                  <td className="py-3 px-3 font-bold text-slate-900">{total}/{r.maxMarks}</td>
                  <td className="py-3 px-3 text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <TrendingUp className="h-3 w-3 text-emerald-600" />
                      {r.classAvg}%
                    </span>
                  </td>
                  <td className="py-3 pl-3">
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-700 border border-brand-200">
                      {calculateGrade(pct)}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        )}
      </div>
    </StudentLayout>
  );
}
