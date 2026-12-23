"use client";

import React, { Suspense, useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";
import PrincipalErpModules from "@/components/principal/PrincipalErpModules";
import BulkSheetImporter from "@/components/shared/BulkSheetImporter";
import { FacultyFormModal, StudentFormModal } from "@/components/shared/AccountModals";
import { ALL_CLASSES, ALL_SUBJECTS, flattenStudents, formatClassDisplay, objectToList } from "@/lib/erpDb";
import { useAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { ref, onValue, push, remove } from "firebase/database";
import {
  ArrowLeft,
  Building2,
  Users,
  GraduationCap,
  TrendingUp,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Megaphone,
  UserCheck,
  Plus,
  Trash2,
  BookOpen,
  Edit2,
  X,
  Loader2,
  Radio,
  FileSpreadsheet,
  UserPlus
} from "lucide-react";

const VALID_PRINCIPAL_TABS = [
  "overview",
  "students",
  "faculty",
  "academics",
  "attendance",
  "exams",
  "fees",
  "notices",
  "timetable",
  "infrastructure",
  "transport",
  "discipline",
  "reports",
  "admin"
];

function PrincipalTabSync({ onTab }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  useEffect(() => {
    if (tabParam && VALID_PRINCIPAL_TABS.includes(tabParam)) {
      onTab(tabParam);
    }
  }, [tabParam, onTab]);
  return null;
}

export default function PrincipalDashboard() {
  const { profile } = useAuth();
  const [selectedClassFilter, setSelectedClassFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("overview");

  // School-wide faculty database from Firebase
  const [facultyList, setFacultyList] = useState([]);
  const [loadingFaculty, setLoadingFaculty] = useState(true);

  // Modals
  const [showAddTeacherModal, setShowAddTeacherModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [sheetMode, setSheetMode] = useState(null); // null | "students" | "faculty"
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  const [newSubjectAssign, setNewSubjectAssign] = useState({
    class: "Class 5th",
    subject: "Mathematics"
  });

  const handleDeleteTeacher = async (id) => {
    if (!confirm("Are you sure you want to remove this teacher from the faculty?")) return;
    try {
      const res = await fetch(`/api/faculty?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to remove faculty member");
    } catch (err) {
      alert("Failed to delete teacher: " + err.message);
    }
  };

  const handleAddTeachingAssignment = async () => {
    if (!selectedTeacher) return;
    const currentAssignments = selectedTeacher.teachingAssignments || [];
    const updated = [...currentAssignments, { ...newSubjectAssign }];

    try {
      const res = await fetch("/api/faculty", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedTeacher.id,
          teachingAssignments: updated
        })
      });
      if (!res.ok) throw new Error("Failed to update assignments");
      setSelectedTeacher({ ...selectedTeacher, teachingAssignments: updated });
    } catch (err) {
      alert("Failed to update assignments: " + err.message);
    }
  };

  const handleRemoveAssignment = async (index) => {
    if (!selectedTeacher) return;
    const current = selectedTeacher.teachingAssignments || [];
    const updated = current.filter((_, i) => i !== index);

    try {
      const res = await fetch("/api/faculty", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedTeacher.id,
          teachingAssignments: updated
        })
      });
      if (!res.ok) throw new Error("Failed to remove assignment");
      setSelectedTeacher({ ...selectedTeacher, teachingAssignments: updated });
    } catch (err) {
      alert("Failed to remove assignment: " + err.message);
    }
  };

  const handleUpdateClassTeacher = async (newClass) => {
    if (!selectedTeacher) return;
    try {
      const res = await fetch("/api/faculty", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedTeacher.id,
          assignedClass: newClass,
          isClassTeacher: newClass !== "None"
        })
      });
      if (!res.ok) throw new Error("Failed to update class teacher");
      setSelectedTeacher({
        ...selectedTeacher,
        assignedClass: newClass,
        isClassTeacher: newClass !== "None"
      });
    } catch (err) {
      alert("Failed to update class teacher: " + err.message);
    }
  };

  const [schoolStudents, setSchoolStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [liveAttByKey, setLiveAttByKey] = useState({});
  const [overallAttByKey, setOverallAttByKey] = useState({});
  const [lastRfidScan, setLastRfidScan] = useState(null);

  const [notices, setNotices] = useState([]);
  const [newNoticeTitle, setNewNoticeTitle] = useState("");
  const [newNoticeType, setNewNoticeType] = useState("General");
  const [newNoticeAudience, setNewNoticeAudience] = useState("All Classes (Nursery to 12th)");
  const [postingNotice, setPostingNotice] = useState(false);

  const todayIsoKey = (() => {
    const istMs = Date.now() + 5.5 * 60 * 60 * 1000;
    return new Date(istMs).toISOString().slice(0, 10);
  })();

  useEffect(() => {
    const unsubFaculty = onValue(ref(database, "faculty"), (snap) => {
      const list = objectToList(snap.exists() ? snap.val() : null).map((f) => ({
        ...f,
        name: f.fullName || f.name || "Teacher",
        fullName: f.fullName || f.name || "Teacher",
        assignedClass: f.assignedClass || "None",
        isClassTeacher: Boolean(f.isClassTeacher) && f.assignedClass !== "None"
      }));
      setFacultyList(list);
      setLoadingFaculty(false);
    });

    const unsubStudents = onValue(ref(database, "students"), (snap) => {
      const raw = snap.exists() ? snap.val() : {};
      const flat = flattenStudents(raw);
      setSchoolStudents(
        flat.map((s, idx) => ({
          uid: s.uid || s.studentId || `STU-${idx + 1}`,
          parentKey: s.parentKey || null,
          id: s.studentId || s.studentCode || s.uid || `STU-${idx + 1}`,
          srNumber: s.srNumber || s.admissionNo || "",
          admissionNo: s.admissionNo || s.srNumber || "",
          name: s.fullName || s.name || "Student",
          class: formatClassDisplay(s.class || s.cls || "Class 5th"),
          section: s.section || "A",
          roll: String(s.rollNumber || s.rollNo || String(idx + 1).padStart(2, "0")),
          rollNo: String(s.rollNumber || s.rollNo || String(idx + 1).padStart(2, "0")),
          fatherName: s.fatherName || "",
          motherName: s.motherName || "",
          dob: s.dob || "",
          gender: s.gender || "",
          phone: s.phone || s.whatsapp || s.mobile || "",
          emergencyContact: s.emergencyContact || "",
          email: s.email || "",
          address: s.address || "",
          bloodGroup: s.bloodGroup || "",
          medicalInfo: s.medicalInfo || "",
          photoURL: s.photoURL || "",
          password: s.password || "",
          status: "Pending"
        }))
      );
      setLoadingStudents(false);
    });

    const unsubAtt = onValue(ref(database, "studentAttendance/KDSS001"), (snap) => {
      const allDays = snap.exists() ? snap.val() : {};
      setLiveAttByKey(allDays?.[todayIsoKey] || {});
      const stats = {};
      for (const dayRecs of Object.values(allDays || {})) {
        if (!dayRecs || typeof dayRecs !== "object") continue;
        for (const [k, rec] of Object.entries(dayRecs)) {
          if (!rec || typeof rec !== "object" || !rec.status || rec.status === "Pending") continue;
          for (const kv of new Set([k, rec.studentId, rec.uid].filter(Boolean))) {
            if (!stats[kv]) stats[kv] = { present: 0, late: 0, absent: 0, total: 0 };
            stats[kv].total += 1;
            if (rec.status === "Present") stats[kv].present += 1;
            else if (rec.status === "Late") stats[kv].late += 1;
            else if (rec.status === "Absent") stats[kv].absent += 1;
          }
        }
      }
      setOverallAttByKey(stats);
    });
    const unsubLast = onValue(ref(database, "rfidLastScan/KDSS001"), (snap) => {
      setLastRfidScan(snap.exists() ? snap.val() : null);
    });
    const unsubNotices = onValue(ref(database, "notices"), (snap) => {
      if (!snap.exists()) {
        setNotices([]);
        return;
      }
      const list = Object.entries(snap.val())
        .map(([id, n]) => ({
          id,
          title: n.title || n.description || "School Notice",
          date: n.startDate
            ? new Date(n.startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
            : n.createdAt
            ? new Date(n.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
            : "Recent",
          type: n.type || "General",
          audience: n.targetAudience || "All School Classes",
          createdAt: n.createdAt || 0
        }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      setNotices(list);
    });

    return () => {
      unsubFaculty();
      unsubStudents();
      unsubAtt();
      unsubLast();
      unsubNotices();
    };
  }, [todayIsoKey]);

  const mergedSchoolStudents = schoolStudents.map((s) => {
    const rec = liveAttByKey[s.uid] || liveAttByKey[s.id];
    const statRec = overallAttByKey[s.uid] || overallAttByKey[s.id];
    const attendanceRate =
      statRec && statRec.total > 0
        ? `${Math.round(((statRec.present + statRec.late) / statRec.total) * 100)}%`
        : "--";
    return {
      ...s,
      status: rec?.status || s.status || "Pending",
      attendanceRate,
      timeIn: rec?.timeIn || "--",
      gate: rec?.gate || ""
    };
  });

  const uniqueClasses = [...new Set(mergedSchoolStudents.map((s) => s.class))].sort();
  const filteredStudents = mergedSchoolStudents.filter((s) => {
    const q = searchQuery.toLowerCase();
    const matchesClass = selectedClassFilter === "all" || s.class.toLowerCase() === selectedClassFilter.toLowerCase();
    const matchesSearch =
      !q ||
      String(s.name || "").toLowerCase().includes(q) ||
      String(s.id || "").toLowerCase().includes(q) ||
      String(s.roll || "").toLowerCase().includes(q) ||
      String(s.srNumber || "").toLowerCase().includes(q) ||
      String(s.fatherName || "").toLowerCase().includes(q) ||
      String(s.phone || "").toLowerCase().includes(q);
    return matchesClass && matchesSearch;
  });

  const presentTotal = mergedSchoolStudents.filter((s) => s.status === "Present").length;
  const lateTotal = mergedSchoolStudents.filter((s) => s.status === "Late").length;
  const absentTotal = mergedSchoolStudents.filter((s) => s.status === "Absent").length;
  const attMarkedTotal = presentTotal + lateTotal + absentTotal;
  const schoolAttendancePct =
    attMarkedTotal > 0 ? Math.round(((presentTotal + lateTotal) / attMarkedTotal) * 1000) / 10 : 0;

  const handlePostNotice = async (e) => {
    e.preventDefault();
    if (!newNoticeTitle.trim()) return;
    setPostingNotice(true);
    try {
      const now = Date.now();
      await push(ref(database, "notices"), {
        title: newNoticeTitle.trim(),
        description: newNoticeTitle.trim(),
        type: newNoticeType,
        targetAudience: newNoticeAudience,
        teacherName: "Principal Office",
        startDate: todayIsoKey,
        createdAt: now
      });
      setNewNoticeTitle("");
    } catch (err) {
      alert("Could not publish circular: " + err.message);
    } finally {
      setPostingNotice(false);
    }
  };

  const handleDeleteNotice = async (id) => {
    if (typeof window !== "undefined" && !window.confirm("Remove this school circular permanently?")) {
      return;
    }
    try {
      await remove(ref(database, `notices/${id}`));
    } catch (err) {
      alert("Failed to remove circular: " + err.message);
    }
  };

  const handlePromoteOrDeleteStudent = async (stu, action) => {
    if (action === "delete") {
      if (typeof window !== "undefined" && !window.confirm(`Withdraw / remove ${stu.name} (${stu.id})?`)) return;
      const q = new URLSearchParams({ uid: stu.uid, ...(stu.parentKey ? { parentKey: stu.parentKey } : {}) });
      const res = await fetch(`/api/students?${q.toString()}`, { method: "DELETE" });
      if (res.ok) {
        setSchoolStudents((prev) => prev.filter((x) => x.uid !== stu.uid));
      }
      return;
    }
    const nextCls = typeof window !== "undefined" ? window.prompt(`Enter new class for ${stu.name}:`, stu.class) : null;
    if (!nextCls || nextCls.trim() === stu.class) return;
    const formatted = formatClassDisplay(nextCls.trim());
    const res = await fetch("/api/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid: stu.uid, parentKey: stu.parentKey, class: formatted })
    });
    if (res.ok) {
      setSchoolStudents((prev) => prev.map((x) => (x.uid === stu.uid ? { ...x, class: formatted } : x)));
    }
  };

  return (
    <PortalLayout
      requiredRoles={["principal", "master"]}
      sectionName="Principal Administrative Suite"
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <Suspense fallback={null}>
        <PrincipalTabSync onTab={setActiveTab} />
      </Suspense>
      {/* Principal Greeting & School Banner */}
      <div className="mb-6 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-white via-white to-purple-50/40 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-900 font-heading">
              School Executive Console
            </h1>
            <span className="rounded-md bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700 border border-purple-200">
              {profile?.schoolName || "Kamla Devi Shikshan Sansthan"}
            </span>
          </div>
          <div className="text-right">
            <span className="text-xs font-semibold text-slate-900">Academic Year 2026-2027</span>
            <p className="text-[11px] text-slate-500">Classes Active: {uniqueClasses.length || 1}</p>
          </div>
        </div>
      </div>

      {/* Aggregate School Metrics */}
      <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Total Enrolled Strength</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-heading">{mergedSchoolStudents.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">{uniqueClasses.length} active class sections</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Today's School Attendance</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 font-heading">{schoolAttendancePct}%</p>
          <p className="mt-1 text-[11px] text-slate-500">{presentTotal + lateTotal} punched / {attMarkedTotal || mergedSchoolStudents.length} tracked</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">Active Faculty Staff</p>
          <p className="mt-1 text-2xl font-bold text-brand-600 font-heading">{facultyList.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">Synced with Firebase Directory</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-medium text-slate-500">CoRFID Reader Gate</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600 font-heading flex items-center gap-1.5">
            <Radio className="h-5 w-5" />
            <span>{lastRfidScan ? "Active" : "Standby"}</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500 truncate">
            {lastRfidScan?.cardUid ? `Last Tap: ${lastRfidScan.cardUid} (${lastRfidScan.time || "Live"})` : "Gate #1 Ready"}
          </p>
        </div>
      </div>

      {/* Attendance Distribution Bar Chart */}
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
          <span className="font-bold text-slate-800">Today's Campus Attendance Breakdown</span>
          <div className="flex items-center gap-4 text-[11px] font-semibold">
            <span className="text-emerald-700">Present: {presentTotal}</span>
            <span className="text-amber-700">Late: {lateTotal}</span>
            <span className="text-red-700">Absent: {absentTotal}</span>
            <span className="text-slate-500">Pending: {Math.max(0, mergedSchoolStudents.length - attMarkedTotal)}</span>
          </div>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
          {mergedSchoolStudents.length > 0 && (
            <>
              <div
                className="bg-emerald-500 transition-all duration-500"
                style={{ width: `${(presentTotal / mergedSchoolStudents.length) * 100}%` }}
              />
              <div
                className="bg-amber-400 transition-all duration-500"
                style={{ width: `${(lateTotal / mergedSchoolStudents.length) * 100}%` }}
              />
              <div
                className="bg-red-500 transition-all duration-500"
                style={{ width: `${(absentTotal / mergedSchoolStudents.length) * 100}%` }}
              />
            </>
          )}
        </div>
      </div>

      {/* Back Button when inside any Quick Module Jump / Sub-Tab */}
      {activeTab !== "overview" && (
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setActiveTab("overview");
              if (typeof window !== "undefined") {
                window.history.replaceState(null, "", "/principal/dashboard?tab=overview");
              }
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#0156FF]" />
            <span>Back to Overview</span>
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-5 flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab("students")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === "students"
              ? "border-brand-500 text-brand-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <GraduationCap className="h-4 w-4" />
          <span>All School Students ({schoolStudents.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("faculty")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === "faculty"
              ? "border-brand-500 text-brand-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Faculty & Class Teachers ({facultyList.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("notices")}
          className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-all ${
            activeTab === "notices"
              ? "border-brand-500 text-brand-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Megaphone className="h-4 w-4" />
          <span>Notice Board</span>
        </button>
      </div>

      {/* TAB 1: School-Wide Students */}
      {activeTab === "students" && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          {/* Controls: Class Switcher & Search */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Filter Class:</span>
              <button
                onClick={() => setSelectedClassFilter("all")}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  selectedClassFilter === "all"
                    ? "bg-brand-500 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                All Classes ({mergedSchoolStudents.length})
              </button>
              {uniqueClasses.map((clsName) => (
                <button
                  key={clsName}
                  onClick={() => setSelectedClassFilter(clsName)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    selectedClassFilter.toLowerCase() === clsName.toLowerCase()
                      ? "bg-brand-500 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {clsName}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search across whole school..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-brand-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setSheetMode("students")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Upload Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingStudent(null);
                  setShowStudentModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Add Student</span>
              </button>
            </div>
          </div>

          {/* Student Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Roll #</th>
                  <th className="px-4 py-3">Today's Entry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingStudents ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      Loading enrolled students from Firebase...
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                      No students found matching your filter.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s.uid || s.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-mono font-medium text-slate-600">{s.id}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{s.name}</td>
                      <td className="px-4 py-3">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          {s.class}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">#{s.roll}</td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {s.timeIn && s.timeIn !== "--" ? `In: ${s.timeIn}` : "--"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            s.status === "Present"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : s.status === "Late"
                              ? "bg-amber-50 text-amber-800 border border-amber-200"
                              : s.status === "Absent"
                              ? "bg-red-50 text-red-700 border border-red-200"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStudent(s);
                            setShowStudentModal(true);
                          }}
                          className="rounded-md bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700 hover:bg-brand-100 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePromoteOrDeleteStudent(s, "transfer")}
                          className="rounded-md bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700 cursor-pointer"
                        >
                          Class
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePromoteOrDeleteStudent(s, "delete")}
                          className="rounded-md bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Faculty Management */}
      {activeTab === "faculty" && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 font-heading">
              Teachers, Principals & Class Mapping
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSheetMode("faculty")}
                className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Upload Sheet</span>
              </button>

              <button
                onClick={() => {
                  setEditingFaculty(null);
                  setShowAddTeacherModal(true);
                }}
                className="flex items-center gap-1.5 rounded-lg bg-brand-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-600 transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Add Teacher / Principal</span>
              </button>
            </div>
          </div>

          {loadingFaculty ? (
            <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
              <span>Loading faculty directory from Firebase...</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {facultyList.map((f) => (
                <div key={f.id} className="flex flex-col lg:flex-row lg:items-center justify-between py-4 gap-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-brand-600 font-bold text-xs border border-blue-100 uppercase">
                      {(() => {
                        const clean = (f.name || f.fullName || "TC")
                          .replace(/^(mr|mrs|ms|dr|prof|shri|smt|pandit)\.?\s+/i, "")
                          .trim()
                          .split(/\s+/);
                        return clean.length >= 2
                          ? `${clean[0][0]}${clean[1][0]}`
                          : (clean[0] || "TC").slice(0, 2);
                      })()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900 font-heading">{f.name || f.fullName}</h3>
                        {f.isClassTeacher && f.assignedClass !== "None" ? (
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                            Class Teacher: {f.assignedClass}
                          </span>
                        ) : (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                            Subject Teacher
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        ID: <span className="font-mono">{f.teacherId || f.id}</span> • Email: {f.email} • Phone: {f.phone || "N/A"}
                      </p>

                      {/* Teaching Assignments */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-400">Teaches:</span>
                        {f.teachingAssignments && f.teachingAssignments.length > 0 ? (
                          f.teachingAssignments.map((ta, idx) => (
                            <span
                              key={idx}
                              className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-brand-700 border border-blue-100"
                            >
                              {ta.class} — {ta.subject}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">No subject classes mapped yet</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      onClick={() => {
                        setEditingFaculty(f);
                        setShowAddTeacherModal(true);
                      }}
                      className="flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedTeacher(f);
                        setShowAssignModal(true);
                      }}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-brand-500 hover:text-brand-600 transition-colors shadow-2xs cursor-pointer"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Assign Classes</span>
                    </button>

                    <button
                      onClick={() => handleDeleteTeacher(f.id)}
                      className="flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100/60 transition-colors cursor-pointer"
                      title="Remove Teacher"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Notice Board / Announcements */}
      {activeTab === "notices" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
            <h2 className="text-sm font-bold text-slate-900 font-heading mb-4">
              Published Notices (School-Wide)
            </h2>

            <div className="space-y-3">
              {notices.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                  No notices published yet. Publish a notice on the right to sync across Student Portal.
                </div>
              ) : (
                notices.map((n) => (
                  <div key={n.id} className="rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition-colors">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 border border-blue-100">
                          {n.type}
                        </span>
                        <h3 className="mt-2 text-xs font-bold text-slate-900">{n.title}</h3>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs text-slate-500">{n.date}</span>
                        <button
                          onClick={() => handleDeleteNotice(n.id)}
                          title="Delete notice"
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-100 pt-2">
                      <span>Audience: {n.audience}</span>
                      <span className="text-emerald-700 font-semibold">Live in Firebase Notices</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 font-heading mb-4">
              Publish Notice
            </h2>

            <form onSubmit={handlePostNotice} className="space-y-3 text-xs">
              <div>
                <label className="block mb-1 font-medium text-slate-700">Notice Category</label>
                <select
                  value={newNoticeType}
                  onChange={(e) => setNewNoticeType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 bg-white"
                >
                  <option value="General">General Notice</option>
                  <option value="PTM / Meeting">PTM / Meeting</option>
                  <option value="Exam">Examinations</option>
                  <option value="Holiday">Holidays</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-medium text-slate-700">Notice Headline & Content</label>
                <textarea
                  rows={4}
                  required
                  value={newNoticeTitle}
                  onChange={(e) => setNewNoticeTitle(e.target.value)}
                  placeholder="e.g. Annual Sports Meet registration open for all grades..."
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800"
                />
              </div>

              <div>
                <label className="block mb-1 font-medium text-slate-700">Broadcast Target</label>
                <select
                  value={newNoticeAudience}
                  onChange={(e) => setNewNoticeAudience(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs text-slate-800 bg-white"
                >
                  <option>All Classes (Nursery to 12th)</option>
                  <option>Primary & Middle Classes</option>
                  <option>Senior Secondary Only</option>
                  <option>Teaching Staff Only</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={postingNotice}
                className="w-full rounded-lg bg-brand-500 py-2.5 font-semibold text-white hover:bg-brand-600 disabled:opacity-50 cursor-pointer"
              >
                {postingNotice ? "Publishing to Firebase..." : "Broadcast to Entire School"}
              </button>
            </form>
          </div>
        </div>
      )}

      <PrincipalErpModules
        activeTab={activeTab}
        students={mergedSchoolStudents}
        facultyList={facultyList}
        notices={notices}
        onSelectTab={setActiveTab}
      />

      <FacultyFormModal
        open={showAddTeacherModal}
        onClose={() => {
          setShowAddTeacherModal(false);
          setEditingFaculty(null);
        }}
        initialData={editingFaculty}
        onSaved={() => {}}
      />

      <StudentFormModal
        open={showStudentModal}
        onClose={() => {
          setShowStudentModal(false);
          setEditingStudent(null);
        }}
        defaultClass="Class 5th"
        allowClassEdit={true}
        initialData={editingStudent}
        onSaved={() => {}}
      />

      <BulkSheetImporter
        open={Boolean(sheetMode)}
        onClose={() => setSheetMode(null)}
        mode={sheetMode === "faculty" ? "faculty" : "students"}
        defaultClass="Class 5th"
        onImported={() => {}}
      />

      {/* MODAL 2: Manage Classes & Subjects for Teacher */}
      {showAssignModal && selectedTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 font-heading">
                  Manage Teaching Roles
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedTeacher.name || selectedTeacher.fullName} ({selectedTeacher.teacherId || selectedTeacher.id})
                </p>
              </div>
              <button
                onClick={() => setShowAssignModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Class Teacher Authority */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <label className="block mb-1.5 font-bold text-slate-800">
                  Class Teacher Role Authority:
                </label>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedTeacher.assignedClass || "None"}
                    onChange={(e) => handleUpdateClassTeacher(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800"
                  >
                    <option value="None">None (Subject Teacher Only)</option>
                    {ALL_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  Class Teacher has authority to review all subject homework and trigger WhatsApp broadcasts.
                </p>
              </div>

              {/* Teaching Classes & Subjects List */}
              <div>
                <label className="block mb-1.5 font-bold text-slate-800">
                  Classes & Subjects Taught by this Faculty:
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {selectedTeacher.teachingAssignments && selectedTeacher.teachingAssignments.length > 0 ? (
                    selectedTeacher.teachingAssignments.map((ta, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2.5 shadow-2xs"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-brand-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 text-[11px]">
                            {ta.class}
                          </span>
                          <span className="font-semibold text-slate-800 text-xs">
                            {ta.subject}
                          </span>
                        </div>
                        <button
                          onClick={() => handleRemoveAssignment(idx)}
                          className="text-red-500 hover:text-red-700 text-xs font-semibold p-1"
                          title="Remove assignment"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400 italic py-2">No subjects assigned yet.</p>
                  )}
                </div>
              </div>

              {/* Add New Subject / Class Assignment */}
              <div className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-3.5 space-y-2.5">
                <p className="font-bold text-brand-800 text-xs">
                  + Assign Another Class & Subject:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newSubjectAssign.class}
                    onChange={(e) => setNewSubjectAssign({ ...newSubjectAssign, class: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800"
                  >
                    {ALL_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>

                  <select
                    value={newSubjectAssign.subject}
                    onChange={(e) => setNewSubjectAssign({ ...newSubjectAssign, subject: e.target.value })}
                    className="rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800"
                  >
                    {ALL_SUBJECTS.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleAddTeachingAssignment}
                  className="w-full rounded-lg bg-brand-600 py-2 text-xs font-bold text-white hover:bg-brand-700 shadow-2xs transition-colors"
                >
                  Add Teaching Assignment
                </button>
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAssignModal(false)}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
