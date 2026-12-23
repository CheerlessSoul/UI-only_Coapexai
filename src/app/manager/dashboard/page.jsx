"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";
import SelfieAttendanceModal from "@/components/shared/SelfieAttendanceModal";
import { useAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import {
  dbGet,
  dbPatch,
  dbPush,
  dbSet,
  flattenStudents,
  getIstTodayKey,
  getSchoolIdCode,
  objectToList,
  SCHOOL_ID,
  SCHOOL_NAME,
  SCHOOL_SESSION
} from "@/lib/erpDb";
import {
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  GraduationCap,
  KeyRound,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  Send,
  Timer,
  User,
  UserCheck
} from "lucide-react";

const VALID_MANAGER_TABS = ["home", "tasks", "messages", "schools", "profile"];

function ManagerTabSync({ onTab }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  useEffect(() => {
    if (tabParam && VALID_MANAGER_TABS.includes(tabParam)) {
      onTab(tabParam);
    }
  }, [tabParam, onTab]);
  return null;
}

function formatRemaining(dueAt, nowMs) {
  if (!dueAt) return { label: "No timer", overdue: false };
  const diff = Number(dueAt) - nowMs;
  const abs = Math.abs(diff);
  const mins = Math.floor(abs / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  const remH = hrs % 24;
  const remM = mins % 60;
  const text = days > 0 ? `${days}d ${remH}h` : hrs > 0 ? `${hrs}h ${remM}m` : `${Math.max(1, remM)}m`;
  if (diff < 0) return { label: `Overdue by ${text}`, overdue: true };
  return { label: `${text} left`, overdue: false };
}

export default function AdminManagerDashboard() {
  const { profile, updateProfileLocal } = useAuth();
  const todayKey = getIstTodayKey();
  const myEmpId = String(profile?.employeeId || profile?.uid || "EMP");

  const [activeTab, setActiveTab] = useState("home");
  const [banner, setBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [nowMs, setNowMs] = useState(Date.now());

  // Live RTDB Data
  const [employeesList, setEmployeesList] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [directMsgsMap, setDirectMsgsMap] = useState({});
  const [attendanceMap, setAttendanceMap] = useState({});
  const [schoolsMap, setSchoolsMap] = useState({});
  const [configsMap, setConfigsMap] = useState({});
  const [allStudents, setAllStudents] = useState([]);
  const [allFaculty, setAllFaculty] = useState([]);

  // Attendance button & selfie modal state
  const [markingAtt, setMarkingAtt] = useState(false);
  const [selfieModalOpen, setSelfieModalOpen] = useState(false);

  // Tasks state
  const [taskFilter, setTaskFilter] = useState("pending");

  // 1-on-1 Messages state (Admin ↔ Master Admin AND Admin ↔ Admin)
  const [selectedPeerId, setSelectedPeerId] = useState("");
  const [chatText, setChatText] = useState("");
  const [chatPriority, setChatPriority] = useState("Normal");
  const [sendingMsg, setSendingMsg] = useState(false);

  // Schools drill-down state
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [schoolViewMode, setSchoolViewMode] = useState("students");
  const [memberSearch, setMemberSearch] = useState("");

  // Profile state
  const [selfForm, setSelfForm] = useState({
    name: "",
    email: "",
    phone: "",
    designation: "",
    department: "",
    city: "",
    photoURL: ""
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    const unsubs = [
      onValue(ref(database, "employees"), (snap) => setEmployeesList(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "employeeTasks"), (snap) => {
        setTasks(objectToList(snap.exists() ? snap.val() : null).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
      }),
      onValue(ref(database, "directMessages"), (snap) => setDirectMsgsMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "employeeAttendance"), (snap) => setAttendanceMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "schools"), (snap) => setSchoolsMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "schoolConfig"), (snap) => setConfigsMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "students"), (snap) => setAllStudents(flattenStudents(snap.exists() ? snap.val() : {}))),
      onValue(ref(database, "faculty"), (snap) => setAllFaculty(objectToList(snap.exists() ? snap.val() : null)))
    ];
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => {
      unsubs.forEach((fn) => fn());
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (profile) {
      setSelfForm({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        designation: profile.designation || "Admin / Manager",
        department: profile.department || "Company Operations",
        city: profile.city || "",
        photoURL: profile.photoURL || ""
      });
    }
  }, [profile]);

  const notify = (msg) => {
    setErrorMsg("");
    setBanner(msg);
    setTimeout(() => setBanner(""), 4500);
  };

  const showError = (msg) => {
    setBanner("");
    setErrorMsg(msg);
  };

  const handleTabSwitch = useCallback((tab) => {
    setSelectedSchool(null);
    setActiveTab(tab);
  }, []);

  // My Attendance Records
  const myTodayAttendance = attendanceMap?.[todayKey]?.[myEmpId] || null;
  const myAttendanceHistory = useMemo(() => {
    const list = [];
    for (const [dateKey, dayObj] of Object.entries(attendanceMap || {})) {
      if (dayObj?.[myEmpId]?.status === "Present") {
        list.push({ dateKey, ...dayObj[myEmpId] });
      }
    }
    return list.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [attendanceMap, myEmpId]);

  const handleMarkPresentWithSelfie = async (selfieDataUrl) => {
    if (!selfieDataUrl) {
      showError("Selfie is required to mark attendance.");
      return;
    }
    setMarkingAtt(true);
    try {
      const nowTs = Date.now();
      const timeStr = new Date(nowTs).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit"
      });
      const payload = {
        empId: myEmpId,
        name: profile?.name || "Admin",
        area: profile?.city || "HQ",
        status: "Present",
        timeIn: timeStr,
        dateKey: todayKey,
        timestamp: nowTs,
        selfieDataUrl
      };
      await dbSet(`employeeAttendance/${todayKey}/${myEmpId}`, payload);
      await dbPush("masterNotifications", {
        type: "attendance_selfie",
        ...payload,
        read: false
      });
      setSelfieModalOpen(false);
      notify(`Attendance marked Present with selfie at ${timeStr}. Master Admin notified.`);
    } catch (err) {
      showError(err.message);
    } finally {
      setMarkingAtt(false);
    }
  };

  // My Personal Tasks & Performance
  const myTasks = useMemo(() => {
    return tasks
      .filter((t) => t.assigneeId === "ALL" || t.assigneeId === myEmpId)
      .map((t) => {
        const isDone = t.status === "completed" || Boolean(t.completedBy?.[myEmpId]);
        const doneAt = t.completedBy?.[myEmpId]?.at || t.completedAt || null;
        const isPastDue = Boolean(t.dueAt) && nowMs > Number(t.dueAt);
        const wasLate = isDone && Boolean(t.dueAt) && doneAt && Number(doneAt) > Number(t.dueAt);
        const isUrgent = String(t.priority || "Normal").toLowerCase() === "urgent";
        return {
          ...t,
          isDone,
          isOverdue: !isDone && isPastDue,
          wasLate,
          isUrgent
        };
      });
  }, [tasks, myEmpId, nowMs]);

  const myStats = useMemo(() => {
    const pending = myTasks.filter((t) => !t.isDone).length;
    const completed = myTasks.filter((t) => t.isDone).length;
    const urgentPending = myTasks.filter((t) => !t.isDone && t.isUrgent).length;
    const urgentOverdue = myTasks.filter((t) => t.isOverdue && t.isUrgent).length;
    const normalLate = myTasks.filter((t) => (t.isOverdue && !t.isUrgent) || t.wasLate).length;
    const score = myTasks.length === 0 ? 100 : Math.max(0, 100 - urgentOverdue * 15 - normalLate * 5);
    return { pending, completed, urgentPending, urgentOverdue, score };
  }, [myTasks]);

  const filteredMyTasks = useMemo(() => {
    return myTasks.filter((t) => {
      if (taskFilter === "pending") return !t.isDone;
      if (taskFilter === "urgent") return t.isUrgent;
      if (taskFilter === "overdue") return t.isOverdue;
      if (taskFilter === "completed") return t.isDone;
      return true;
    });
  }, [myTasks, taskFilter]);

  const handleCompleteTask = async (task) => {
    try {
      const doneAt = Date.now();
      if (task.assigneeId === "ALL") {
        await dbPatch(`employeeTasks/${task.id}/completedBy/${myEmpId}`, {
          at: doneAt,
          by: profile?.name || myEmpId
        });
      } else {
        await dbPatch(`employeeTasks/${task.id}`, {
          status: "completed",
          completedAt: doneAt,
          completedByName: profile?.name || myEmpId
        });
      }
      notify(`Completed task "${task.title}".`);
    } catch (err) {
      showError(err.message);
    }
  };

  // 1-on-1 People Directory (Master Admin + All Other Admins/Employees)
  const chatPeers = useMemo(() => {
    const peers = [];
    const seen = new Set();
    for (const e of employeesList) {
      const r = String(e.role || "").toLowerCase();
      if (r !== "master" && r !== "employee") continue;
      const eid = String(e.employeeId || e.id);
      if (eid === myEmpId || seen.has(eid)) continue;
      seen.add(eid);
      peers.push({
        id: eid,
        name: e.fullName || e.name || eid,
        roleLabel: r === "master" ? "Master Admin" : "Admin",
        area: e.city || "HQ",
        designation: e.designation || ""
      });
    }
    // Always ensure Master Admin (OWN-MASTER / demo master) is reachable if not already in employees
    if (!peers.some((p) => p.roleLabel === "Master Admin")) {
      peers.unshift({
        id: "demo-master-uid",
        name: "Master Admin (Owner)",
        roleLabel: "Master Admin",
        area: "HQ",
        designation: "Company Owner"
      });
    }
    return peers;
  }, [employeesList, myEmpId]);

  useEffect(() => {
    if (!selectedPeerId && chatPeers.length > 0) {
      setSelectedPeerId(chatPeers[0].id);
    }
  }, [chatPeers, selectedPeerId]);

  const selectedPeer = chatPeers.find((p) => p.id === selectedPeerId) || null;
  const activeThreadKey = selectedPeerId ? [myEmpId, selectedPeerId].sort().join("__") : "";
  const activeThreadMessages = useMemo(() => {
    if (!activeThreadKey) return [];
    return objectToList(directMsgsMap?.[activeThreadKey] || null).sort(
      (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
    );
  }, [directMsgsMap, activeThreadKey]);

  const handleSendDirectMessage = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !selectedPeerId || !activeThreadKey) return;
    setSendingMsg(true);
    try {
      await dbPush(`directMessages/${activeThreadKey}`, {
        senderId: myEmpId,
        senderName: profile?.name || "Admin",
        senderRole: "employee",
        recipientId: selectedPeerId,
        priority: chatPriority,
        text: chatText.trim(),
        timestamp: Date.now(),
        dateLabel: new Date().toLocaleString("en-IN", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit"
        })
      });
      setChatText("");
      setChatPriority("Normal");
    } catch (err) {
      showError(err.message);
    } finally {
      setSendingMsg(false);
    }
  };

  // Schools List
  const schools = useMemo(() => {
    const merged = { ...(schoolsMap || {}) };
    for (const [sid, cfg] of Object.entries(configsMap || {})) {
      if (!merged[sid] && cfg && typeof cfg === "object" && cfg.name) {
        merged[sid] = {
          id: sid,
          schoolId: sid,
          schoolCode: cfg.schoolCode || getSchoolIdCode(cfg.name),
          name: cfg.name,
          city: cfg.city || "",
          board: cfg.board || "CBSE",
          session: cfg.session || SCHOOL_SESSION
        };
      }
    }
    if (!merged[SCHOOL_ID] && (allStudents.length > 0 || allFaculty.length > 0)) {
      merged[SCHOOL_ID] = {
        id: SCHOOL_ID,
        schoolId: SCHOOL_ID,
        schoolCode: getSchoolIdCode(SCHOOL_NAME),
        name: SCHOOL_NAME,
        city: "",
        board: "CBSE"
      };
    }
    return Object.entries(merged).map(([key, val]) => ({
      id: key,
      schoolId: val.schoolId || key,
      ...val
    }));
  }, [schoolsMap, configsMap, allStudents.length, allFaculty.length]);

  const hideSidebar = activeTab === "schools" && Boolean(selectedSchool);

  const selectedSchoolStudents = useMemo(() => {
    if (!selectedSchool) return [];
    const sid = selectedSchool.schoolId || selectedSchool.id;
    const q = memberSearch.toLowerCase().trim();
    return allStudents
      .filter((s) => (s.schoolId || SCHOOL_ID) === sid)
      .filter((s) => !q || String(s.fullName || s.name || "").toLowerCase().includes(q) || String(s.class || "").toLowerCase().includes(q) || String(s.studentId || s.uid || "").toLowerCase().includes(q));
  }, [selectedSchool, allStudents, memberSearch]);

  const selectedSchoolTeachers = useMemo(() => {
    if (!selectedSchool) return [];
    const sid = selectedSchool.schoolId || selectedSchool.id;
    const q = memberSearch.toLowerCase().trim();
    return allFaculty
      .filter((f) => (f.schoolId || SCHOOL_ID) === sid)
      .filter((f) => !q || String(f.fullName || f.name || "").toLowerCase().includes(q) || String(f.teacherId || f.id || "").toLowerCase().includes(q));
  }, [selectedSchool, allFaculty, memberSearch]);

  // Profile handlers
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(256 / img.width, 256 / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        setSelfForm((prev) => ({ ...prev, photoURL: canvas.toDataURL("image/jpeg", 0.82) }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveSelfProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await dbPatch(`employees/${myEmpId}`, {
        id: myEmpId,
        employeeId: myEmpId,
        name: selfForm.name.trim(),
        fullName: selfForm.name.trim(),
        email: selfForm.email.trim(),
        phone: selfForm.phone.trim(),
        designation: selfForm.designation.trim(),
        department: selfForm.department.trim(),
        city: selfForm.city.trim(),
        photoURL: selfForm.photoURL.trim(),
        role: "employee",
        updatedAt: Date.now()
      });
      updateProfileLocal({ ...selfForm });
      notify("Profile saved.");
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!pwForm.next || pwForm.next.length < 4) return showError("Password must be at least 4 characters.");
    if (pwForm.next !== pwForm.confirm) return showError("Passwords do not match.");
    setSavingPw(true);
    try {
      const existing = await dbGet(`employees/${myEmpId}`);
      if (existing?.password && pwForm.current !== existing.password) {
        throw new Error("Current password is incorrect.");
      }
      await dbPatch(`employees/${myEmpId}`, { password: pwForm.next });
      setPwForm({ current: "", next: "", confirm: "" });
      notify("Password updated successfully.");
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <PortalLayout
      requiredRoles={["employee"]}
      sectionName="Admin / Manager Workspace"
      activeTab={activeTab}
      onTabChange={handleTabSwitch}
      hideSidebar={hideSidebar}
    >
      <Suspense fallback={null}>
        <ManagerTabSync onTab={setActiveTab} />
      </Suspense>

      {banner && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {banner}
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* =====================================================================
          TAB 1: HOME (Self Attendance Mark Present + Personal Stats)
         ===================================================================== */}
      {activeTab === "home" && (
        <div className="space-y-5 text-xs">
          <div className="rounded-2xl border border-[#DCE8FF] bg-gradient-to-r from-white via-white to-[#EEF4FF] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-[#071430] font-heading">
                Welcome, {profile?.name}
              </h1>
              <p className="text-slate-500 mt-0.5 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#0156FF]" />
                <span>{profile?.city || "HQ"} • ID: <strong className="font-mono">{myEmpId}</strong></span>
              </p>
            </div>

            {/* SELF-ATTENDANCE PRESENT BUTTON (SELFIE REQUIRED) */}
            <div className="flex items-center gap-3">
              {myTodayAttendance?.status === "Present" ? (
                <div className="inline-flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-bold text-emerald-800">
                  {myTodayAttendance.selfieDataUrl && (
                    <img
                      src={myTodayAttendance.selfieDataUrl}
                      alt="Attendance selfie"
                      className="h-9 w-9 rounded-lg object-cover border border-emerald-300"
                    />
                  )}
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <span>Marked Present ({myTodayAttendance.timeIn || "Today"})</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={markingAtt}
                  onClick={() => setSelfieModalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  <Camera className="h-5 w-5" />
                  <span>Mark Present (Take Selfie)</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-slate-500 font-semibold">My Pending Tasks</p>
              <p className="mt-1 text-2xl font-bold text-[#0156FF] font-heading">{myStats.pending}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-slate-500 font-semibold">Urgent Pending</p>
              <p className="mt-1 text-2xl font-bold text-rose-600 font-heading">{myStats.urgentPending}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-slate-500 font-semibold">My Performance</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600 font-heading">{myStats.score}%</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-slate-500 font-semibold">Days Present</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 font-heading">{myAttendanceHistory.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900 font-heading">Recent Attendance Log</h2>
              {myAttendanceHistory.length === 0 ? (
                <p className="text-slate-500">Click <strong>Mark Present</strong> above to record today's attendance.</p>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {myAttendanceHistory.slice(0, 10).map((att) => (
                    <div key={att.dateKey} className="flex items-center justify-between rounded-xl bg-emerald-50/60 border border-emerald-200 px-3.5 py-2">
                      <span className="font-bold text-slate-900">{att.dateKey}</span>
                      <span className="font-semibold text-emerald-700">Present • {att.timeIn || "Logged"}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900 font-heading">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab("tasks")}
                  className="rounded-xl border border-[#DCE8FF] bg-[#EEF4FF] p-4 text-left font-bold text-[#0156FF] hover:bg-blue-100 cursor-pointer"
                >
                  <ClipboardList className="h-5 w-5 mb-2" />
                  My Tasks ({myStats.pending})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("messages")}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left font-bold text-slate-800 hover:border-[#0156FF] cursor-pointer"
                >
                  <MessageSquare className="h-5 w-5 mb-2 text-[#0156FF]" />
                  1-on-1 Messages
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: MY TASKS (Distinct Personal Checklist — NO Assign Form / Chart)
         ===================================================================== */}
      {activeTab === "tasks" && (
        <div className="space-y-5 text-xs">
          <div className="rounded-2xl border border-[#DCE8FF] bg-white p-5 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#071430] font-heading flex items-center gap-2">
                <Timer className="h-5 w-5 text-[#0156FF]" />
                My Task Checklist
              </h1>
              <p className="text-slate-500 mt-0.5">Complete tasks before the countdown ends to keep your score high.</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["pending", "urgent", "overdue", "completed", "all"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTaskFilter(f)}
                  className={`rounded-lg px-3 py-1.5 font-bold capitalize cursor-pointer ${
                    taskFilter === f ? "bg-[#0156FF] text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredMyTasks.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                No tasks in this category right now.
              </div>
            ) : (
              filteredMyTasks.map((t) => {
                const rem = formatRemaining(t.dueAt, nowMs);
                return (
                  <div
                    key={t.id}
                    className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      t.isDone
                        ? "border-emerald-200 bg-emerald-50/40"
                        : t.isOverdue && t.isUrgent
                        ? "border-rose-300 bg-rose-50/60"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${t.isUrgent ? "bg-rose-600 text-white" : "bg-[#EEF4FF] text-[#0156FF]"}`}>
                          {t.priority}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{t.title}</h3>
                      </div>
                      {t.description && <p className="text-slate-600">{t.description}</p>}
                      <p className={`inline-flex items-center gap-1 font-semibold ${rem.overdue && !t.isDone ? "text-rose-700" : "text-slate-500"}`}>
                        <Clock className="h-3.5 w-3.5" />
                        {t.isDone ? "Completed" : rem.label}
                      </p>
                    </div>
                    <div>
                      {!t.isDone ? (
                        <button
                          type="button"
                          onClick={() => handleCompleteTask(t)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" /> Mark Completed
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3.5 py-2 font-bold text-emerald-800">
                          <CheckCircle2 className="h-4 w-4" /> Done
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: 1-ON-1 MESSAGES (Admin ↔ Master Admin & Admin ↔ Admin)
         ===================================================================== */}
      {activeTab === "messages" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-4 space-y-2 h-fit">
            <h2 className="text-sm font-bold text-slate-900 font-heading mb-2">1-on-1 People ({chatPeers.length})</h2>
            <div className="space-y-1.5 max-h-[460px] overflow-y-auto">
              {chatPeers.map((peer) => {
                const tk = [myEmpId, peer.id].sort().join("__");
                const count = objectToList(directMsgsMap?.[tk] || null).length;
                const active = peer.id === selectedPeerId;
                return (
                  <button
                    key={peer.id}
                    type="button"
                    onClick={() => setSelectedPeerId(peer.id)}
                    className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
                      active ? "border-[#0156FF] bg-[#EEF4FF]" : "border-slate-200 bg-white hover:border-[#0156FF]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{peer.name}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${peer.roleLabel === "Master Admin" ? "bg-slate-900 text-white" : "bg-blue-100 text-[#0156FF]"}`}>
                        {peer.roleLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {peer.area} • {count} msg(s)
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between min-h-[420px] space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900 font-heading">
                Chat with {selectedPeer?.name || "Select Person"}
              </h2>
              {selectedPeer && (
                <p className="text-[11px] text-slate-500">{selectedPeer.roleLabel} • {selectedPeer.area}</p>
              )}
            </div>

            <div className="flex-1 max-h-80 overflow-y-auto space-y-2 rounded-xl bg-slate-50 p-3 border border-slate-200">
              {activeThreadMessages.length === 0 ? (
                <p className="text-center text-slate-400 py-8">No messages yet. Start a 1-on-1 conversation below.</p>
              ) : (
                activeThreadMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-2.5 border ${
                      String(m.priority || "").toLowerCase() === "urgent"
                        ? "border-rose-300 bg-rose-50"
                        : m.senderId === myEmpId
                        ? "border-[#DCE8FF] bg-white ml-8"
                        : "border-slate-200 bg-white mr-8"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <span>{m.senderName}</span>
                      <div className="flex items-center gap-1.5">
                        {String(m.priority || "").toLowerCase() === "urgent" && (
                          <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] text-white">URGENT</span>
                        )}
                        <span className="text-[10px] font-normal text-slate-400">{m.dateLabel}</span>
                      </div>
                    </div>
                    <p className="mt-1 text-slate-700">{m.text}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendDirectMessage} className="flex flex-wrap gap-2">
              <select
                value={chatPriority}
                onChange={(e) => setChatPriority(e.target.value)}
                className={`rounded-xl border px-3 py-2 font-bold ${chatPriority === "Urgent" ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200 bg-slate-50"}`}
              >
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
              </select>
              <input
                required
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Type message..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
              <button type="submit" disabled={sendingMsg} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0156FF] px-4 py-2 font-bold text-white cursor-pointer">
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: SCHOOLS (Drill-Down without Sidebar + Back Top-Left)
         ===================================================================== */}
      {activeTab === "schools" && !selectedSchool && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {schools.map((sch) => (
            <button
              key={sch.schoolId}
              type="button"
              onClick={() => {
                setSelectedSchool(sch);
                setSchoolViewMode("students");
                setMemberSearch("");
              }}
              className="text-left rounded-2xl border border-slate-200 bg-white p-5 hover:border-[#0156FF] cursor-pointer space-y-2"
            >
              <div className="flex items-center justify-between">
                <Building2 className="h-6 w-6 text-[#0156FF]" />
                <span className="font-mono text-[11px] font-bold bg-slate-100 px-2 py-0.5 rounded">{sch.schoolId}</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{sch.name}</h3>
              <p className="text-slate-500">{sch.city || sch.board || "Registered Campus"}</p>
            </button>
          ))}
        </div>
      )}

      {activeTab === "schools" && selectedSchool && (
        <div className="space-y-4 text-xs">
          <button
            type="button"
            onClick={() => setSelectedSchool(null)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 font-bold text-slate-800 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#0156FF]" /> Back to Schools
          </button>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSchoolViewMode("students")}
              className={`rounded-2xl border p-4 font-bold cursor-pointer ${schoolViewMode === "students" ? "bg-[#0156FF] text-white" : "bg-white text-slate-900"}`}
            >
              <GraduationCap className="h-5 w-5 inline mr-2" /> Show Students ({selectedSchoolStudents.length})
            </button>
            <button
              type="button"
              onClick={() => setSchoolViewMode("teachers")}
              className={`rounded-2xl border p-4 font-bold cursor-pointer ${schoolViewMode === "teachers" ? "bg-[#0156FF] text-white" : "bg-white text-slate-900"}`}
            >
              <UserCheck className="h-5 w-5 inline mr-2" /> Show Teachers ({selectedSchoolTeachers.length})
            </button>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input value={memberSearch} onChange={(e) => setMemberSearch(e.target.value)} placeholder="Search..." className="w-full rounded-xl border border-slate-200 py-1.5 pl-8 pr-3" />
            </div>
            <div className="divide-y divide-slate-100">
              {(schoolViewMode === "students" ? selectedSchoolStudents : selectedSchoolTeachers).map((row) => (
                <div key={row.uid || row.id} className="flex justify-between py-2.5">
                  <div>
                    <p className="font-bold text-slate-900">{row.fullName || row.name}</p>
                    <p className="text-slate-500">{schoolViewMode === "students" ? row.class : row.assignedClass || row.role}</p>
                  </div>
                  <span className="font-mono font-bold text-[#0156FF]">{row.studentId || row.teacherId || row.id}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: PROFILE
         ===================================================================== */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <form onSubmit={handleSaveSelfProfile} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-16 rounded-xl bg-[#EEF4FF] overflow-hidden flex items-center justify-center font-bold text-[#0156FF]">
                {selfForm.photoURL ? <img src={selfForm.photoURL} alt={selfForm.name} className="h-full w-full object-cover" /> : (selfForm.name || "A").charAt(0)}
                <label className="absolute bottom-0 right-0 bg-white rounded p-1 shadow cursor-pointer">
                  <Camera className="h-3 w-3 text-[#0156FF]" />
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><User className="h-4 w-4 text-[#0156FF]" /> My Profile</h2>
                <p className="font-mono text-slate-500">{myEmpId}</p>
              </div>
            </div>
            <input required value={selfForm.name} onChange={(e) => setSelfForm({ ...selfForm, name: e.target.value })} placeholder="Full Name" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input value={selfForm.email} onChange={(e) => setSelfForm({ ...selfForm, email: e.target.value })} placeholder="Email" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input value={selfForm.phone} onChange={(e) => setSelfForm({ ...selfForm, phone: e.target.value })} placeholder="Phone" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input value={selfForm.city} onChange={(e) => setSelfForm({ ...selfForm, city: e.target.value })} placeholder="Area / City" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <button type="submit" disabled={savingProfile} className="rounded-xl bg-[#0156FF] px-5 py-2 font-bold text-white cursor-pointer">
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>

          <form onSubmit={handleChangePassword} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5"><KeyRound className="h-4 w-4 text-[#0156FF]" /> Change Password</h2>
            <input type="password" value={pwForm.current} onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })} placeholder="Current Password" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input type="password" required value={pwForm.next} onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })} placeholder="New Password" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <input type="password" required value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} placeholder="Confirm New Password" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
            <button type="submit" disabled={savingPw} className="rounded-xl bg-slate-900 px-5 py-2 font-bold text-white cursor-pointer">
              {savingPw ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      )}

      <SelfieAttendanceModal
        open={selfieModalOpen}
        onClose={() => !markingAtt && setSelfieModalOpen(false)}
        onConfirm={handleMarkPresentWithSelfie}
        submitting={markingAtt}
        empName={profile?.name || "Admin"}
      />
    </PortalLayout>
  );
}
