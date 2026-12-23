"use client";

import React, { useEffect, useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { ALL_SUBJECTS, dbSet, getIstTodayKey, normalizeClassKey, objectToList } from "@/lib/erpDb";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import {
  BookOpen,
  FileText,
  Upload,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  MessageSquareText
} from "lucide-react";

const DEFAULT_SYLLABUS = [
  { id: "syl-math", subject: "Mathematics", chapter: "Ch 4: Fractions & Decimals", progress: 75, classwork: "Solved Ex 4.1 Q1-Q6 on board." },
  { id: "syl-eng", subject: "English", chapter: "Ch 3: The Brave Little Sparrow", progress: 80, classwork: "Comprehension & vocabulary drill." },
  { id: "syl-sci", subject: "Science", chapter: "Ch 5: States of Matter", progress: 65, classwork: "Lab demo on evaporation & condensation." },
  { id: "syl-hin", subject: "Hindi", chapter: "Path 4: Prakriti ka Sandesh", progress: 70, classwork: "Poem recitation and word meanings." },
  { id: "syl-sst", subject: "Social Science", chapter: "Ch 4: Indian Heritage & Culture", progress: 60, classwork: "Map marking exercise." },
  { id: "syl-comp", subject: "Computer", chapter: "Ch 2: Operating Systems", progress: 85, classwork: "Desktop file organization practical." }
];

const DEFAULT_MATERIALS = [];

export default function StudentAcademicsPage() {
  const { student } = useStudentAuth();
  const classKey = normalizeClassKey(student?.class || "Class 5th");
  const todayKey = getIstTodayKey();

  const [tab, setTab] = useState("syllabus");
  const [selectedSubject, setSelectedSubject] = useState("all");
  const [syllabus, setSyllabus] = useState([]);
  const [lessonPlans, setLessonPlans] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [submissions, setSubmissions] = useState({});
  const [teacherRemark, setTeacherRemark] = useState("");
  const [submitSubject, setSubmitSubject] = useState("Mathematics");
  const [answerText, setAnswerText] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [banner, setBanner] = useState("");

  useEffect(() => {
    const unsubSyl = onValue(ref(database, `academic/${classKey}/syllabus`), (snap) => {
      setSyllabus(objectToList(snap.exists() ? snap.val() : null));
    });
    const unsubMat = onValue(ref(database, `academic/${classKey}/materials`), (snap) => {
      setMaterials(objectToList(snap.exists() ? snap.val() : null));
    });
    const unsubPlans = onValue(ref(database, `academic/${classKey}/lessonPlans`), (snap) => {
      setLessonPlans(objectToList(snap.exists() ? snap.val() : null));
    });
    const mySid = student?.studentId || student?.uid;
    const unsubRem = mySid
      ? onValue(ref(database, `studentRemarks/${classKey}/${mySid}`), (snap) => {
          setTeacherRemark(snap.exists() ? snap.val()?.note || "" : "");
        })
      : () => {};
    const unsubSub = onValue(ref(database, `homeworkSubmissions/${classKey}`), (snap) => {
      const subAllDates = snap.exists() ? snap.val() : null;
      if (subAllDates && typeof subAllDates === "object") {
        const mergedByDate = {};
        for (const [dateKey, bySub] of Object.entries(subAllDates)) {
          if (bySub && typeof bySub === "object") {
            for (const [subKey, byStu] of Object.entries(bySub)) {
              mergedByDate[`${dateKey}_${subKey}`] = byStu;
            }
          }
        }
        setSubmissions(mergedByDate);
      } else {
        setSubmissions({});
      }
    });
    return () => {
      unsubSyl();
      unsubMat();
      unsubPlans();
      unsubRem();
      unsubSub();
    };
  }, [classKey, student?.studentId, student?.uid]);

  const handleAssignmentSubmit = async (e) => {
    e.preventDefault();
    const stuKey = student?.studentId || student?.uid;
    if (!answerText.trim() || !stuKey) {
      setBanner("Could not identify your student account. Please re-login.");
      return;
    }
    setSaving(true);
    try {
      const safeSub = submitSubject.replace(/[\.\#\$\[\]\/]/g, "_");
      const payload = {
        studentId: stuKey,
        studentName: student?.name || "Student",
        subject: submitSubject,
        answerText: answerText.trim(),
        attachmentUrl: attachmentUrl.trim(),
        submittedAt: Date.now(),
        date: todayKey,
        status: "submitted",
        marks: null,
        feedback: ""
      };
      await dbSet(`homeworkSubmissions/${classKey}/${todayKey}/${safeSub}/${stuKey}`, payload);
      setAnswerText("");
      setAttachmentUrl("");
      setBanner(`Assignment submitted for ${submitSubject}.`);
    } catch (err) {
      setBanner(`Submission failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const mySubmissions = Object.entries(submissions).flatMap(([subKey, byStu]) => {
    const entry =
      (byStu && student?.studentId && byStu[student.studentId]) ||
      (byStu && student?.uid && byStu[student.uid]) ||
      null;
    return entry ? [{ id: subKey, ...entry }] : [];
  });

  const filteredSyllabus = selectedSubject === "all"
    ? syllabus
    : syllabus.filter((s) => s.subject === selectedSubject);

  const filteredMaterials = selectedSubject === "all"
    ? materials
    : materials.filter((m) => m.subject === selectedSubject);

  return (
    <StudentLayout>
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-brand-600 text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="h-4 w-4" />
              Academic Management
            </div>
            <h1 className="mt-1 text-xl font-bold text-slate-900 font-heading">
              Syllabus, Notes, Classwork & Submissions
            </h1>
            <p className="text-xs text-slate-500">
              {student?.class || "Class 5th"} • Subjects: {ALL_SUBJECTS.join(", ")}
            </p>
          </div>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Subjects</option>
            {ALL_SUBJECTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: "syllabus", label: "Syllabus & Classwork" },
            { id: "materials", label: "Digital Notes & Resources" },
            { id: "submissions", label: "Submit Assignment & Feedback" }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                tab === t.id
                  ? "bg-brand-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {banner && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {banner}
        </div>
      )}

      {tab === "syllabus" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSyllabus.map((item) => (
            <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 border border-brand-200">
                  {item.subject}
                </span>
                <span className="text-xs font-bold text-slate-700">{item.progress ?? 0}% Completed</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{item.chapter}</h3>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${Math.min(100, item.progress || 0)}%` }} />
              </div>
              <p className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100">
                <strong>Classwork Record:</strong> {item.classwork || "Updated in class."}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "materials" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {filteredMaterials.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
              No study materials or class notes uploaded for this filter yet.
            </div>
          ) : filteredMaterials.map((mat) => {
            const validUrl = mat.url && /^https?:\/\//i.test(mat.url);
            return (
              <div key={mat.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-bold text-brand-600">{mat.subject}</span>
                    <span>{mat.type || "Resource"}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 flex items-start gap-2">
                    <FileText className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
                    <span>{mat.title}</span>
                  </h3>
                  <p className="mt-1 text-[11px] text-slate-400">Uploaded: {mat.date || todayKey}</p>
                </div>
                {validUrl ? (
                  <a
                    href={mat.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Open Resource
                  </a>
                ) : (
                  <span className="text-[11px] font-medium text-slate-400">Classroom handout (no external link attached)</span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "submissions" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleAssignmentSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Upload className="h-4 w-4 text-brand-600" />
              Submit Assignment / Homework
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
              <select
                value={submitSubject}
                onChange={(e) => setSubmitSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
              >
                {ALL_SUBJECTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Work / Answer Notes</label>
              <textarea
                rows={4}
                required
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Write your answers or summary of completed notebook pages..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Attachment / Drive Link (Optional)</label>
              <input
                type="text"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer disabled:opacity-60"
            >
              {saving ? "Submitting..." : "Submit Assignment"}
            </button>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-brand-600" />
              Submission History & Teacher Feedback
            </h2>
            {mySubmissions.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No assignment submissions recorded yet.
              </p>
            ) : (
              mySubmissions.map((sub) => (
                <div key={sub.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">
                      {sub.subject} {sub.date ? <span className="font-normal text-slate-400">({sub.date})</span> : null}
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      sub.status === "graded" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    }`}>
                      {sub.status === "graded" ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                      {sub.status === "graded" ? `Graded (${sub.marks ?? "-"}/10)` : "Submitted"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{sub.answerText}</p>
                  {sub.attachmentUrl && (
                    <a href={sub.attachmentUrl} target="_blank" rel="noopener noreferrer" className="inline-block text-[11px] font-semibold text-brand-600 underline">
                      View Attachment
                    </a>
                  )}
                  {sub.feedback && (
                    <p className="text-[11px] text-brand-700 flex items-center gap-1 pt-1">
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Teacher Feedback: {sub.feedback}
                    </p>
                  )}
                </div>
              ))
            )}
            {(teacherRemark || lessonPlans.length > 0) && (
              <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
                {teacherRemark && (
                  <div className="rounded-xl bg-brand-50 border border-brand-200 px-3 py-2 text-xs text-brand-900">
                    <strong>Teacher Remark:</strong> {teacherRemark}
                  </div>
                )}
                {lessonPlans.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[11px] font-bold text-slate-700">Upcoming Lesson Plan</p>
                    {lessonPlans.slice(0, 3).map((lp) => (
                      <div key={lp.id} className="text-[11px] text-slate-600 flex justify-between bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                        <span><strong>{lp.subject}:</strong> {lp.topic}</span>
                        <span className="text-slate-400">{lp.scheduleDate}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
