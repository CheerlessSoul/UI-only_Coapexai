"use client";

import React, { useEffect, useState } from "react";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import {
  ALL_CLASSES,
  ALL_SUBJECTS,
  dbDelete,
  dbPatch,
  dbPush,
  dbSet,
  exportToCsv,
  getIstTodayKey,
  logSystemActivity,
  normalizeClassKey,
  objectToList,
  SCHOOL_ID,
  SCHOOL_NAME
} from "@/lib/erpDb";
import {
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Bus,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileSpreadsheet,
  Settings,
  ShieldAlert,
  Trash2,
  Wrench
} from "lucide-react";

export default function PrincipalErpModules({
  activeTab,
  students = [],
  facultyList = [],
  notices = [],
  onSelectTab
}) {
  const todayKey = getIstTodayKey();
  const [banner, setBanner] = useState("");

  // Shared ERP states synced live from Firebase
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [exams, setExams] = useState([]);
  const [examResults, setExamResults] = useState({});
  const [feeStructures, setFeeStructures] = useState([]);
  const [feeInvoices, setFeeInvoices] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [timetables, setTimetables] = useState({});
  const [substitutions, setSubstitutions] = useState([]);
  const [infraItems, setInfraItems] = useState([]);
  const [transportRoutes, setTransportRoutes] = useState([]);
  const [disciplineList, setDisciplineList] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [eventsList, setEventsList] = useState([]);
  const [activitiesList, setActivitiesList] = useState([]);
  const [teachingReports, setTeachingReports] = useState([]);
  const [principalMsgs, setPrincipalMsgs] = useState([]);
  const [replyTarget, setReplyTarget] = useState({ threadId: "", name: "", text: "" });
  const [schoolConfig, setSchoolConfig] = useState({ name: SCHOOL_NAME, session: "2026-27", helpline: "" });

  // Form states
  const [feeForm, setFeeForm] = useState({ classKey: "Class 5th", tuitionFee: 1800, admissionFee: 2500, transportFee: 900, examFee: 500 });
  const [invForm, setInvForm] = useState({ studentId: "", title: "Monthly Tuition Fee", amount: 1800, lateFine: 0, dueDate: todayKey });
  const [expForm, setExpForm] = useState({ title: "", category: "Operations", amount: 5000 });
  const [ttForm, setTtForm] = useState({ classKey: "Class 5th", day: "Monday", period: 1, time: "08:30 - 09:15", subject: "Mathematics", teacherName: "", room: "" });
  const [subForm, setSubForm] = useState({ classKey: "Class 5th", period: 1, originalTeacher: "", substituteTeacher: "", subject: "Mathematics", reason: "" });
  const [infraForm, setInfraForm] = useState({ name: "", type: "Classroom", status: "Operational", maintenanceNote: "" });
  const [routeForm, setRouteForm] = useState({ busNo: "", routeName: "", driver: "", attendant: "", fee: "" });
  const [discForm, setDiscForm] = useState({ studentId: "", studentName: "", incident: "", action: "Warning", counsellingNote: "" });
  const [eventForm, setEventForm] = useState({ title: "", category: "Sports", date: todayKey, venue: "" });

  useEffect(() => {
    const unsubs = [
      onValue(ref(database, "leaveRequests"), (snap) => {
        setLeaveRequests(objectToList(snap.exists() ? snap.val() : null).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      }),
      onValue(ref(database, "exams"), (snap) => setExams(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "examResults"), (snap) => setExamResults(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "fees/structures"), (snap) => setFeeStructures(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "fees/invoices"), (snap) => {
        setFeeInvoices(objectToList(snap.exists() ? snap.val() : null).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      }),
      onValue(ref(database, "fees/paymentRequests"), (snap) => {
        setPaymentRequests(objectToList(snap.exists() ? snap.val() : null).sort((a, b) => (b.requestedAt || 0) - (a.requestedAt || 0)));
      }),
      onValue(ref(database, "fees/expenses"), (snap) => setExpenses(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "timetables"), (snap) => setTimetables(snap.exists() ? snap.val() : {})),
      onValue(ref(database, `substitutions/${todayKey}`), (snap) => setSubstitutions(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "infrastructure"), (snap) => setInfraItems(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "transport/routes"), (snap) => setTransportRoutes(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "discipline"), (snap) => setDisciplineList(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "auditLogs"), (snap) => {
        setAuditLogs(objectToList(snap.exists() ? snap.val() : null).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)));
      }),
      onValue(ref(database, `schoolConfig/${SCHOOL_ID}`), (snap) => {
        if (snap.exists() && typeof snap.val() === "object") {
          setSchoolConfig(snap.val());
        }
      }),
      onValue(ref(database, "events"), (snap) => setEventsList(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "activities"), (snap) => setActivitiesList(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "dailyTeachingReports"), (snap) => {
        setTeachingReports(objectToList(snap.exists() ? snap.val() : null).sort((a, b) => (b.date || "").localeCompare(a.date || "")));
      }),
      onValue(ref(database, "messages/principal"), (snap) => {
        setPrincipalMsgs(
          objectToList(snap.exists() ? snap.val() : null).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
        );
      })
    ];
    return () => unsubs.forEach((fn) => fn());
  }, [todayKey]);

  const notify = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(""), 4000);
  };

  const renderSystemAdminSection = () => (
    <div className="space-y-5 text-xs">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await dbSet(`schoolConfig/${SCHOOL_ID}`, schoolConfig);
            await logSystemActivity({ actorId: "principal", actorName: "Principal", role: "principal", action: "UPDATE_SCHOOL_CONFIG" });
            notify("School configuration saved.");
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3"
        >
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Settings className="h-4 w-4 text-brand-600" /> System Administration & School Settings</h2>
          <input value={schoolConfig.name || ""} onChange={(e) => setSchoolConfig({ ...schoolConfig, name: e.target.value })} placeholder="School Name" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input value={schoolConfig.session || ""} onChange={(e) => setSchoolConfig({ ...schoolConfig, session: e.target.value })} placeholder="Academic Session" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input value={schoolConfig.helpline || ""} onChange={(e) => setSchoolConfig({ ...schoolConfig, helpline: e.target.value })} placeholder="Helpline Phone" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2 font-bold text-white cursor-pointer">Save Settings</button>
            <button
              type="button"
              onClick={() => {
                const fullBackup = {
                  schoolConfig,
                  students,
                  facultyList,
                  notices,
                  feeInvoices,
                  feeStructures,
                  expenses,
                  exams,
                  examResults,
                  timetables,
                  leaveRequests,
                  infraItems,
                  transportRoutes,
                  disciplineList,
                  eventsList,
                  activitiesList,
                  exportedAt: new Date().toISOString()
                };
                const blob = new Blob([JSON.stringify(fullBackup, null, 2)], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `kdss_full_backup_${todayKey}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 font-bold text-slate-700 cursor-pointer"
            >
              Download Data Backup (JSON)
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Building2 className="h-4 w-4 text-brand-600" /> System Activity & Audit Logs ({auditLogs.length})</h3>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {auditLogs.length === 0 ? <p className="text-slate-500">No recent audit events logged.</p> : auditLogs.slice(0, 20).map((log) => (
              <div key={log.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <span><strong>{log.actorName}</strong>: {log.action} {log.target ? `(${log.target})` : ""}</span>
                <span className="text-slate-400">{log.dateKey}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (activeTab === "overview") {
    const presentStudents = students.filter((s) => s.status === "Present" || s.status === "Late").length;
    const absentStudents = students.filter((s) => s.status === "Absent").length;
    const pendingLeaves = leaveRequests.filter((l) => l.status === "pending").length;
    const paidFees = feeInvoices.filter((f) => f.status === "paid").reduce((s, f) => s + Number(f.amount || 0), 0);
    const pendingFees = feeInvoices.filter((f) => f.status !== "paid").reduce((s, f) => s + Number(f.amount || 0), 0);

    return (
      <div className="space-y-5">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">{banner}</div>}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500 font-semibold">Total Students</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{students.length}</p>
            <p className="text-[11px] text-emerald-600">Present: {presentStudents} • Absent: {absentStudents}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500 font-semibold">Teachers & Staff</p>
            <p className="mt-1 text-2xl font-bold text-brand-600">{facultyList.length}</p>
            <p className="text-[11px] text-slate-500">Classes: {ALL_CLASSES.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500 font-semibold">Pending Approvals</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{pendingLeaves}</p>
            <p className="text-[11px] text-slate-500">Leave & Result Requests</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500 font-semibold">Fee Collection</p>
            <p className="mt-1 text-2xl font-bold text-emerald-600">Rs. {paidFees}</p>
            <p className="text-[11px] text-rose-600">Pending: Rs. {pendingFees}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Quick Module Jump (Principal ERP)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
            {[
              { tab: "students", label: "Student Mgmt" },
              { tab: "faculty", label: "Teachers & Staff" },
              { tab: "academics", label: "Academics" },
              { tab: "attendance", label: "Attendance" },
              { tab: "exams", label: "Exams & Results" },
              { tab: "fees", label: "Fees & Finance" },
              { tab: "notices", label: "Communication" },
              { tab: "timetable", label: "Timetable" },
              { tab: "infrastructure", label: "Infrastructure" },
              { tab: "transport", label: "Transport" },
              { tab: "discipline", label: "Discipline" },
              { tab: "reports", label: "Reports & Export" }
            ].map((item) => (
              <button
                key={item.tab}
                onClick={() => onSelectTab?.(item.tab)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* System Administration Features Integrated Directly on Principal Home Page */}
        {renderSystemAdminSection()}
      </div>
    );
  }

  if (activeTab === "academics") {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-brand-600" />
          Academic Management (Sessions, Classes, Subjects & Grading)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
            <p className="font-bold text-slate-900">Active Session</p>
            <p className="text-brand-600 font-bold text-sm">{schoolConfig.session || "2026-27"}</p>
            <p className="text-slate-500">Classes: {ALL_CLASSES.join(", ")}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
            <p className="font-bold text-slate-900">Configured Subjects ({ALL_SUBJECTS.length})</p>
            <p className="text-slate-600">{ALL_SUBJECTS.join(", ")}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1">
            <p className="font-bold text-slate-900">Grading Scale</p>
            <p className="text-slate-600">90+: A+ | 80+: A | 70+: B+ | 60+: B | 50+: C | 35+: D</p>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "attendance") {
    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900">School-Wide Attendance Monitoring & Leave Approvals</h2>
            <button
              onClick={() =>
                exportToCsv(
                  `school_attendance_${todayKey}.csv`,
                  students.map((s) => ({
                    StudentID: s.studentId || s.id,
                    Name: s.name,
                    Class: s.class,
                    Status: s.status || "Pending",
                    TimeIn: s.timeIn || "-"
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 font-bold text-white cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export Attendance CSV
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-slate-800">Pending & Recent Leave Requests ({leaveRequests.length})</h3>
            {leaveRequests.map((lr) => (
              <div key={lr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-900">{lr.name} ({lr.requesterRole})</p>
                    {lr.teacherRecommendation && (
                      <span className="rounded-full bg-brand-50 border border-brand-200 px-2 py-0.5 text-[10px] font-bold text-brand-700">
                        {lr.teacherRecommendation} by Class Teacher
                      </span>
                    )}
                  </div>
                  <p className="text-slate-500">{lr.fromDate} to {lr.toDate} • {lr.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold uppercase">{lr.status}</span>
                  {lr.status === "pending" && (
                    <>
                      <button
                        onClick={async () => {
                          try {
                            await dbPatch(`leaveRequests/${lr.id}`, { status: "approved" });
                            if (lr.requesterRole === "teacher") {
                              const fac = facultyList.find(
                                (f) => f.id === lr.requesterId || f.teacherId === lr.requesterId
                              );
                              if (fac) {
                                const days =
                                  lr.fromDate && lr.toDate
                                    ? Math.max(1, Math.round((new Date(lr.toDate) - new Date(lr.fromDate)) / 86400000) + 1)
                                    : 1;
                                const nextBal = Math.max(0, Number(fac.leaveBalance ?? 12) - days);
                                await dbPatch(`faculty/${fac.id}`, { leaveBalance: nextBal });
                              }
                            }
                            await logSystemActivity({ actorId: "principal", actorName: "Principal", role: "principal", action: "APPROVE_LEAVE", target: lr.name });
                            notify(`Approved leave for ${lr.name}.`);
                          } catch (err) { notify(err.message); }
                        }}
                        className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            await dbPatch(`leaveRequests/${lr.id}`, { status: "rejected" });
                            await logSystemActivity({ actorId: "principal", actorName: "Principal", role: "principal", action: "REJECT_LEAVE", target: lr.name });
                            notify(`Rejected leave for ${lr.name}.`);
                          } catch (err) { notify(err.message); }
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white cursor-pointer"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2">
            <h3 className="font-bold text-slate-800">Today's Student Attendance & Overall Rate ({students.length})</h3>
            <div className="max-h-60 overflow-y-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {students.map((s) => (
                <div key={s.uid || s.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                  <div>
                    <p className="font-bold text-slate-800">{s.name}</p>
                    <p className="text-[11px] text-slate-500">{s.class} • Overall: {s.attendanceRate || "--"}</p>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 border border-slate-200 font-bold text-[10px]">{s.status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === "exams") {
    const resultEntries = [];
    for (const [k1, v1] of Object.entries(examResults || {})) {
      if (!v1 || typeof v1 !== "object") continue;
      for (const [k2, v2] of Object.entries(v1)) {
        if (v2 && typeof v2 === "object" && ("total" in v2 || "theory" in v2 || "marks" in v2)) {
          // Legacy 2-level: examResults/{subject}/{studentId}
          resultEntries.push({
            dbPath: `examResults/${k1}/${k2}`,
            examId: v2.examId || "General",
            subject: v2.subject || k1,
            studentId: k2,
            ...v2
          });
        } else if (v2 && typeof v2 === "object") {
          // New 3-level: examResults/{examId}/{subject}/{studentId}
          for (const [stuId, rec] of Object.entries(v2)) {
            if (rec && typeof rec === "object") {
              resultEntries.push({
                dbPath: `examResults/${k1}/${k2}/${stuId}`,
                examId: k1,
                subject: rec.subject || k2,
                studentId: stuId,
                ...rec
              });
            }
          }
        }
      }
    }

    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-brand-600" />
            Examination Schedule & Result Approval ({exams.length} Exams, {resultEntries.length} Marks Entries)
          </h2>

          {exams.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {exams.map((ex) => (
                <div key={ex.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div>
                    <p className="font-bold text-slate-900">{ex.title} ({ex.classKey})</p>
                    <p className="text-slate-500">{ex.subject} • {ex.date} • Max {ex.maxMarks || 100}</p>
                  </div>
                  <button type="button" onClick={() => dbDelete(`exams/${ex.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          )}

          {resultEntries.length === 0 ? (
            <p className="text-slate-500">No marks submitted by teachers yet.</p>
          ) : (
            <div className="space-y-2">
              {resultEntries.map((r, i) => (
                <div key={r.dbPath || i} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                  <div>
                    <p className="font-bold text-slate-900">{r.studentId} • {r.subject} ({r.examId})</p>
                    <p className="text-slate-500">Total: {r.total}/{r.maxMarks || 100} • Grade: {r.grade} • Avg: {r.classAvg ?? "--"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={Boolean(r.approved)}
                      onClick={async () => {
                        await dbPatch(r.dbPath, { approved: true, published: true });
                        await logSystemActivity({ actorId: "principal", actorName: "Principal", role: "principal", action: "PUBLISH_RESULT", target: `${r.studentId} (${r.subject})` });
                        notify(`Approved & Published ${r.subject} (${r.examId}) result for ${r.studentId}.`);
                      }}
                      className={`rounded-lg px-3 py-1.5 font-bold cursor-pointer ${
                        r.approved ? "bg-emerald-100 text-emerald-800" : "bg-emerald-600 text-white hover:bg-emerald-700"
                      }`}
                    >
                      {r.approved ? "Approved & Published" : "Approve & Publish"}
                    </button>
                    {r.approved && (
                      <button
                        type="button"
                        onClick={async () => {
                          await dbPatch(r.dbPath, { approved: false, published: false });
                          notify(`Unpublished ${r.subject} result for ${r.studentId}.`);
                        }}
                        className="rounded-lg bg-amber-50 px-2.5 py-1.5 font-bold text-amber-800 border border-amber-200 cursor-pointer"
                      >
                        Unpublish
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => dbDelete(r.dbPath)}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 cursor-pointer"
                      title="Delete result entry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === "fees") {
    const invTotal = (f) => Number(f.amount || 0) + Number(f.lateFine || 0);
    const totalIncome = feeInvoices.filter((f) => f.status === "paid").reduce((s, f) => s + invTotal(f), 0);
    const totalExpense = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-slate-500">Collected Income</p><p className="mt-1 text-xl font-bold text-emerald-600">Rs. {totalIncome}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-slate-500">School Expenses</p><p className="mt-1 text-xl font-bold text-rose-600">Rs. {totalExpense}</p></div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-slate-500">Net Balance</p><p className="mt-1 text-xl font-bold text-slate-900">Rs. {totalIncome - totalExpense}</p></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await dbSet(`fees/structures/${normalizeClassKey(feeForm.classKey)}`, feeForm);
              notify(`Fee structure saved for ${feeForm.classKey}.`);
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><CreditCard className="h-4 w-4 text-brand-600" /> Configure Class Fee Structure</h3>
            <select value={feeForm.classKey} onChange={(e) => setFeeForm({ ...feeForm, classKey: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              {ALL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" value={feeForm.tuitionFee} onChange={(e) => setFeeForm({ ...feeForm, tuitionFee: Number(e.target.value) })} placeholder="Tuition Fee" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" value={feeForm.admissionFee} onChange={(e) => setFeeForm({ ...feeForm, admissionFee: Number(e.target.value) })} placeholder="Admission Fee" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" value={feeForm.transportFee} onChange={(e) => setFeeForm({ ...feeForm, transportFee: Number(e.target.value) })} placeholder="Transport Fee" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" value={feeForm.examFee} onChange={(e) => setFeeForm({ ...feeForm, examFee: Number(e.target.value) })} placeholder="Exam Fee" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2 font-bold text-white cursor-pointer">Save Fee Structure</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!invForm.studentId) return;
              const payload = { ...invForm, status: "pending", createdAt: Date.now() };
              await dbPush("fees/invoices", payload);
              await logSystemActivity({ actorId: "principal", actorName: "Principal", role: "principal", action: "CREATE_INVOICE", target: invForm.studentId });
              notify("Invoice generated.");
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5"
          >
            <h3 className="text-sm font-bold text-slate-900">Generate Student Invoice</h3>
            <select required value={invForm.studentId} onChange={(e) => setInvForm({ ...invForm, studentId: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <option value="">Select Specific Student (Required) *</option>
              {students.map((s) => <option key={s.id} value={s.studentId || s.id}>{s.name} ({s.studentId || s.id})</option>)}
            </select>
            <input required value={invForm.title} onChange={(e) => setInvForm({ ...invForm, title: e.target.value })} placeholder="Invoice Title" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" required value={invForm.amount} onChange={(e) => setInvForm({ ...invForm, amount: Number(e.target.value) })} placeholder="Amount" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input type="number" min={0} value={invForm.lateFine} onChange={(e) => setInvForm({ ...invForm, lateFine: Number(e.target.value) })} placeholder="Late Fine" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <input type="date" required value={invForm.dueDate} onChange={(e) => setInvForm({ ...invForm, dueDate: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-slate-900 py-2 font-bold text-white cursor-pointer">Generate Invoice</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const payload = { ...expForm, date: todayKey };
              await dbPush("fees/expenses", payload);
              setExpForm({ title: "", category: "Operations", amount: 5000 });
              notify("Expense recorded.");
            }}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5"
          >
            <h3 className="text-sm font-bold text-slate-900">Record School Expense</h3>
            <input required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder="Expense description" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <input value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} placeholder="Category (e.g. Operations)" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <input type="number" required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="w-full rounded-xl bg-rose-600 py-2 font-bold text-white cursor-pointer">Log Expense</button>
          </form>
        </div>

        {/* Student Payment Verification Requests */}
        {paymentRequests.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/30 p-5 shadow-xs space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Student Fee Payment Verification Requests ({paymentRequests.length})</h3>
            {paymentRequests.map((pr) => (
              <div key={pr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-white p-3">
                <div>
                  <p className="font-bold text-slate-900">{pr.studentName} ({pr.studentId}) — {pr.invoiceTitle}</p>
                  <p className="text-slate-500">Amount: Rs. {pr.amount} • Requested: {pr.date} • Status: {pr.status}</p>
                </div>
                {pr.status === "verification_pending" && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        const receiptNo = `RCPT-${Date.now().toString().slice(-6)}`;
                        await dbPatch(`fees/paymentRequests/${pr.id}`, { status: "verified", receiptNo, verifiedAt: todayKey });
                        if (pr.invoiceId && !String(pr.invoiceId).startsWith("BASE-")) {
                          await dbPatch(`fees/invoices/${pr.invoiceId}`, { status: "paid", paidOn: todayKey, receiptNo });
                        } else {
                          await dbPush("fees/invoices", { studentId: pr.studentId, title: pr.invoiceTitle, amount: pr.amount, status: "paid", paidOn: todayKey, dueDate: pr.date, receiptNo, createdAt: Date.now() });
                        }
                        notify(`Verified fee payment & issued receipt ${receiptNo}.`);
                      }}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Verify & Issue Receipt
                    </button>
                    <button
                      onClick={async () => {
                        await dbPatch(`fees/paymentRequests/${pr.id}`, { status: "rejected" });
                        notify(`Rejected payment claim for ${pr.studentName}.`);
                      }}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Saved Fee Structures & Expenses */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Class Fee Structures ({feeStructures.length})</h3>
            {feeStructures.length === 0 ? <p className="text-slate-500">No class structures configured yet.</p> : feeStructures.map((fs) => (
              <div key={fs.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-bold text-slate-900">{fs.classKey || fs.id}</p>
                  <p className="text-slate-500">Tuition: Rs.{fs.tuitionFee} • Adm: Rs.{fs.admissionFee} • Trans: Rs.{fs.transportFee} • Exam: Rs.{fs.examFee}</p>
                </div>
                <button type="button" onClick={() => dbDelete(`fees/structures/${fs.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
            <h3 className="text-sm font-bold text-slate-900">Recorded School Expenses ({expenses.length})</h3>
            {expenses.length === 0 ? <p className="text-slate-500">No expenses logged yet.</p> : expenses.map((ex) => (
              <div key={ex.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-bold text-slate-900">{ex.title} ({ex.category})</p>
                  <p className="text-slate-500">Rs. {ex.amount} • {ex.date}</p>
                </div>
                <button type="button" onClick={() => dbDelete(`fees/expenses/${ex.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>

        {/* Invoices Management & Receipt Issuance */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Student Invoices & Receipt Verification ({feeInvoices.length})</h3>
          {feeInvoices.length === 0 ? (
            <p className="text-slate-500">No invoices generated yet.</p>
          ) : (
            feeInvoices.map((inv) => (
              <div key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
                <div>
                  <p className="font-bold text-slate-900">{inv.title} ({inv.studentId || "Unassigned"})</p>
                  <p className="text-slate-500">
                    Amount: Rs. {inv.amount}{inv.lateFine ? ` + Rs. ${inv.lateFine} fine` : ""} • Due: {inv.dueDate} • Status: {inv.status}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {inv.status !== "paid" ? (
                    <button
                      onClick={async () => {
                        const receiptNo = `RCPT-${Date.now().toString().slice(-6)}`;
                        await dbPatch(`fees/invoices/${inv.id}`, { status: "paid", paidOn: todayKey, receiptNo });
                        notify(`Marked invoice paid. Receipt ${receiptNo} issued.`);
                      }}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                    >
                      Mark Paid & Issue Receipt
                    </button>
                  ) : (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-700">
                      Paid ({inv.receiptNo || "Verified"})
                    </span>
                  )}
                  <button type="button" onClick={() => dbDelete(`fees/invoices/${inv.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === "timetable") {
    const selectedCk = normalizeClassKey(ttForm.classKey);
    const savedClassTt = timetables?.[selectedCk] || {};
    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ck = normalizeClassKey(ttForm.classKey);
            const existingDay = Array.isArray(timetables?.[ck]?.[ttForm.day]) ? [...timetables[ck][ttForm.day]] : [];
            const nextDay = [...existingDay.filter((p) => Number(p.period) !== Number(ttForm.period)), ttForm].sort((a, b) => a.period - b.period);
            await dbPatch(`timetables/${ck}`, { [ttForm.day]: nextDay });
            notify(`Updated ${ttForm.classKey} ${ttForm.day} Period ${ttForm.period}.`);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs grid grid-cols-2 md:grid-cols-4 gap-3"
        >
          <h2 className="col-span-full text-sm font-bold text-slate-900 flex items-center gap-2"><Clock className="h-4 w-4 text-brand-600" /> School Timetable Builder</h2>
          <select value={ttForm.classKey} onChange={(e) => setTtForm({ ...ttForm, classKey: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            {ALL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={ttForm.day} onChange={(e) => setTtForm({ ...ttForm, day: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input type="number" min={1} max={8} value={ttForm.period} onChange={(e) => setTtForm({ ...ttForm, period: Number(e.target.value) })} placeholder="Period" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input value={ttForm.time} onChange={(e) => setTtForm({ ...ttForm, time: e.target.value })} placeholder="Timing" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <select value={ttForm.subject} onChange={(e) => setTtForm({ ...ttForm, subject: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={ttForm.teacherName} onChange={(e) => setTtForm({ ...ttForm, teacherName: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <option value="">Select Teacher</option>
            {facultyList.map((f) => <option key={f.id} value={f.name || f.fullName}>{f.name || f.fullName}</option>)}
          </select>
          <input value={ttForm.room} onChange={(e) => setTtForm({ ...ttForm, room: e.target.value })} placeholder="Room (e.g. Room 105)" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <button type="submit" className="rounded-xl bg-brand-600 py-2 font-bold text-white cursor-pointer">Save Period</button>
        </form>

        {/* Saved Periods Viewer */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Saved Schedule — {ttForm.classKey}</h3>
          {Object.keys(savedClassTt).length === 0 ? (
            <p className="text-slate-500">No timetable periods saved for {ttForm.classKey} yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(savedClassTt).map(([day, periods]) => (
                <div key={day} className="rounded-xl border border-slate-200 p-3 space-y-1.5">
                  <p className="font-bold text-slate-900">{day}</p>
                  {(Array.isArray(periods) ? periods : []).map((p) => (
                    <div key={p.period} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5">
                      <span>P{p.period} ({p.time}): <strong>{p.subject}</strong> {p.teacherName ? `• ${p.teacherName}` : ""}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const filtered = (Array.isArray(periods) ? periods : []).filter((x) => Number(x.period) !== Number(p.period));
                          await dbPatch(`timetables/${selectedCk}`, { [day]: filtered });
                        }}
                        className="text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Teacher Substitutions (Synced Live to Student Portal) */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await dbPush(`substitutions/${todayKey}`, { ...subForm, classKey: normalizeClassKey(subForm.classKey), createdAt: Date.now() });
            setSubForm({ classKey: subForm.classKey, period: 1, originalTeacher: "", substituteTeacher: "", subject: "Mathematics", reason: "" });
            notify("Teacher substitution published to Student Timetable.");
          }}
          className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs grid grid-cols-2 md:grid-cols-4 gap-3"
        >
          <h3 className="col-span-full text-sm font-bold text-slate-900">Today's Teacher Substitutions ({substitutions.length})</h3>
          <select value={subForm.classKey} onChange={(e) => setSubForm({ ...subForm, classKey: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            {ALL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="number" min={1} max={8} value={subForm.period} onChange={(e) => setSubForm({ ...subForm, period: Number(e.target.value) })} placeholder="Period" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <select value={subForm.subject} onChange={(e) => setSubForm({ ...subForm, subject: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            {ALL_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select required value={subForm.substituteTeacher} onChange={(e) => setSubForm({ ...subForm, substituteTeacher: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <option value="">Substitute Teacher *</option>
            {facultyList.map((f) => <option key={f.id} value={f.name || f.fullName}>{f.name || f.fullName}</option>)}
          </select>
          <input value={subForm.originalTeacher} onChange={(e) => setSubForm({ ...subForm, originalTeacher: e.target.value })} placeholder="Original Teacher" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input value={subForm.reason} onChange={(e) => setSubForm({ ...subForm, reason: e.target.value })} placeholder="Reason" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 col-span-2" />
          <button type="submit" className="rounded-xl bg-amber-600 py-2 font-bold text-white cursor-pointer">Assign Substitute</button>
          {substitutions.length > 0 && (
            <div className="col-span-full space-y-1.5 pt-2 border-t border-slate-100">
              {substitutions.map((s) => (
                <div key={s.id} className="flex justify-between rounded-lg bg-amber-50/60 px-3 py-1.5">
                  <span>{s.classKey} • Period {s.period} ({s.subject}): <strong>{s.substituteTeacher}</strong> {s.originalTeacher ? `(for ${s.originalTeacher})` : ""}</span>
                  <button type="button" onClick={() => dbDelete(`substitutions/${todayKey}/${s.id}`)} className="text-rose-500 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>
    );
  }

  if (activeTab === "infrastructure") {
    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await dbPush("infrastructure", { ...infraForm, updatedAt: todayKey });
            setInfraForm({ name: "", type: "Classroom", status: "Operational", maintenanceNote: "" });
            notify("Infrastructure asset saved.");
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-3"
        >
          <h2 className="col-span-full text-sm font-bold text-slate-900 flex items-center gap-2"><Wrench className="h-4 w-4 text-brand-600" /> Infrastructure, Labs & Maintenance Inventory</h2>
          <input required value={infraForm.name} onChange={(e) => setInfraForm({ ...infraForm, name: e.target.value })} placeholder="Asset / Room name (e.g. Computer Lab)" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <select value={infraForm.type} onChange={(e) => setInfraForm({ ...infraForm, type: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <option value="Classroom">Classroom</option>
            <option value="Science Lab">Science Lab</option>
            <option value="Computer Lab">Computer Lab</option>
            <option value="Sports Equipment">Sports Equipment</option>
          </select>
          <select value={infraForm.status} onChange={(e) => setInfraForm({ ...infraForm, status: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <option value="Operational">Operational</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Under Repair">Under Repair</option>
          </select>
          <input value={infraForm.maintenanceNote} onChange={(e) => setInfraForm({ ...infraForm, maintenanceNote: e.target.value })} placeholder="Maintenance note" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <button type="submit" className="rounded-xl bg-brand-600 py-2 font-bold text-white cursor-pointer">Add Asset</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {infraItems.map((it) => (
            <div key={it.id} className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-bold text-slate-900">{it.name} ({it.type})</p>
                <p className="text-slate-500">{it.status} • {it.maintenanceNote || "No pending repairs"}</p>
              </div>
              <button type="button" onClick={() => dbDelete(`infrastructure/${it.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === "transport") {
    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await dbPush("transport/routes", { ...routeForm, fee: Number(routeForm.fee || 0) });
            setRouteForm({ busNo: "", routeName: "", driver: "", attendant: "", fee: "" });
            notify("Transport route saved.");
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs grid grid-cols-1 md:grid-cols-6 gap-3"
        >
          <h2 className="col-span-full text-sm font-bold text-slate-900 flex items-center gap-2"><Bus className="h-4 w-4 text-brand-600" /> School Buses, Routes & Drivers</h2>
          <input required value={routeForm.busNo} onChange={(e) => setRouteForm({ ...routeForm, busNo: e.target.value })} placeholder="Bus No." className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input required value={routeForm.routeName} onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })} placeholder="Route Name" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input required value={routeForm.driver} onChange={(e) => setRouteForm({ ...routeForm, driver: e.target.value })} placeholder="Driver Name" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input value={routeForm.attendant} onChange={(e) => setRouteForm({ ...routeForm, attendant: e.target.value })} placeholder="Attendant Name" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input type="number" value={routeForm.fee} onChange={(e) => setRouteForm({ ...routeForm, fee: e.target.value })} placeholder="Monthly Fee" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <button type="submit" className="rounded-xl bg-brand-600 py-2 font-bold text-white cursor-pointer">Add Route</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {transportRoutes.map((r) => (
            <div key={r.id} className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-bold text-slate-900">{r.busNo} • {r.routeName}</p>
                <p className="text-slate-500">Driver: {r.driver}{r.attendant ? ` • Attendant: ${r.attendant}` : ""} • Fee: Rs. {r.fee || 0}/mo</p>
              </div>
              <button type="button" onClick={() => dbDelete(`transport/routes/${r.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === "discipline") {
    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await dbPush("discipline", { ...discForm, date: todayKey });
            setDiscForm({ studentId: "", studentName: "", incident: "", action: "Warning", counsellingNote: "" });
            notify("Disciplinary & welfare record saved.");
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs grid grid-cols-1 md:grid-cols-5 gap-3"
        >
          <h2 className="col-span-full text-sm font-bold text-slate-900 flex items-center gap-2"><ShieldAlert className="h-4 w-4 text-amber-600" /> Discipline & Student Welfare Records</h2>
          <select
            value={discForm.studentId}
            onChange={(e) => {
              const sid = e.target.value;
              const stu = students.find((s) => (s.studentId || s.id) === sid);
              setDiscForm({ ...discForm, studentId: sid, studentName: stu?.name || discForm.studentName });
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
          >
            <option value="">Select Student (or type below)</option>
            {students.map((s) => <option key={s.id} value={s.studentId || s.id}>{s.name} ({s.class})</option>)}
          </select>
          <input required value={discForm.studentName} onChange={(e) => setDiscForm({ ...discForm, studentName: e.target.value })} placeholder="Student Name *" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <select value={discForm.action} onChange={(e) => setDiscForm({ ...discForm, action: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <option value="Warning">Warning</option>
            <option value="Parent Meeting">Parent Meeting</option>
            <option value="Counselling">Counselling</option>
            <option value="Suspension">Suspension</option>
          </select>
          <input required value={discForm.incident} onChange={(e) => setDiscForm({ ...discForm, incident: e.target.value })} placeholder="Incident / Observation *" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          <input value={discForm.counsellingNote} onChange={(e) => setDiscForm({ ...discForm, counsellingNote: e.target.value })} placeholder="Restricted counselling note" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 md:col-span-4" />
          <button type="submit" className="rounded-xl bg-slate-900 py-2 font-bold text-white cursor-pointer">Log Record</button>
        </form>
        <div className="space-y-2">
          {disciplineList.map((d) => (
            <div key={d.id} className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-4">
              <div>
                <p className="font-bold text-slate-900">{d.studentName} • {d.action} ({d.date})</p>
                <p className="text-slate-600">{d.incident}</p>
                {d.counsellingNote && <p className="text-[11px] text-amber-800 mt-1">Counselling Note: {d.counsellingNote}</p>}
              </div>
              <button type="button" onClick={() => dbDelete(`discipline/${d.id}`)} className="text-rose-500 hover:bg-rose-50 p-1 rounded cursor-pointer"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === "reports") {
    return (
      <div className="space-y-5 text-xs">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2"><BarChart3 className="h-5 w-5 text-brand-600" /> Principal Reports & Analytics</h2>
              <p className="text-slate-500">Export school-wide enrollment, attendance, faculty & financial reports to CSV or Print/PDF.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => exportToCsv(`students_enrollment_${todayKey}.csv`, students)} className="rounded-xl bg-brand-600 px-3.5 py-2 font-bold text-white cursor-pointer">Export Students CSV</button>
              <button onClick={() => exportToCsv(`faculty_roster_${todayKey}.csv`, facultyList)} className="rounded-xl bg-slate-900 px-3.5 py-2 font-bold text-white cursor-pointer">Export Faculty CSV</button>
              <button onClick={() => window.print()} className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-bold text-slate-700 cursor-pointer">Print / Save PDF</button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
          <h3 className="text-sm font-bold text-slate-900">Faculty Daily Teaching Reports ({teachingReports.length})</h3>
          {teachingReports.length === 0 ? <p className="text-slate-500">No daily teaching reports submitted yet.</p> : teachingReports.map((r) => (
            <div key={r.id} className="rounded-xl border border-slate-200 p-3">
              <p className="font-bold text-slate-900">{r.teacher} ({r.classKey}) • {r.date}</p>
              <p className="text-slate-600">{r.report}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeTab === "admin") {
    return (
      <div className="space-y-5 text-xs">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        {renderSystemAdminSection()}
      </div>
    );
  }

  if (activeTab === "notices") {
    return (
      <div className="space-y-5 text-xs mt-6">
        {banner && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 font-semibold text-emerald-800">{banner}</div>}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 font-heading">
            Principal Office Messages ({principalMsgs.length})
          </h2>
          {replyTarget.threadId && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!replyTarget.text.trim()) return;
                await dbPush(`messages/${replyTarget.threadId}`, {
                  senderId: "principal",
                  senderName: "Principal Office",
                  senderRole: "principal",
                  recipient: replyTarget.name,
                  recipientId: replyTarget.threadId,
                  category: "Principal Reply",
                  text: replyTarget.text.trim(),
                  date: todayKey,
                  timestamp: Date.now()
                });
                notify(`Reply sent to ${replyTarget.name}.`);
                setReplyTarget({ threadId: "", name: "", text: "" });
              }}
              className="flex flex-wrap gap-2 rounded-xl border border-brand-200 bg-brand-50/40 p-3"
            >
              <input
                required
                value={replyTarget.text}
                onChange={(e) => setReplyTarget({ ...replyTarget, text: e.target.value })}
                placeholder={`Reply to ${replyTarget.name}...`}
                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5"
              />
              <button type="submit" className="rounded-lg bg-brand-500 px-4 py-1.5 font-bold text-white cursor-pointer">
                Send Reply
              </button>
              <button type="button" onClick={() => setReplyTarget({ threadId: "", name: "", text: "" })} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-600 cursor-pointer">
                Cancel
              </button>
            </form>
          )}
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {principalMsgs.length === 0 ? (
              <p className="text-slate-500">No messages received yet.</p>
            ) : (
              principalMsgs.map((m) => (
                <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">
                      {m.senderName} ({m.studentClass || m.senderRole}) • {m.date}
                    </p>
                    <p className="mt-1 text-slate-700">{m.text}</p>
                  </div>
                  {(m.replyThreadId || m.senderId) && (
                    <button
                      type="button"
                      onClick={() =>
                        setReplyTarget({
                          threadId: m.replyThreadId || m.senderId,
                          name: m.senderName || "User",
                          text: ""
                        })
                      }
                      className="rounded-lg bg-brand-50 px-3 py-1 font-bold text-brand-700 hover:bg-brand-100 cursor-pointer shrink-0"
                    >
                      Reply
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* School Events & Student Activities / Certificates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await dbPush("events", { ...eventForm, createdAt: Date.now() });
              setEventForm({ title: "", category: "Sports", date: todayKey, venue: "" });
              notify("School event published to Student Activities portal.");
            }}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Calendar className="h-4 w-4 text-brand-600" /> School Events Manager ({eventsList.length})</h3>
            <div className="grid grid-cols-2 gap-2">
              <input required value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} placeholder="Event Title" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <select value={eventForm.category} onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                <option value="Sports">Sports</option>
                <option value="Cultural">Cultural</option>
                <option value="Club">Club</option>
                <option value="Competition">Competition</option>
              </select>
              <input type="date" value={eventForm.date} onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
              <input value={eventForm.venue} onChange={(e) => setEventForm({ ...eventForm, venue: e.target.value })} placeholder="Venue (e.g. Ground)" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-brand-600 py-2 font-bold text-white cursor-pointer">Publish Event</button>
            <div className="space-y-1.5 max-h-44 overflow-y-auto pt-2 border-t border-slate-100">
              {eventsList.map((ev) => (
                <div key={ev.id} className="flex justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                  <span><strong>{ev.title}</strong> ({ev.category}) • {ev.date}</span>
                  <button type="button" onClick={() => dbDelete(`events/${ev.id}`)} className="text-rose-500 cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-2">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><Award className="h-4 w-4 text-emerald-600" /> Student Activity Registrations & Certificates ({activitiesList.length})</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {activitiesList.length === 0 ? <p className="text-slate-500">No student activity registrations yet.</p> : activitiesList.map((act) => (
                <div key={act.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5">
                  <div>
                    <p className="font-bold text-slate-900">{act.studentName} ({act.studentId}) — {act.eventTitle}</p>
                    <p className="text-slate-500">{act.category} • {act.status} {act.award ? `• Award: ${act.award}` : ""}</p>
                  </div>
                  {!act.award && (
                    <button
                      type="button"
                      onClick={() => dbPatch(`activities/${act.id}`, { status: "Participated & Certified", award: "Participation Certificate" })}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white cursor-pointer"
                    >
                      Issue Certificate
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
