"use client";

import React, { useEffect, useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { getIstTodayKey, normalizeClassKey, objectToList } from "@/lib/erpDb";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { Clock, MapPin, User, BellRing } from "lucide-react";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const DEFAULT_TIMETABLE = {
  Monday: [
    { period: 1, time: "08:30 - 09:15", subject: "Mathematics", teacherName: "Mrs. Meena Sharma", room: "Room 105" },
    { period: 2, time: "09:15 - 10:00", subject: "English", teacherName: "Mrs. Sunita Desai", room: "Room 105" },
    { period: 3, time: "10:15 - 11:00", subject: "Science", teacherName: "Mr. Rajesh Verma", room: "Science Lab" },
    { period: 4, time: "11:00 - 11:45", subject: "Hindi", teacherName: "Pandit Ramakant Mishra", room: "Room 105" },
    { period: 5, time: "11:45 - 12:30", subject: "Computer", teacherName: "Mr. Ankit Saxena", room: "Computer Lab" }
  ],
  Tuesday: [
    { period: 1, time: "08:30 - 09:15", subject: "Science", teacherName: "Mr. Rajesh Verma", room: "Room 105" },
    { period: 2, time: "09:15 - 10:00", subject: "Mathematics", teacherName: "Mrs. Meena Sharma", room: "Room 105" },
    { period: 3, time: "10:15 - 11:00", subject: "Social Science", teacherName: "Mr. Manoj Tiwari", room: "Room 105" },
    { period: 4, time: "11:00 - 11:45", subject: "English", teacherName: "Mrs. Sunita Desai", room: "Room 105" },
    { period: 5, time: "11:45 - 12:30", subject: "Sanskrit", teacherName: "Pandit Ramakant Mishra", room: "Room 105" }
  ]
};

export default function StudentTimetablePage() {
  const { student } = useStudentAuth();
  const classKey = normalizeClassKey(student?.class || "Class 5th");
  const todayName = new Date(Date.now() + 5.5 * 3600 * 1000).toLocaleDateString("en-US", { weekday: "long" });
  const [selectedDay, setSelectedDay] = useState(DAYS.includes(todayName) ? todayName : "Monday");
  const [timetable, setTimetable] = useState(DEFAULT_TIMETABLE);
  const [substitutions, setSubstitutions] = useState([]);

  useEffect(() => {
    const unsubTt = onValue(ref(database, `timetables/${classKey}`), (snap) => {
      if (snap.exists() && typeof snap.val() === "object") setTimetable(snap.val());
    });
    const unsubSub = onValue(ref(database, `substitutions/${getIstTodayKey()}`), (snap) => {
      const subData = snap.exists() ? snap.val() : null;
      const filteredSubs = objectToList(subData).filter(
        (s) => !s.classKey || normalizeClassKey(s.classKey) === classKey
      );
      setSubstitutions(filteredSubs);
    });
    return () => {
      unsubTt();
      unsubSub();
    };
  }, [classKey]);

  const periods = timetable[selectedDay] || [];

  return (
    <StudentLayout>
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-brand-600 text-xs font-bold uppercase tracking-wider">
          <Clock className="h-4 w-4" />
          Timetable Management
        </div>
        <h1 className="mt-1 text-xl font-bold text-slate-900 font-heading">
          Daily & Weekly Class Timetable ({student?.class || "Class 5th"})
        </h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {DAYS.map((day) => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                selectedDay === day ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      </div>

      {substitutions.length > 0 && (
        <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-1.5">
          <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
            <BellRing className="h-4 w-4" />
            Today's Substitution & Timetable Change Notifications
          </p>
          {substitutions.map((s) => (
            <p key={s.id} className="text-xs text-amber-800">
              Period {s.period}: {s.subject} will be taken by <strong>{s.substituteTeacher}</strong> ({s.note || "Substitute assigned"})
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {periods.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            No classes scheduled for {selectedDay} yet.
          </div>
        ) : periods.map((p, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                Period {p.period || i + 1}
              </span>
              <span className="text-xs font-semibold text-slate-500">{p.time}</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 font-heading">{p.subject}</h3>
            <p className="text-xs text-slate-600 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-brand-600" />
              {p.teacherName}
            </p>
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              {p.room || "Main Classroom"}
            </p>
          </div>
        ))}
      </div>
    </StudentLayout>
  );
}
