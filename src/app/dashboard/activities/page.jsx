"use client";

import React, { useEffect, useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { dbPush, getIstTodayKey, objectToList } from "@/lib/erpDb";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { Trophy, Medal, Calendar, Sparkles, CheckCircle2 } from "lucide-react";

export default function StudentActivitiesPage() {
  const { student } = useStudentAuth();
  const [events, setEvents] = useState([]);
  const [records, setRecords] = useState([]);
  const [registeredIds, setRegisteredIds] = useState([]);
  const [registeringId, setRegisteringId] = useState(null);
  const [banner, setBanner] = useState("");

  useEffect(() => {
    const unsubEvents = onValue(
      ref(database, "events"),
      (snap) => {
        setEvents(objectToList(snap.exists() ? snap.val() : null));
      },
      () => {}
    );
    const unsubAct = onValue(
      ref(database, "activities"),
      (snap) => {
        const data = snap.exists() ? snap.val() : null;
        const myIds = new Set(
          [student?.studentId, student?.uid, student?.srNumber]
            .filter(Boolean)
            .map((x) => String(x).trim().toLowerCase())
        );
        const list = myIds.size > 0
          ? objectToList(data).filter(
              (a) =>
                myIds.has(String(a.studentId || "").trim().toLowerCase()) ||
                myIds.has(String(a.uid || "").trim().toLowerCase())
            )
          : [];
        setRecords(list);
        setRegisteredIds(list.map((r) => r.eventId).filter(Boolean));
      },
      () => {}
    );
    return () => {
      unsubEvents();
      unsubAct();
    };
  }, [student?.studentId, student?.uid, student?.srNumber]);

  const handleRegister = async (evt) => {
    if (registeredIds.includes(evt.id) || registeringId === evt.id) return;
    setRegisteringId(evt.id);
    try {
      const payload = {
        eventId: evt.id,
        studentId: student?.studentId || student?.uid || "student",
        studentName: student?.name || "Student",
        class: student?.class || "Class 5th",
        title: evt.title,
        category: evt.category,
        role: "Participant",
        achievement: "Registered",
        date: evt.date || getIstTodayKey(),
        createdAt: Date.now()
      };
      await dbPush("activities", payload);
      setBanner(`Registered for ${evt.title}.`);
    } catch (err) {
      setBanner(`Registration failed: ${err.message}`);
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <StudentLayout>
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-brand-600 text-xs font-bold uppercase tracking-wider">
          <Trophy className="h-4 w-4" />
          Student Activities & Co-Curricular
        </div>
        <h1 className="mt-1 text-xl font-bold text-slate-900 font-heading">
          Sports, Cultural Events, Clubs, Awards & Certificates
        </h1>
      </div>

      {banner && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {banner}
        </div>
      )}

      {/* Event Registration */}
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-600" />
          Upcoming Events & Competitions (Register)
        </h2>
        {events.length === 0 ? (
          <p className="text-xs text-slate-500">No upcoming events published by school administration yet.</p>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {events.map((evt) => {
            const isReg = registeredIds.includes(evt.id);
            const isBusy = registeringId === evt.id;
            return (
              <div key={evt.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between gap-3">
                <div>
                  <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">{evt.category}</span>
                  <h3 className="mt-2 text-sm font-bold text-slate-900">{evt.title}</h3>
                  <p className="mt-1 text-xs text-slate-500 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {evt.date} • {evt.venue || "School Campus"}
                  </p>
                </div>
                <button
                  onClick={() => handleRegister(evt)}
                  disabled={isReg || isBusy}
                  className={`w-full rounded-xl py-2 text-xs font-bold cursor-pointer ${
                    isReg ? "bg-emerald-100 text-emerald-700" : "bg-brand-600 text-white hover:bg-brand-700 disabled:opacity-60"
                  }`}
                >
                  {isReg ? "Registered" : isBusy ? "Registering..." : "Register Now"}
                </button>
              </div>
            );
          })}
        </div>
        )}
      </div>

      {/* Achievements, Clubs & Certificates */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Medal className="h-4 w-4 text-amber-500" />
          Clubs, Participation & Certificates ({records.length})
        </h2>
        {records.length === 0 ? (
          <p className="text-xs text-slate-500">No extracurricular records yet. Register for an upcoming event above.</p>
        ) : (
          records.map((rec) => (
            <div key={rec.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs">
              <div>
                <p className="font-bold text-slate-900">{rec.title}</p>
                <p className="text-slate-500">{rec.category} • Role: {rec.role || "Member"} • {rec.date}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {rec.achievement || "Participated"} {rec.certificateCode ? `(${rec.certificateCode})` : ""}
              </span>
            </div>
          ))
        )}
      </div>
    </StudentLayout>
  );
}
