"use client";

import React, { useEffect, useState } from "react";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import {
  ALL_CLASSES,
  ALL_SUBJECTS,
  calculateGrade,
  dbDelete,
  dbPatch,
  dbPush,
  dbSet,
  exportToCsv,
  getIstTodayKey,
  normalizeClassKey,
  objectToList
} from "@/lib/erpDb";
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Megaphone,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  TrendingUp,
  UserCheck
} from "lucide-react";

export default function TeacherErpModules({
  activeTab,
  profile,
  students = [],
  assignedClass = "Class 5th",
  onClassChange
}) {
  const classKey = normalizeClassKey(assignedClass);
  const todayKey = getIstTodayKey();

  const [banner, setBanner] = useState("");
  const [syllabus, setSyllabus] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [lessonPlans, setLessonPlans] = useState([]);
  const [exams, setExams] = useState([]);
  const [questionBank, setQuestionBank] = useState([]);
  const [examResults, setExamResults] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [messages, setMessages] = useState([]);
  const [classNotices, setClassNotices] = useState([]);
  const [teachingReports, setTeachingReports] = useState([]);
  const [remarks, setRemarks] = useState({});
  const [gradeInputs, setGradeInputs] = useState({});

  // Forms
  const [sylForm, setSylForm] = useState({ subject: "Mathematics", chapter: "", progress: 50, classwork: "" });
  const [matForm, setMatForm] = useState({ subject: "Mathematics", title: "", type: "Class Notes", url: "" });
  const [lessonForm, setLessonForm] = useState({ subject: "Mathematics", topic: "", scheduleDate: todayKey, completed: false });
  const [examForm, setExamForm] = useState({ title: "Unit Test", subject: "Mathematics", date: todayKey, maxMarks: 100 });
  const [qForm, setQForm] = useState({ subject: "Mathematics", title: "", questions: "" });
  const [marksForm, setMarksForm] = useState({ examId: "unit-test", subject: "Mathematics", studentId: "", maxMarks: 100, theory: 0, internal: 0, practical: 0, assignment: 0, publishNow: false });
  const [leaveForm, setLeaveForm] = useState({ fromDate: todayKey, toDate: todayKey, reason: "" });
  const [teachingReport, setTeachingReport] = useState("");
  const [msgForm, setMsgForm] = useState({ targetId: "general", recipient: "Class Parents", category: "Class Announcement", text: "" });
  const [noticeForm, setNoticeForm] = useState({ title: "", description: "", type: "Class Notice" });
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [remarkInputs, setRemarkInputs] = useState({});

  const myTeacherKey = String(profile?.teacherId || profile?.uid || "teacher");

  useEffect(() => {
    const classStudentIds = new Set();
    students.forEach((s) => {
      if (s.studentId) classStudentIds.add(String(s.studentId));
      if (s.id) classStudentIds.add(String(s.id));
      if (s.uid) classStudentIds.add(String(s.uid));
    });

    const unsubSyl = onValue(ref(database, `academic/${classKey}/syllabus`), (snap) => {
      setSyllabus(objectToList(snap.exists() ? snap.val() : null));
    });
    const unsubMat = onValue(ref(database, `academic/${classKey}/materials`), (snap) => {
      setMaterials(objectToList(snap.exists() ? snap.val() : null));
    });
    const unsubLes = onValue(ref(database, `academic/${classKey}/lessonPlans`), (snap) => {
      setLessonPlans(objectToList(snap.exists() ? snap.val() : null));
    });
    const unsubExams = onValue(ref(database, "exams"), (snap) => {
      setExams(
        objectToList(snap.exists() ? snap.val() : null).filter(
          (ex) => !ex.classKey || normalizeClassKey(ex.classKey) === classKey
        )
      );
    });
    const unsubQb = onValue(ref(database, "questionBank"), (snap) => {
      setQuestionBank(
        objectToList(snap.exists() ? snap.val() : null).filter(
          (q) => !q.classKey || normalizeClassKey(q.classKey) === classKey
        )
      );
    });
    const unsubRemarks = onValue(ref(database, `studentRemarks/${classKey}`), (snap) => {
      setRemarks(snap.exists() && typeof snap.val() === "object" ? snap.val() : {});
    });
    const unsubResults = onValue(ref(database, "examResults"), (snap) => {
      const val = snap.exists() ? snap.val() : null;
      const flat = [];
      if (val && typeof val === "object") {
        for (const [exId, bySub] of Object.entries(val)) {
          if (!bySub || typeof bySub !== "object") continue;
          for (const [subKey, byStu] of Object.entries(bySub)) {
            if (!byStu || typeof byStu !== "object") continue;
            for (const [stuId, r] of Object.entries(byStu)) {
              if (!r || typeof r !== "object") continue;
              if (!r.classKey || normalizeClassKey(r.classKey) === classKey || classStudentIds.has(String(stuId))) {
                flat.push({ id: `${exId}_${subKey}_${stuId}`, examId: exId, subjectKey: subKey, studentId: stuId, ...r });
              }
            }
          }
        }
      }
      setExamResults(flat);
    });
    const unsubNotices = onValue(ref(database, "notices"), (snap) => {
      setClassNotices(
        objectToList(snap.exists() ? snap.val() : null)
          .filter(
            (n) =>
              !n.classKey ||
              normalizeClassKey(n.classKey) === classKey ||
              n.targetAudience === "All Students"
          )
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      );
    });
    const unsubReports = onValue(ref(database, "dailyTeachingReports"), (snap) => {
      setTeachingReports(
        objectToList(snap.exists() ? snap.val() : null)
          .filter((r) => !r.classKey || normalizeClassKey(r.classKey) === classKey)
          .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      );
    });

    const unsubSubs = onValue(ref(database, `homeworkSubmissions/${classKey}`), (snap) => {
      const subAll = snap.exists() ? snap.val() : null;
      const flatSubs = [];
      if (subAll && typeof subAll === "object") {
        for (const [dateKey, bySub] of Object.entries(subAll)) {
          if (!bySub || typeof bySub !== "object") continue;
          for (const [subKey, byStu] of Object.entries(bySub)) {
            if (!byStu || typeof byStu !== "object") continue;
            for (const [stuId, val] of Object.entries(byStu)) {
              flatSubs.push({ id: `${dateKey}_${subKey}_${stuId}`, dateKey, subKey, stuId, ...val });
            }
          }
        }
      }
      setSubmissions(flatSubs.sort((a, b) => (b.submittedAt || 0) - (a.submittedAt || 0)));
    });

    const unsubLeaves = onValue(ref(database, "leaveRequests"), (snap) => {
      const lrD = snap.exists() ? snap.val() : null;
      setLeaveRequests(
        objectToList(lrD)
          .filter((lr) => {
            if (lr.requesterRole === "teacher") {
              return lr.requesterId === myTeacherKey || lr.requesterId === profile?.uid || lr.requesterId === profile?.teacherId;
            }
            if (lr.requesterRole === "student") {
              return (
                !lr.class ||
                normalizeClassKey(lr.class) === classKey ||
                classStudentIds.has(String(lr.requesterId))
              );
            }
            return false;
          })
          .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      );
    });

    const unsubMsgs = onValue(ref(database, "messages"), (snap) => {
      const msgD = snap.exists() ? snap.val() : null;
      const allMsgs = [];
      if (msgD && typeof msgD === "object") {
        for (const [threadId, threadObj] of Object.entries(msgD)) {
          for (const m of objectToList(threadObj)) {
            const isMyPrincipalThread =
              threadId === "principal" &&
              (m.senderId === myTeacherKey ||
                m.senderId === profile?.uid ||
                m.replyThreadId === myTeacherKey ||
                m.recipientId === myTeacherKey);
            const isGeneralForClass =
              threadId === "general" &&
              (!m.classKey || normalizeClassKey(m.classKey) === classKey);
            const belongsToClass =
              isMyPrincipalThread ||
              threadId === myTeacherKey ||
              isGeneralForClass ||
              classStudentIds.has(threadId) ||
              (threadId !== "principal" &&
                ((m.classKey && normalizeClassKey(m.classKey) === classKey) ||
                  (m.studentId && classStudentIds.has(String(m.studentId))) ||
                  (m.studentUid && classStudentIds.has(String(m.studentUid)))));
            if (belongsToClass) {
              allMsgs.push({ threadId, ...m });
            }
          }
        }
      }
      setMessages(allMsgs.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)));
    });

    return () => {
      unsubSyl();
      unsubMat();
      unsubLes();
      unsubExams();
      unsubQb();
      unsubRemarks();
      unsubResults();
      unsubNotices();
      unsubReports();
      unsubSubs();
      unsubLeaves();
      unsubMsgs();
    };
  }, [classKey, todayKey, students.length, myTeacherKey, profile?.teacherId, profile?.uid]);

  const notify = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(""), 4000);
  };

  if (activeTab === "classes") {
    return (
      <div className="space-y-5">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">{banner}</div>}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-heading flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-brand-600" />
              Class Management ({assignedClass})
            </h2>
            <p className="text-xs text-slate-500">
              View class sections, student profiles, academic history, grouping & class announcements.
            </p>
          </div>
          {onClassChange && (
            <select
              value={assignedClass}
              onChange={(e) => onClassChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold"
            >
              {ALL_CLASSES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-3">Roll #</th>
                <th className="py-2.5 px-3">Student ID</th>
                <th className="py-2.5 px-3">Name</th>
                <th className="py-2.5 px-3">Guardian & Phone</th>
                <th className="py-2.5 px-3">Attendance</th>
                <th className="py-2.5 pl-3 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 pr-3 font-mono font-bold">{s.rollNo}</td>
                  <td className="py-3 px-3 font-mono text-slate-600">{s.studentId || s.id}</td>
                  <td className="py-3 px-3 font-bold text-slate-900">{s.name}</td>
                  <td className="py-3 px-3 text-slate-600">{s.fatherName} ({s.phone})</td>
                  <td className="py-3 px-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold">{s.status || "Pending"}</span>
                  </td>
                  <td className="py-3 pl-3 text-right">
                    <button
                      onClick={() => setSelectedStudent(s)}
                      className="rounded-lg bg-brand-50 px-3 py-1.5 font-bold text-brand-700 hover:bg-brand-100 cursor-pointer"
                    >
                      Inspect Profile
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedStudent && (
          <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Student Profile: {selectedStudent.name}</h3>
              <button onClick={() => setSelectedStudent(null)} className="font-bold text-slate-500 cursor-pointer">Close</button>
            </div>
            <p><strong>Student ID:</strong> {selectedStudent.studentId || selectedStudent.id} • <strong>Class:</strong> {selectedStudent.class || assignedClass} • <strong>Roll #:</strong> {selectedStudent.rollNo}</p>
            <p><strong>Parent:</strong> {selectedStudent.fatherName} • <strong>Phone:</strong> {selectedStudent.phone || "Not recorded"}</p>
            <p><strong>Teacher Remarks:</strong> {remarks[selectedStudent.studentId || selectedStudent.id]?.note || "No remarks recorded yet."}</p>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === "academics") {
    return (
      <div className="space-y-5">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">{banner}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Syllabus & Chapter Completion */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await dbPush(`academic/${classKey}/syllabus`, { ...sylForm, updatedAt: Date.now() });
                setSylForm({ subject: "Mathematics", chapter: "", progress: 50, classwork: "" });
                notify("Syllabus & chapter progress updated.");
              } catch (err) { notify(err.message); }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><BookOpen className="h-4 w-4 text-brand-600" /> Update Syllabus & Classwork</h3>
            <select value={sylForm.subject} onChange={(e) => setSylForm({ ...sylForm, subject: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold">
              {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input required value={sylForm.chapter} onChange={(e) => setSylForm({ ...sylForm, chapter: e.target.value })} placeholder="Chapter / Topic name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <input type="number" min={0} max={100} value={sylForm.progress} onChange={(e) => setSylForm({ ...sylForm, progress: Number(e.target.value) })} placeholder="Completion %" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <input value={sylForm.classwork} onChange={(e) => setSylForm({ ...sylForm, classwork: e.target.value })} placeholder="Classwork record" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2 font-bold text-white cursor-pointer">Save Syllabus Entry</button>
          </form>

          {/* Upload Study Materials & Class Notes */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const payload = { ...matForm, date: todayKey, teacher: profile?.name || "Teacher" };
                await dbPush(`academic/${classKey}/materials`, payload);
                setMatForm({ subject: "Mathematics", title: "", type: "Class Notes", url: "" });
                notify("Study material shared with students.");
              } catch (err) { notify(err.message); }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Plus className="h-4 w-4 text-brand-600" /> Upload Notes & Resources</h3>
            <select value={matForm.subject} onChange={(e) => setMatForm({ ...matForm, subject: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold">
              {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input required value={matForm.title} onChange={(e) => setMatForm({ ...matForm, title: e.target.value })} placeholder="Notes title" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <select value={matForm.type} onChange={(e) => setMatForm({ ...matForm, type: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="Class Notes">Class Notes</option>
              <option value="Digital Notes">Digital Notes</option>
              <option value="Study Material">Study Material</option>
            </select>
            <input value={matForm.url} onChange={(e) => setMatForm({ ...matForm, url: e.target.value })} placeholder="Resource URL (Drive / PDF)" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-slate-900 py-2 font-bold text-white cursor-pointer">Share Resource</button>
          </form>

          {/* Lesson Plans */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await dbPush(`academic/${classKey}/lessonPlans`, { ...lessonForm, teacher: profile?.name || "Teacher" });
                setLessonForm({ subject: "Mathematics", topic: "", scheduleDate: todayKey, completed: false });
                notify("Lesson plan recorded.");
              } catch (err) { notify(err.message); }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Lesson Plan & Schedule</h3>
            <select value={lessonForm.subject} onChange={(e) => setLessonForm({ ...lessonForm, subject: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold">
              {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input required value={lessonForm.topic} onChange={(e) => setLessonForm({ ...lessonForm, topic: e.target.value })} placeholder="Lesson topic" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <input type="date" value={lessonForm.scheduleDate} onChange={(e) => setLessonForm({ ...lessonForm, scheduleDate: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <label className="flex items-center gap-2 font-semibold text-slate-600">
              <input type="checkbox" checked={lessonForm.completed} onChange={(e) => setLessonForm({ ...lessonForm, completed: e.target.checked })} />
              Mark Lesson Completed
            </label>
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2 font-bold text-white cursor-pointer">Save Lesson Plan</button>
          </form>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs text-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Active Syllabus, Materials & Lesson Plans ({syllabus.length + materials.length + lessonPlans.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {syllabus.map((s) => (
              <div key={s.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-bold text-slate-900">{s.subject}: {s.chapter} ({s.progress}%)</p>
                  <p className="text-slate-500">{s.classwork}</p>
                </div>
                <button type="button" onClick={() => dbDelete(`academic/${classKey}/syllabus/${s.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            {materials.map((m) => (
              <div key={m.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-bold text-brand-700">{m.subject} ({m.type}): {m.title}</p>
                  <p className="text-slate-500">Shared on {m.date}</p>
                </div>
                <button type="button" onClick={() => dbDelete(`academic/${classKey}/materials/${m.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
            {lessonPlans.map((lp) => (
              <div key={lp.id} className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-3">
                <div>
                  <p className="font-bold text-slate-900">{lp.subject}: {lp.topic}</p>
                  <p className="text-slate-500">Schedule: {lp.scheduleDate} • {lp.completed ? "Completed" : "Planned"}</p>
                  <button
                    type="button"
                    onClick={() => dbPatch(`academic/${classKey}/lessonPlans/${lp.id}`, { completed: !lp.completed })}
                    className="mt-1 rounded bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 cursor-pointer"
                  >
                    {lp.completed ? "Mark Planned" : "Mark Completed"}
                  </button>
                </div>
                <button type="button" onClick={() => dbDelete(`academic/${classKey}/lessonPlans/${lp.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "exams") {
    return (
      <div className="space-y-5">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">{banner}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const payload = { ...examForm, classKey: assignedClass, createdBy: profile?.name || "Teacher" };
                await dbPush("exams", payload);
                notify("Exam schedule added.");
              } catch (err) { notify(err.message); }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-brand-600" /> Schedule Exam</h3>
            <input required value={examForm.title} onChange={(e) => setExamForm({ ...examForm, title: e.target.value })} placeholder="Exam Title" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <select value={examForm.subject} onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="date" value={examForm.date} onChange={(e) => setExamForm({ ...examForm, date: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <input type="number" value={examForm.maxMarks} onChange={(e) => setExamForm({ ...examForm, maxMarks: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2 font-bold text-white cursor-pointer">Create Exam</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const payload = { ...qForm, classKey: assignedClass, createdBy: profile?.name || "Teacher", createdAt: Date.now() };
                await dbPush("questionBank", payload);
                setQForm({ subject: "Mathematics", title: "", questions: "" });
                notify("Question paper saved to question bank.");
              } catch (err) { notify(err.message); }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Question Bank & Paper Upload</h3>
            <select value={qForm.subject} onChange={(e) => setQForm({ ...qForm, subject: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input required value={qForm.title} onChange={(e) => setQForm({ ...qForm, title: e.target.value })} placeholder="Paper Title" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <textarea rows={3} required value={qForm.questions} onChange={(e) => setQForm({ ...qForm, questions: e.target.value })} placeholder="Paste questions or paper link..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-slate-900 py-2 font-bold text-white cursor-pointer">Save Question Paper</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const stuId = marksForm.studentId || students[0]?.studentId || students[0]?.id;
                if (!stuId) return;
                const safeExamId = String(marksForm.examId || "unit-test").replace(/[\.\#\$\[\]\/]/g, "_");
                const safeSubject = String(marksForm.subject || "General").replace(/[\.\#\$\[\]\/]/g, "_");
                const theory = Number(marksForm.theory || 0);
                const internal = Number(marksForm.internal || 0);
                const practical = Number(marksForm.practical || 0);
                const assignment = Number(marksForm.assignment || 0);
                const maxMarks = Math.max(1, Number(marksForm.maxMarks || 100));
                const total = theory + internal + practical + assignment;
                const pct = Math.round((total / maxMarks) * 100);
                const isPublished = Boolean(marksForm.publishNow);
                const existingSame = examResults.filter(
                  (r) => r.examId === safeExamId && r.subjectKey === safeSubject && r.studentId !== stuId
                );
                const sumTotals = existingSame.reduce((acc, r) => acc + Number(r.total || 0), 0) + total;
                const classAvg = Math.round(sumTotals / (existingSame.length + 1));
                const targetStu = students.find((s) => (s.studentId || s.id) === stuId);

                await dbSet(`examResults/${safeExamId}/${safeSubject}/${stuId}`, {
                  examId: safeExamId,
                  subject: marksForm.subject,
                  studentId: stuId,
                  studentName: targetStu?.name || stuId,
                  classKey: assignedClass,
                  theory,
                  internal,
                  practical,
                  assignment,
                  total,
                  maxMarks,
                  classAvg,
                  grade: calculateGrade(pct),
                  approved: isPublished,
                  published: isPublished,
                  enteredBy: profile?.name || "Teacher",
                  updatedAt: Date.now()
                });
                notify(
                  isPublished
                    ? `Marks published live for ${stuId} (${total}/${maxMarks}, Grade ${calculateGrade(pct)}).`
                    : `Marks saved for ${stuId} (${total}/${maxMarks}, Grade ${calculateGrade(pct)}) and queued for Principal approval.`
                );
              } catch (err) { notify(err.message); }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900">Enter Marks & Submit Results</h3>
            <select
              value={marksForm.examId}
              onChange={(e) => setMarksForm({ ...marksForm, examId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold"
            >
              <option value="unit-test">Unit Test (unit-test)</option>
              <option value="half-yearly-2026">Half Yearly 2026</option>
              <option value="annual-2026">Annual Exam 2026</option>
              {exams.map((ex) => {
                const slug = String(ex.title || ex.id).toLowerCase().replace(/[^a-z0-9]+/g, "-");
                return <option key={ex.id} value={slug}>{ex.title} ({ex.subject})</option>;
              })}
            </select>
            <select required value={marksForm.studentId} onChange={(e) => setMarksForm({ ...marksForm, studentId: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="">Select Student *</option>
              {students.map((s) => <option key={s.id} value={s.studentId || s.id}>{s.name} ({s.studentId || s.id})</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={marksForm.subject} onChange={(e) => setMarksForm({ ...marksForm, subject: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input type="number" min={1} value={marksForm.maxMarks} onChange={(e) => setMarksForm({ ...marksForm, maxMarks: e.target.value })} placeholder="Max Marks" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min={0} value={marksForm.theory} onChange={(e) => setMarksForm({ ...marksForm, theory: e.target.value })} placeholder="Theory" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" min={0} value={marksForm.internal} onChange={(e) => setMarksForm({ ...marksForm, internal: e.target.value })} placeholder="Internal" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" min={0} value={marksForm.practical} onChange={(e) => setMarksForm({ ...marksForm, practical: e.target.value })} placeholder="Practical" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" min={0} value={marksForm.assignment} onChange={(e) => setMarksForm({ ...marksForm, assignment: e.target.value })} placeholder="Assignment" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(marksForm.publishNow)}
                onChange={(e) => setMarksForm({ ...marksForm, publishNow: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Publish directly to Student Portal
            </label>
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-2 font-bold text-white cursor-pointer">Save & Submit Marks</button>
          </form>
        </div>

        {/* Scheduled Exams Synced Live with Student Portal */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-brand-600" />
            Scheduled Exams — {assignedClass} ({exams.length})
          </h3>
          {exams.length === 0 ? (
            <p className="text-slate-500">No exams scheduled for {assignedClass} yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {exams.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-900 truncate">{ex.title}</p>
                    <p className="text-slate-600">{ex.subject} • {ex.date} • Max {ex.maxMarks || 100}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await dbDelete(`exams/${ex.id}`);
                      notify(`Removed exam "${ex.title}".`);
                    }}
                    className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0"
                    title="Delete Exam"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Question Bank & Exam Results List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Question Bank ({questionBank.length})</h3>
            {questionBank.length === 0 ? <p className="text-slate-500">No question papers saved for {assignedClass}.</p> : questionBank.map((q) => (
              <div key={q.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-bold text-slate-900">{q.subject}: {q.title}</p>
                  <p className="text-slate-600 whitespace-pre-line mt-1">{q.questions}</p>
                </div>
                <button type="button" onClick={() => dbDelete(`questionBank/${q.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Entered Exam Marks ({examResults.length})</h3>
            {examResults.length === 0 ? <p className="text-slate-500">No exam marks entered yet.</p> : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {examResults.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5">
                    <div>
                      <p className="font-bold text-slate-900">{r.studentName || r.studentId} — {r.subject || r.subjectKey} ({r.total}/{r.maxMarks || 100})</p>
                      <p className="text-slate-500">{r.examId} • Grade {r.grade} • {r.published ? "Published" : "Pending Principal Approval"}</p>
                    </div>
                    <button type="button" onClick={() => dbDelete(`examResults/${r.examId}/${r.subjectKey}/${r.studentId}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Grade Student Assignment Submissions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
          <h3 className="text-sm font-bold text-slate-900">Student Assignment Submissions & Grading ({submissions.length})</h3>
          {submissions.length === 0 ? (
            <p className="text-slate-500">No student assignment submissions for today yet.</p>
          ) : (
            submissions.map((sub) => {
              const gVal = gradeInputs[sub.id] || { marks: sub.marks ?? 10, feedback: sub.feedback ?? "Well done!" };
              return (
                <div key={sub.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900">{sub.studentName} ({sub.subject})</p>
                    <p className="text-slate-600">{sub.answerText}</p>
                    {sub.attachmentUrl && (
                      <a href={sub.attachmentUrl} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline font-semibold inline-block">
                        View Student Attachment
                      </a>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={10}
                      disabled={sub.status === "graded"}
                      value={gVal.marks}
                      onChange={(e) => setGradeInputs((prev) => ({ ...prev, [sub.id]: { ...gVal, marks: Number(e.target.value) } }))}
                      className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-center font-bold"
                    />
                    <input
                      type="text"
                      disabled={sub.status === "graded"}
                      value={gVal.feedback}
                      onChange={(e) => setGradeInputs((prev) => ({ ...prev, [sub.id]: { ...gVal, feedback: e.target.value } }))}
                      placeholder="Feedback"
                      className="w-40 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1"
                    />
                    <button
                      disabled={sub.status === "graded"}
                      onClick={async () => {
                        await dbPatch(`homeworkSubmissions/${classKey}/${sub.dateKey || todayKey}/${sub.subKey}/${sub.stuId}`, {
                          status: "graded",
                          marks: Number(gVal.marks ?? 10),
                          feedback: gVal.feedback || "Reviewed",
                          gradedBy: profile?.name || "Teacher"
                        });
                        notify(`Graded ${sub.studentName}'s ${sub.subject} submission.`);
                      }}
                      className="rounded-lg bg-emerald-50 px-3 py-1.5 font-bold text-emerald-700 border border-emerald-200 disabled:opacity-60 cursor-pointer"
                    >
                      {sub.status === "graded" ? `Graded (${sub.marks}/10)` : "Save Grade"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  if (activeTab === "performance") {
    return (
      <div className="space-y-5">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">{banner}</div>}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 font-heading flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-brand-600" />
            Student Performance Tracking & Academic Remarks ({assignedClass})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {students.map((s) => {
              const sid = s.studentId || s.id;
              return (
                <div key={s.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-900">{s.name} ({sid})</p>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-bold text-brand-700">{s.attendanceRate || "--"} Att.</span>
                  </div>
                  <p className="text-slate-600">Current Remark: {remarks[sid]?.note || "No remarks recorded yet."}</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={remarkInputs[sid] ?? ""}
                      placeholder="Add remark / support recommendation..."
                      onChange={(e) => setRemarkInputs((prev) => ({ ...prev, [sid]: e.target.value }))}
                      className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                    />
                    <button
                      onClick={async () => {
                        const text = (remarkInputs[sid] || "").trim();
                        if (!text) return;
                        await dbSet(`studentRemarks/${classKey}/${sid}`, { note: text, updatedBy: profile?.name || "Teacher", date: todayKey });
                        setRemarks((p) => ({ ...p, [sid]: { note: text } }));
                        setRemarkInputs((prev) => ({ ...prev, [sid]: "" }));
                        notify(`Saved remark for ${s.name}.`);
                      }}
                      className="rounded-lg bg-brand-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "communication") {
    return (
      <div className="space-y-5">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">{banner}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!msgForm.text.trim()) return;
              const payload = {
                senderId: myTeacherKey,
                senderName: profile?.name || "Teacher",
                senderRole: "teacher",
                classKey,
                recipient: msgForm.recipient,
                category: msgForm.category,
                text: msgForm.text.trim(),
                date: todayKey,
                timestamp: Date.now(),
                ...(msgForm.targetId === "principal" ? { replyThreadId: myTeacherKey } : {})
              };
              await dbPush(`messages/${msgForm.targetId}`, payload);
              setMsgForm({ ...msgForm, text: "" });
              notify("Message sent.");
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><MessageSquare className="h-4 w-4 text-brand-600" /> Send Message / Reply</h3>
            <select
              value={msgForm.targetId}
              onChange={(e) => {
                const val = e.target.value;
                const foundStu = students.find((s) => (s.studentId || s.id) === val);
                const nextRecipient =
                  val === "general"
                    ? "Class Parents"
                    : val === "principal"
                    ? "Principal Office"
                    : foundStu?.name || val;
                setMsgForm({ ...msgForm, targetId: val, recipient: nextRecipient });
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <option value="general">All Class Students & Parents</option>
              <option value="principal">Principal / Administration</option>
              {students.map((s) => <option key={s.id} value={s.studentId || s.id}>{s.name} ({s.studentId || s.id})</option>)}
            </select>
            <select value={msgForm.category} onChange={(e) => setMsgForm({ ...msgForm, category: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="Class Announcement">Class Announcement</option>
              <option value="Assignment Reminder">Assignment Reminder</option>
              <option value="Exam Reminder">Exam Reminder</option>
              <option value="Parent Communication">Parent Communication</option>
            </select>
            <textarea rows={4} required value={msgForm.text} onChange={(e) => setMsgForm({ ...msgForm, text: e.target.value })} placeholder="Write announcement or reply..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 font-bold text-white cursor-pointer">
              <Send className="h-3.5 w-3.5" /> Send Message
            </button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!noticeForm.title.trim()) return;
              const payload = {
                title: noticeForm.title.trim(),
                description: noticeForm.description.trim(),
                type: noticeForm.type || "Class Notice",
                targetAudience: assignedClass,
                classKey,
                teacherName: profile?.name || "Teacher",
                teacherId: profile?.teacherId || "teacher",
                startDate: todayKey,
                createdAt: Date.now(),
                schoolId: "KDSS001"
              };
              await dbPush("notices", payload);
              setNoticeForm({ title: "", description: "", type: "Class Notice" });
              notify(`Notice "${payload.title}" published live to Student Portal.`);
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-amber-600" /> Publish Notice ({assignedClass})
            </h3>
            <input
              required
              value={noticeForm.title}
              onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })}
              placeholder="Notice Title (e.g. Science Fair Tomorrow)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <select
              value={noticeForm.type}
              onChange={(e) => setNoticeForm({ ...noticeForm, type: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            >
              <option value="Class Notice">Class Notice</option>
              <option value="Exam Notice">Exam Notice</option>
              <option value="Event">Event</option>
            </select>
            <textarea
              rows={3}
              required
              value={noticeForm.description}
              onChange={(e) => setNoticeForm({ ...noticeForm, description: e.target.value })}
              placeholder="Notice details..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
            />
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 font-bold text-white cursor-pointer hover:bg-amber-700">
              <Megaphone className="h-3.5 w-3.5" /> Publish Notice Live
            </button>

            <div className="pt-3 border-t border-slate-100 space-y-2 max-h-52 overflow-y-auto">
              <p className="font-bold text-slate-700">Published Class Notices ({classNotices.length})</p>
              {classNotices.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-2 rounded-lg bg-slate-50 p-2 border border-slate-100">
                  <div>
                    <p className="font-bold text-slate-900">{n.title}</p>
                    <p className="text-slate-500">{n.type} • {n.startDate}</p>
                  </div>
                  <button type="button" onClick={() => dbDelete(`notices/${n.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
            <h3 className="text-sm font-bold text-slate-900">Recent Student Doubts & Messages ({messages.length})</h3>
            <div className="space-y-2 max-h-[420px] overflow-y-auto">
              {messages.map((m) => (
                <div key={`${m.threadId}_${m.id}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex justify-between items-center gap-2 font-bold text-slate-900">
                    <span>{m.senderName} → {m.recipient}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">{m.category} • {m.date}</span>
                      {(m.senderRole === "student" || m.senderRole === "parent") && (
                        <button
                          type="button"
                          onClick={() =>
                            setMsgForm({
                              ...msgForm,
                              targetId: m.threadId || m.studentId || "general",
                              recipient: m.senderName || "Student",
                              category: "Parent Communication"
                            })
                          }
                          className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700 hover:bg-brand-100 cursor-pointer"
                        >
                          Reply
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-slate-700">{m.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "leave") {
    const myLeaves = leaveRequests.filter((l) => l.requesterRole === "teacher");
    const studentLeaves = leaveRequests.filter((l) => l.requesterRole === "student");
    return (
      <div className="space-y-5">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">{banner}</div>}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const payload = {
                  requesterRole: "teacher",
                  requesterId: myTeacherKey,
                  name: profile?.name || "Teacher",
                  fromDate: leaveForm.fromDate,
                  toDate: leaveForm.toDate,
                  reason: leaveForm.reason,
                  status: "pending",
                  createdAt: Date.now()
                };
                await dbPush("leaveRequests", payload);
                setLeaveForm({ fromDate: todayKey, toDate: todayKey, reason: "" });
                notify("Teacher leave request submitted to Principal.");
              } catch (err) { notify(err.message); }
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><CalendarClock className="h-4 w-4 text-brand-600" /> Apply for Leave (Balance: {profile?.leaveBalance ?? 12} Days)</h3>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" value={leaveForm.fromDate} onChange={(e) => setLeaveForm({ ...leaveForm, fromDate: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="date" value={leaveForm.toDate} onChange={(e) => setLeaveForm({ ...leaveForm, toDate: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <input required value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} placeholder="Reason for leave" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2.5 font-bold text-white cursor-pointer">Submit Leave Request</button>

            <div className="pt-3 border-t border-slate-100 space-y-2">
              <p className="font-bold text-slate-700">My Leave History</p>
              {myLeaves.map((l) => (
                <div key={l.id} className="flex justify-between rounded-lg bg-slate-50 p-2">
                  <span>{l.fromDate} to {l.toDate}: {l.reason}</span>
                  <span className="font-bold uppercase">{l.status}</span>
                </div>
              ))}
            </div>
          </form>

          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><UserCheck className="h-4 w-4 text-emerald-600" /> Student Leave Recommendations</h3>
              {studentLeaves.length === 0 ? <p className="text-slate-500">No pending student leave applications.</p> : studentLeaves.map((sl) => (
                <div key={sl.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                  <div>
                    <p className="font-bold text-slate-900">{sl.name} ({sl.class})</p>
                    <p className="text-slate-500">{sl.fromDate} to {sl.toDate}: {sl.reason}</p>
                  </div>
                  <button
                    onClick={async () => {
                      await dbPatch(`leaveRequests/${sl.id}`, { teacherRecommendation: "Recommended" });
                      notify(`Recommended leave for ${sl.name}.`);
                    }}
                    className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700 cursor-pointer"
                  >
                    {sl.teacherRecommendation || "Recommend"}
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!teachingReport.trim()) return;
                await dbPush("dailyTeachingReports", {
                  teacher: profile?.name || "Teacher",
                  classKey,
                  date: todayKey,
                  report: teachingReport.trim()
                });
                setTeachingReport("");
                notify("Daily teaching report submitted.");
              }}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs"
            >
              <h3 className="text-sm font-bold text-slate-900">Submit Daily Teaching Report</h3>
              <textarea rows={3} required value={teachingReport} onChange={(e) => setTeachingReport(e.target.value)} placeholder="Topics covered today, homework assigned, notes..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <button type="submit" className="w-full rounded-xl bg-slate-900 py-2 font-bold text-white cursor-pointer">Submit Daily Report</button>
              {teachingReports.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-1.5 max-h-40 overflow-y-auto">
                  <p className="font-bold text-slate-700">Recent Daily Reports ({teachingReports.length})</p>
                  {teachingReports.map((r) => (
                    <div key={r.id} className="rounded-lg bg-slate-50 p-2">
                      <p className="font-semibold text-slate-800">{r.date} • {r.teacher}</p>
                      <p className="text-slate-600">{r.report}</p>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "reports") {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-heading">Teacher Reports & Exports ({assignedClass})</h2>
            <p className="text-slate-500">Export class attendance, assignment completion, syllabus & student performance reports.</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() =>
                exportToCsv(
                  `attendance_${classKey}_${todayKey}.csv`,
                  students.map((s) => ({
                    StudentID: s.studentId || s.id,
                    Name: s.name,
                    RollNo: s.rollNo,
                    Class: s.class || assignedClass,
                    Status: s.status || "Pending",
                    AttendanceRate: s.attendanceRate || "--",
                    TimeIn: s.timeIn || "-"
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 font-bold text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export Attendance CSV
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 font-bold text-slate-700 cursor-pointer"
            >
              Print Report
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200"><p className="text-slate-500">Students</p><p className="mt-1 text-xl font-bold">{students.length}</p></div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200"><p className="text-slate-500">Present Today</p><p className="mt-1 text-xl font-bold text-emerald-600">{students.filter((s) => s.status === "Present").length}</p></div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200"><p className="text-slate-500">Submissions Today</p><p className="mt-1 text-xl font-bold text-brand-600">{submissions.length}</p></div>
          <div className="rounded-xl bg-slate-50 p-4 border border-slate-200"><p className="text-slate-500">Syllabus Entries</p><p className="mt-1 text-xl font-bold">{syllabus.length}</p></div>
        </div>
      </div>
    );
  }

  return null;
}
