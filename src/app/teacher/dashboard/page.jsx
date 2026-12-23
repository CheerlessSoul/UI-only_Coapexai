"use client";

import React, { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";
import TeacherErpModules from "@/components/teacher/TeacherErpModules";
import BulkSheetImporter from "@/components/shared/BulkSheetImporter";
import { StudentFormModal } from "@/components/shared/AccountModals";
import { ALL_CLASSES, ALL_SUBJECTS, flattenStudents, normalizeClassKey } from "@/lib/erpDb";
import { useAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { ref, onValue, set, update } from "firebase/database";
import {
  Users,
  UserPlus,
  CheckCircle2,
  Clock,
  BookOpen,
  Share2,
  Copy,
  Search,
  Filter,
  Check,
  Calendar,
  Send,
  AlertCircle,
  MessageSquare,
  Loader2,
  Eye,
  Sparkles,
  ExternalLink,
  X,
  Home,
  User,
  GraduationCap,
  Radio,
  CreditCard,
  Edit2,
  FileSpreadsheet
} from "lucide-react";

const VALID_TEACHER_TABS = [
  "home",
  "classes",
  "attendance",
  "academics",
  "send-homework",
  "exams",
  "performance",
  "communication",
  "leave",
  "reports"
];

function TeacherTabSync({ onTab }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  useEffect(() => {
    if (tabParam && VALID_TEACHER_TABS.includes(tabParam)) {
      onTab(tabParam);
    }
  }, [tabParam, onTab]);
  return null;
}

export default function TeacherDashboard() {
  const { profile } = useAuth();
  const [selectedClass, setSelectedClass] = useState(null);
  const assignedClass = selectedClass || profile?.assignedClass || "Class 5th";

  const [students, setStudents] = useState([]);

  // Tab: "home" | "attendance" | "send-homework" | ...
  const [activeTab, setActiveTab] = useState("home");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State for Adding / Editing Student & Bulk Sheet Upload
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [showSheetModal, setShowSheetModal] = useState(false);
  const [createdStudentNotice, setCreatedStudentNotice] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  // Homework Composer & Approval State (synced live from Firebase RTDB)
  const [homeworkList, setHomeworkList] = useState([]);

  // WhatsApp Approval & Broadcast States
  const [showHomeworkModal, setShowHomeworkModal] = useState(false);
  const [isApproved, setIsApproved] = useState(false);
  const [approvedAt, setApprovedAt] = useState(null);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState(null);

  // Subject Teacher "Send Homework" Form State
  const [showSubjectHwModal, setShowSubjectHwModal] = useState(false);
  const [subjectHwData, setSubjectHwData] = useState({
    className: assignedClass,
    subject: "Mathematics",
    content: "",
    dueDate: "Tomorrow"
  });
  const [isSubmittingHw, setIsSubmittingHw] = useState(false);
  const [liveAttByKey, setLiveAttByKey] = useState({});
  const [overallAttByKey, setOverallAttByKey] = useState({});
  const [rfidCardsMap, setRfidCardsMap] = useState({});
  const [lastRfidScan, setLastRfidScan] = useState(null);
  const [bindTargetUid, setBindTargetUid] = useState("");
  const [bindCardInput, setBindCardInput] = useState("");
  const [bindingBusy, setBindingBusy] = useState(false);
  const [savingSheet, setSavingSheet] = useState(false);
  const [draftAttendance, setDraftAttendance] = useState({});

  const todayIsoKey = (() => {
    const istMs = Date.now() + 5.5 * 60 * 60 * 1000;
    return new Date(istMs).toISOString().slice(0, 10);
  })();

  useEffect(() => {
    setDraftAttendance({});
    setBindTargetUid("");
    setSubjectHwData((prev) => ({ ...prev, className: assignedClass }));
  }, [assignedClass]);

  useEffect(() => {
    const targetClassKey = normalizeClassKey(assignedClass || "Class 5th");
    const unsubStudents = onValue(ref(database, "students"), (snap) => {
      const val = snap.exists() ? snap.val() : null;
      const flat = flattenStudents(val || {});
      const classRows = flat.filter((s) => normalizeClassKey(s.class || s.cls) === targetClassKey);
      setStudents(
        classRows.map((s, idx) => ({
          uid: s.uid || s.studentId || s.studentCode || `STU-${idx + 101}`,
          parentKey: s.parentKey || null,
          id: s.studentId || s.studentCode || s.uid || `STU-${idx + 101}`,
          srNumber: s.srNumber || s.admissionNo || "",
          admissionNo: s.admissionNo || s.srNumber || "",
          name: s.fullName || s.name || "Student",
          section: s.section || "A",
          rollNo: String(s.rollNumber || s.rollNo || String(idx + 1).padStart(2, "0")),
          fatherName: s.fatherName || "Guardian",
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
          rfidUid: s.rfidUid || s.rfidCardNo || "",
          status: "Pending",
          class: s.class || assignedClass,
          password: s.password || ""
        }))
      );
    });

    const unsubAtt = onValue(ref(database, "studentAttendance/KDSS001"), (snap) => {
      const allDays = snap.exists() ? snap.val() : {};
      setLiveAttByKey(allDays?.[todayIsoKey] || {});
      const stats = {};
      for (const dayRecs of Object.values(allDays || {})) {
        if (!dayRecs || typeof dayRecs !== "object") continue;
        for (const [k, rec] of Object.entries(dayRecs)) {
          if (!rec || typeof rec !== "object" || !rec.status || rec.status === "Pending") continue;
          const sid = rec.studentId || k;
          for (const keyVariant of new Set([k, sid, rec.uid].filter(Boolean))) {
            if (!stats[keyVariant]) stats[keyVariant] = { present: 0, late: 0, absent: 0, total: 0 };
            stats[keyVariant].total += 1;
            if (rec.status === "Present") stats[keyVariant].present += 1;
            else if (rec.status === "Late") stats[keyVariant].late += 1;
            else if (rec.status === "Absent") stats[keyVariant].absent += 1;
          }
        }
      }
      setOverallAttByKey(stats);
    });

    const unsubCards = onValue(ref(database, "rfidCards"), (snap) => {
      setRfidCardsMap(snap.exists() ? snap.val() : {});
    });

    const unsubLast = onValue(ref(database, "rfidLastScan/KDSS001"), (snap) => {
      if (snap.exists()) {
        const val = snap.val();
        setLastRfidScan(val);
        if (val?.cardUid && !val?.mapped) {
          setBindCardInput((prev) => prev || val.cardUid);
        }
      }
    });

    const unsubHw = onValue(ref(database, `daily_homework/${targetClassKey}/${todayIsoKey}`), (snap) => {
      if (!snap.exists()) {
        setHomeworkList([]);
        setIsApproved(false);
        setApprovedAt(null);
        return;
      }
      const val = snap.val();
      const itemsArr = Array.isArray(val?.items) ? val.items : val?.items ? Object.values(val.items) : [];
      setHomeworkList(
        itemsArr.map((it, idx) => ({
          id: it.id || `HW-${idx + 1}`,
          subject: it.subject,
          title: it.content || it.title,
          dueDate: it.dueDate || "Tomorrow",
          teacher: it.teacher || "Faculty"
        }))
      );
      setIsApproved(Boolean(val?.isApproved));
      setApprovedAt(val?.isApproved ? val?.approvedAt || null : null);
    });

    return () => {
      unsubStudents();
      unsubAtt();
      unsubCards();
      unsubLast();
      unsubHw();
    };
  }, [todayIsoKey, assignedClass]);

  const formattedErpDate = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
  const previewStudent = students[0] || {
    name: "No students enrolled",
    fatherName: "-",
    class: assignedClass,
    rollNo: "-"
  };
  const previewFirstName = (previewStudent.name || "Student").split(" ")[0];

  const handleApproveAndBroadcast = async () => {
    setIsBroadcasting(true);
    setBroadcastResult(null);

    try {
      const res = await fetch("/api/whatsapp/send-homework", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          students: students,
          className: assignedClass,
          date: formattedErpDate,
          schoolName: "Kamla Devi Shikshan Sansthan",
          homeworkList: homeworkList.map((hw) => ({
            subject: hw.subject,
            content: hw.title
          }))
        })
      });

      const data = await res.json();
      setBroadcastResult(data);

      if (res.ok && data?.success && data?.sentCount > 0) {
        setIsApproved(true);
        const timeStr = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
        setApprovedAt(timeStr);

        await fetch("/api/homework", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            className: assignedClass,
            approvedBy: profile?.name || "Class Teacher"
          })
        });
      }
    } catch (err) {
      setBroadcastResult({
        success: false,
        error: err.message || "Network error while connecting to WhatsApp."
      });
    } finally {
      setIsBroadcasting(false);
    }
  };

  const handleSubmitSubjectHomework = async (e) => {
    e.preventDefault();
    if (!subjectHwData.content || !subjectHwData.subject) return;

    setIsSubmittingHw(true);
    try {
      const res = await fetch("/api/homework", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          className: subjectHwData.className,
          subject: subjectHwData.subject,
          content: subjectHwData.content,
          dueDate: subjectHwData.dueDate,
          teacherName: profile?.name || "Subject Teacher"
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit homework");

      alert(`Success! Homework for ${subjectHwData.subject} submitted to ${subjectHwData.className}.`);
      setShowSubjectHwModal(false);
      setSubjectHwData({
        className: assignedClass,
        subject: "Mathematics",
        content: "",
        dueDate: "Tomorrow"
      });

      // Realtime listener automatically updates homeworkList from Firebase
    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setIsSubmittingHw(false);
    }
  };

  const mergedStudents = students.map((s) => {
    const key = s.uid || s.id;
    const liveRec = liveAttByKey[s.uid] || liveAttByKey[s.id];
    const statRec = overallAttByKey[s.uid] || overallAttByKey[s.id];
    const matchedCard = Object.values(rfidCardsMap || {}).find(
      (c) => c && (c.uid === s.uid || c.studentId === s.id)
    );
    const computedRate =
      statRec && statRec.total > 0
        ? `${Math.round(((statRec.present + statRec.late) / statRec.total) * 100)}%`
        : "--";
    return {
      ...s,
      status: draftAttendance[key] || liveRec?.status || (s.status && s.status !== "Pending" ? s.status : "Pending"),
      attendanceRate: computedRate,
      timeIn: liveRec?.timeIn || "--",
      timeOut: liveRec?.timeOut || "--",
      gateSource: liveRec?.source || null,
      rfidUid: matchedCard?.cardUid || s.rfidUid || ""
    };
  });

  // Mark Attendance Toggle (updates UI immediately + auto-saves to Firebase RTDB)
  const toggleAttendance = async (id, newStatus) => {
    const target = mergedStudents.find((s) => s.id === id || s.uid === id) || students.find((s) => s.id === id || s.uid === id);
    const key = target?.uid || target?.id || id;
    setDraftAttendance((prev) => ({ ...prev, [key]: newStatus }));
    try {
      const existing = liveAttByKey[key] || liveAttByKey[target?.id] || {};
      await update(ref(database, `studentAttendance/KDSS001/${todayIsoKey}/${key}`), {
        ...existing,
        uid: key,
        studentId: target?.id || id,
        studentName: target?.name || "Student",
        cls: assignedClass,
        date: todayIsoKey,
        status: newStatus,
        schoolId: "KDSS001",
        schoolName: "Kamla Devi Shikshan Sansthan",
        lastUpdated: Date.now()
      });
    } catch (err) {
      console.warn("Auto-save attendance toggle failed:", err);
    }
  };

  // Filter students by search (uses mergedStudents so live Firebase attendance status shows everywhere)
  const filteredStudents = mergedStudents.filter(
    (s) =>
      String(s.name || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(s.id || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(s.srNumber || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(s.rollNo || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSaveAttendanceSheet = async () => {
    setSavingSheet(true);
    try {
      const updates = {};
      const now = Date.now();
      for (const s of mergedStudents) {
        const key = s.uid || s.id;
        const existing = liveAttByKey[key] || liveAttByKey[s.id] || {};
        const resolvedStatus = draftAttendance[key] || existing.status || s.status || "Pending";
        if (resolvedStatus === "Pending") continue;
        updates[key] = {
          ...existing,
          uid: key,
          studentId: s.id,
          studentName: s.name,
          cls: assignedClass,
          date: todayIsoKey,
          status: resolvedStatus,
          schoolId: "KDSS001",
          schoolName: "Kamla Devi Shikshan Sansthan",
          lastUpdated: now
        };
      }
      if (Object.keys(updates).length === 0) {
        alert("Please mark at least one student as Present, Late, or Absent before saving.");
        return;
      }
      await update(ref(database, `studentAttendance/KDSS001/${todayIsoKey}`), updates);
      setDraftAttendance({});
      alert("Attendance sheet saved and synced to Firebase.");
    } catch (err) {
      alert("Failed to save attendance: " + err.message);
    } finally {
      setSavingSheet(false);
    }
  };

  const handleMarkAllPresent = async () => {
    if (mergedStudents.length === 0) return;
    setSavingSheet(true);
    try {
      const updates = {};
      const now = Date.now();
      const nextDraft = {};
      for (const s of mergedStudents) {
        const key = s.uid || s.id;
        const existing = liveAttByKey[key] || liveAttByKey[s.id] || {};
        nextDraft[key] = "Present";
        updates[key] = {
          ...existing,
          uid: key,
          studentId: s.id,
          studentName: s.name,
          cls: assignedClass,
          date: todayIsoKey,
          status: "Present",
          schoolId: "KDSS001",
          schoolName: "Kamla Devi Shikshan Sansthan",
          lastUpdated: now
        };
      }
      setDraftAttendance((prev) => ({ ...prev, ...nextDraft }));
      await update(ref(database, `studentAttendance/KDSS001/${todayIsoKey}`), updates);
      setDraftAttendance({});
    } catch (err) {
      alert("Could not mark all present: " + err.message);
    } finally {
      setSavingSheet(false);
    }
  };

  const handleBindRfidCard = async (e) => {
    e.preventDefault();
    const cleanUid = bindCardInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    const target = students.find((s) => (s.uid || s.id) === bindTargetUid);
    if (!cleanUid || !target) {
      alert("Tap a card on the ESP32 or enter the Card UID and pick a student.");
      return;
    }
    setBindingBusy(true);
    try {
      const stuKey = target.uid || target.id;
      const oldCard = rfidCardsMap?.[cleanUid];
      if (oldCard?.uid && oldCard.uid !== stuKey) {
        const prevStu = students.find((st) => (st.uid || st.id) === oldCard.uid);
        if (prevStu) {
          const prevPath = prevStu.parentKey
            ? `students/${prevStu.parentKey}/${oldCard.uid}`
            : `students/${oldCard.uid}`;
          await update(ref(database, prevPath), { rfidUid: "", rfidCardNo: "" });
        }
      }
      await set(ref(database, `rfidCards/${cleanUid}`), {
        cardUid: cleanUid,
        uid: stuKey,
        studentId: target.id,
        studentName: target.name,
        cls: assignedClass,
        schoolId: "KDSS001",
        assignedAt: Date.now()
      });
      const studentDbPath = target.parentKey
        ? `students/${target.parentKey}/${stuKey}`
        : `students/${stuKey}`;
      await update(ref(database, studentDbPath), { rfidUid: cleanUid, rfidCardNo: cleanUid });
      if (lastRfidScan?.cardUid === cleanUid) {
        await update(ref(database, "rfidLastScan/KDSS001"), {
          mapped: true,
          studentName: target.name,
          studentId: target.id
        });
      }
      setBindCardInput("");
      alert(`Linked RFID card ${cleanUid} to ${target.name} (${target.id}).`);
    } catch (err) {
      alert("Could not bind RFID card: " + err.message);
    } finally {
      setBindingBusy(false);
    }
  };

  const handleCopyCredentials = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const generateWhatsAppMessage = (s) => {
    const text = `Dear Parent, your child ${s.name} has been enrolled in ${assignedClass} at CoApexAI Demo School.\n\nLogin Portal: /login\nStudent ID: ${s.id}`;
    const digits = String(s.phone || "").replace(/[^0-9]/g, "");
    const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  return (
    <PortalLayout
      requiredRoles={["teacher", "principal", "master"]}
      sectionName="Faculty Workspace"
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      <Suspense fallback={null}>
        <TeacherTabSync onTab={setActiveTab} />
      </Suspense>
      {/* Header Context Banner */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-white via-white to-blue-50/40 p-5 sm:flex-row sm:items-center sm:justify-between shadow-xs">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-bold text-slate-900 font-heading">
            Kamla Devi Shikshan Sansthan
          </h1>
          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-brand-600 border border-blue-200">
            {assignedClass}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setActiveTab("send-homework")}
            className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 transition-colors shadow-2xs cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
            <span>Send Subject Homework</span>
          </button>

          <button
            onClick={() => setShowSheetModal(true)}
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors shadow-2xs cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Upload Excel / Sheet</span>
          </button>

          <button
            onClick={() => {
              setEditingStudent(null);
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 cursor-pointer"
          >
            <UserPlus className="h-4 w-4" />
            <span>Add Student</span>
          </button>
        </div>
      </div>

      {/* Created Student Immediate Alert & WhatsApp Invite */}
      {createdStudentNotice && (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-950">
                  Student Account Provisioned Successfully
                </p>
                <p className="text-emerald-700 mt-0.5">
                  Credentials generated for <strong>{createdStudentNotice.name}</strong> ({createdStudentNotice.class})
                </p>
              </div>
            </div>
            <button
              onClick={() => setCreatedStudentNotice(null)}
              className="text-emerald-600 hover:text-emerald-900 text-xs font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-emerald-200/60 pt-3">
            <div className="flex items-center gap-1.5 font-mono text-emerald-900 bg-white px-2.5 py-1 rounded-md border border-emerald-200">
              <span>ID: {createdStudentNotice.id}</span>
              <span className="text-slate-300">|</span>
              <span>Pass: {createdStudentNotice.password}</span>
            </div>

            <button
              onClick={() =>
                handleCopyCredentials(
                  `Student ID: ${createdStudentNotice.id}\nPassword: ${createdStudentNotice.password}`
                )
              }
              className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-medium text-emerald-800 border border-emerald-200 hover:bg-emerald-100/50 cursor-pointer"
            >
              {copiedId ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedId ? "Copied" : "Copy Credentials"}</span>
            </button>

            <a
              href={generateWhatsAppMessage(createdStudentNotice)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700 cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Send Credentials via WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 1: HOME (Students Details, Overview & Today's Homework Approval)
         ========================================================================= */}
      {activeTab === "home" && (
        <div className="space-y-6">
          {/* Quick Metrics Row */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Enrolled Students</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 font-heading">{students.length}</p>
              <p className="mt-1 text-[11px] text-slate-400">Class {assignedClass}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Today's Present</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600 font-heading">
                {mergedStudents.filter((s) => s.status === "Present").length}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {mergedStudents.length > 0
                  ? Math.round((mergedStudents.filter((s) => s.status === "Present").length / mergedStudents.length) * 100)
                  : 0}% attendance
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Late Arrivals</p>
              <p className="mt-1 text-2xl font-bold text-amber-600 font-heading">
                {mergedStudents.filter((s) => s.status === "Late").length}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">Morning session</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Daily Homework</p>
              <p className="mt-1 text-2xl font-bold text-brand-600 font-heading">{homeworkList.length}</p>
              <p className="mt-1 text-[11px] text-slate-400">
                {isApproved ? "Approved & Broadcasted" : "Awaiting Approval"}
              </p>
            </div>
          </div>

          {/* Quick Teacher ERP Module Jump (Responsive for Mobile/Tablet & PC) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Faculty ERP Workspace
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 text-xs">
              {[
                { tab: "classes", label: "Classes & Roster" },
                { tab: "academics", label: "Lessons & Syllabus" },
                { tab: "exams", label: "Exams & Marks" },
                { tab: "performance", label: "Performance" },
                { tab: "communication", label: "Messages & Doubts" },
                { tab: "leave", label: "Leave & Reports" },
                { tab: "reports", label: "CSV Reports" }
              ].map((m) => (
                <button
                  key={m.tab}
                  type="button"
                  onClick={() => setActiveTab(m.tab)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700 hover:border-brand-200 transition-colors cursor-pointer"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* TODAY'S DAILY HOMEWORK APPROVAL CARD (Class Teacher View) */}
          <div className="rounded-2xl border border-blue-200/90 bg-gradient-to-br from-white via-blue-50/25 to-indigo-50/20 p-5 shadow-xs transition-all hover:border-brand-400">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-xs">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-blue-100/70 px-2 py-0.5 text-[11px] font-bold text-brand-700">
                      Kamla Devi Shikshan Sansthan
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {assignedClass}
                    </span>
                    {isApproved ? (
                      <span className="flex items-center gap-1 rounded-md bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approved & Broadcasted ({approvedAt})</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-md bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                        <AlertCircle className="h-3.5 w-3.5" />
                        <span>Awaiting Class Teacher Approval</span>
                      </span>
                    )}
                  </div>

                  <h2 className="mt-1.5 text-base sm:text-lg font-bold text-slate-900 font-heading">
                    Today's Daily Homework — {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {homeworkList.length} subjects updated. As Class Teacher, click below to review and send to all parents via WhatsApp.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  onClick={() => setShowHomeworkModal(true)}
                  className="flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-all hover:bg-brand-700 active:scale-95 cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                  <span>{isApproved ? "View Homework & Logs" : "Inspect & Send to WhatsApp"}</span>
                </button>
              </div>
            </div>

            {/* Quick Subject Pills Preview */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-blue-100/80 pt-3">
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Curriculum ({homeworkList.length}):</span>
              {homeworkList.map((hw) => (
                <span
                  key={hw.id}
                  onClick={() => setShowHomeworkModal(true)}
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-brand-400 hover:text-brand-600 transition-colors shadow-2xs"
                >
                  {hw.subject}
                </span>
              ))}
              <button
                onClick={() => setShowHomeworkModal(true)}
                className="text-xs font-semibold text-brand-600 hover:underline ml-1 cursor-pointer"
              >
                + Review full homework &rarr;
              </button>
            </div>
          </div>

          {/* STUDENTS DETAILS SECTION (Home Page Roster) */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            {/* Header & Search Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 p-4 bg-slate-50/50">
              <div>
                <h2 className="text-sm font-bold text-slate-900 font-heading">
                  Students Details & Class Roster ({students.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Enrolled students in {assignedClass} • Real-time Firebase database records
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by student name, ID or roll #..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <button
                  onClick={() => setShowSheetModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 shrink-0 cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Upload Sheet</span>
                </button>

                <button
                  onClick={() => {
                    setEditingStudent(null);
                    setShowAddModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs hover:bg-brand-700 shrink-0 cursor-pointer"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Add Student</span>
                </button>
              </div>
            </div>

            {/* Students Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Roll</th>
                    <th className="px-4 py-3">Student Name</th>
                    <th className="px-4 py-3">Student ID</th>
                    <th className="px-4 py-3">Parent & Contact</th>
                    <th className="px-4 py-3">Today's Attendance</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No students found matching "{searchQuery}"
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3 font-mono font-medium text-slate-600">#{s.rollNo}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{s.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {assignedClass}
                            {(() => {
                              const linked = Object.values(rfidCardsMap || {}).find(
                                (c) => c && (c.uid === s.uid || c.studentId === s.id)
                              );
                              const uidBadge = linked?.cardUid || s.rfidUid;
                              return uidBadge ? ` • RFID: ${uidBadge}` : "";
                            })()}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600 font-semibold">{s.id}</td>
                        <td className="px-4 py-3 text-slate-600">
                          <div className="font-medium text-slate-800">{s.fatherName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{s.phone}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                            s.status === "Late"
                              ? "bg-amber-50 text-amber-800 border-amber-200"
                              : s.status === "Absent"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : s.status === "Present"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}>
                            {s.timeIn && s.timeIn !== "--" ? `${s.status} (${s.timeIn})` : s.status || "Pending"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            onClick={() => {
                              setEditingStudent(s);
                              setShowAddModal(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-100 cursor-pointer"
                          >
                            <Edit2 className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            onClick={() => handleCopyCredentials(`Student: ${s.name}\nID: ${s.id}`)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-slate-300 hover:bg-slate-50 cursor-pointer shadow-2xs"
                          >
                            Copy ID
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: ATTENDANCE (Daily Attendance Marker + CoRFID Live Gate Binding)
         ========================================================================= */}
      {activeTab === "attendance" && (
        <div className="space-y-6">
          {/* Live CoRFID Gate Scanner & Card Assignment Panel */}
          <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-white via-blue-50/30 to-slate-50 p-5 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-white">
                    <Radio className="h-4 w-4" />
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 font-heading">
                    CoRFID ESP32 Live Gate & Card Assignment
                  </h3>
                  <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    RTDB Synced
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {lastRfidScan?.cardUid
                    ? `Latest Gate Tap: ${lastRfidScan.cardUid} (${lastRfidScan.mapped ? `${lastRfidScan.studentName} • ${lastRfidScan.action}` : "Unassigned Card"}) at ${lastRfidScan.time || "Just now"}`
                    : "Tap any physical RFID ID card on the ESP32 RC522 reader to detect its UID here."}
                </p>
              </div>

              <form onSubmit={handleBindRfidCard} className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  placeholder="Card UID (e.g. A34F192C)"
                  value={bindCardInput}
                  onChange={(e) => setBindCardInput(e.target.value)}
                  className="w-44 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-semibold text-slate-900 placeholder-slate-400 focus:border-brand-500 focus:outline-none"
                />
                <select
                  value={bindTargetUid}
                  onChange={(e) => setBindTargetUid(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-brand-500 focus:outline-none"
                >
                  <option value="">Select Student...</option>
                  {students.map((st) => (
                    <option key={st.uid || st.id} value={st.uid || st.id}>
                      #{st.rollNo} {st.name} ({st.id})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={bindingBusy}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50 cursor-pointer"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  <span>{bindingBusy ? "Linking..." : "Bind Card"}</span>
                </button>
              </form>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900 font-heading">
                    Daily Attendance Sheet ({new Date().toLocaleDateString("en-IN", { dateStyle: "full" })})
                  </h2>
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                    {assignedClass}
                  </span>
                </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleMarkAllPresent}
                  disabled={savingSheet}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  Mark All Present
                </button>

                <button
                  onClick={handleSaveAttendanceSheet}
                  disabled={savingSheet}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {savingSheet ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </div>

            {/* Attendance Quick Stats */}
            <div className="grid grid-cols-3 gap-3 mb-4 text-xs font-medium">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-center">
                <span className="text-emerald-700">Present</span>
                <p className="text-lg font-bold text-emerald-800">
                  {mergedStudents.filter((s) => s.status === "Present").length}
                </p>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 text-center">
                <span className="text-amber-700">Late</span>
                <p className="text-lg font-bold text-amber-800">
                  {mergedStudents.filter((s) => s.status === "Late").length}
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50/50 p-3 text-center">
                <span className="text-red-700">Absent</span>
                <p className="text-lg font-bold text-red-800">
                  {mergedStudents.filter((s) => s.status === "Absent").length}
                </p>
              </div>
            </div>

            {/* Class Attendance Stacked Progress Bar */}
            <div className="mb-4">
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 flex">
                {mergedStudents.length > 0 && (
                  <>
                    <div
                      className="bg-emerald-500 transition-all duration-500"
                      style={{ width: `${(mergedStudents.filter((s) => s.status === "Present").length / mergedStudents.length) * 100}%` }}
                    />
                    <div
                      className="bg-amber-400 transition-all duration-500"
                      style={{ width: `${(mergedStudents.filter((s) => s.status === "Late").length / mergedStudents.length) * 100}%` }}
                    />
                    <div
                      className="bg-red-500 transition-all duration-500"
                      style={{ width: `${(mergedStudents.filter((s) => s.status === "Absent").length / mergedStudents.length) * 100}%` }}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Student Attendance List */}
            <div className="divide-y divide-slate-100">
              {filteredStudents.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-3 hover:bg-slate-50/50 px-2 rounded-xl transition-colors">
                  <div className="flex items-center gap-3">
                    <span className="w-8 font-mono text-xs text-slate-400 font-semibold">#{s.rollNo}</span>
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{s.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono">
                        {s.id}
                        {s.timeIn && s.timeIn !== "--" ? ` • In: ${s.timeIn}` : ""}
                        {s.timeOut && s.timeOut !== "--" ? ` / Out: ${s.timeOut}` : ""}
                        {s.gateSource === "rfid_esp32" ? " • CoRFID" : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleAttendance(s.id, "Present")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        s.status === "Present"
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Present
                    </button>
                    <button
                      onClick={() => toggleAttendance(s.id, "Late")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        s.status === "Late"
                          ? "bg-amber-500 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Late
                    </button>
                    <button
                      onClick={() => toggleAttendance(s.id, "Absent")}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        s.status === "Absent"
                          ? "bg-red-600 text-white shadow-2xs"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      Absent
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: SEND SUBJECT HOMEWORK (Subject Submission & Class Tracker)
         ========================================================================= */}
      {activeTab === "send-homework" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Send Subject Homework Form (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-brand-600">
                  <Send className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 font-heading">
                  Send Subject Homework
                </h2>
              </div>

              <form onSubmit={handleSubmitSubjectHomework} className="space-y-4 text-xs">
                <div>
                  <label className="block mb-1.5 font-semibold text-slate-700">Select Class *</label>
                  <select
                    value={subjectHwData.className}
                    onChange={(e) => setSubjectHwData({ ...subjectHwData, className: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-brand-500 focus:outline-none bg-white"
                  >
                    {ALL_CLASSES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1.5 font-semibold text-slate-700">Select Subject *</label>
                  <select
                    value={subjectHwData.subject}
                    onChange={(e) => setSubjectHwData({ ...subjectHwData, subject: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-brand-500 focus:outline-none bg-white"
                  >
                    {ALL_SUBJECTS.map((sub) => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block mb-1.5 font-semibold text-slate-700">
                    Assignment Description & Questions *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="e.g. Complete Exercise 4.2, Questions 1–5 in notebook."
                    value={subjectHwData.content}
                    onChange={(e) => setSubjectHwData({ ...subjectHwData, content: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block mb-1.5 font-semibold text-slate-700">Submission Due Date</label>
                  <input
                    type="text"
                    placeholder="e.g. Tomorrow or Friday"
                    value={subjectHwData.dueDate}
                    onChange={(e) => setSubjectHwData({ ...subjectHwData, dueDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-brand-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingHw}
                  className="w-full rounded-xl bg-brand-600 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-50 transition-colors shadow-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  {isSubmittingHw ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting to Database...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Submit Subject Homework</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Right Column: Today's Submitted Subject Tasks (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 font-heading">
                    Today's Submitted Tasks ({assignedClass})
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Curriculum tasks submitted by all subject teachers for today
                  </p>
                </div>

                <button
                  onClick={() => setShowHomeworkModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-2xs cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>Review & WhatsApp</span>
                </button>
              </div>

              <div className="space-y-3">
                {homeworkList.map((hw, idx) => (
                  <div
                    key={hw.id || idx}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs hover:border-slate-300 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 border border-blue-100">
                          {hw.subject}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          By: {hw.teacher || "Subject Faculty"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400 font-medium">Due: {hw.dueDate}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const r = await fetch(`/api/homework?class=${encodeURIComponent(assignedClass)}&subject=${encodeURIComponent(hw.subject)}&date=${todayIsoKey}`, { method: "DELETE" });
                              if (!r.ok) throw new Error("Failed to delete homework");
                            } catch (err) {
                              alert(err.message);
                            }
                          }}
                          className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <p className="mt-2 text-xs font-medium text-slate-800 leading-relaxed">
                      {hw.title}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <TeacherErpModules
        activeTab={activeTab}
        profile={profile}
        students={mergedStudents}
        overallAttByKey={overallAttByKey}
        assignedClass={assignedClass}
        onClassChange={setSelectedClass}
      />

      <StudentFormModal
        open={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingStudent(null);
        }}
        defaultClass={assignedClass}
        allowClassEdit={true}
        initialData={editingStudent}
        onSaved={(data, isEdit) => {
          if (!isEdit && data?.student) {
            setCreatedStudentNotice({
              uid: data.uid || data.student.uid,
              id: data.student.studentId,
              name: data.student.fullName,
              class: data.student.class,
              phone: data.student.phone,
              password: data.student.password
            });
          }
        }}
      />

      <BulkSheetImporter
        open={showSheetModal}
        onClose={() => setShowSheetModal(false)}
        mode="students"
        defaultClass={assignedClass}
        onImported={() => {}}
      />

      {/* =========================================================================
          MODAL: DAILY HOMEWORK REVIEW & WHATSAPP BROADCAST
         ========================================================================= */}
      {showHomeworkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-5 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 bg-slate-50/75 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 font-heading">
                      Daily Homework Review & WhatsApp Broadcast
                    </h2>
                    <span className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      WhatsApp Broadcast Active
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Kamla Devi Shikshan Sansthan • {assignedClass} • {students.length} Enrolled Students
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowHomeworkModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="overflow-y-auto p-5 space-y-6">
              {/* Broadcast Result Banner if available */}
              {broadcastResult && (
                <div
                  className={`rounded-xl border p-4 text-xs transition-all ${
                    broadcastResult.success
                      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                      : "border-amber-200 bg-amber-50 text-amber-950"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      {broadcastResult.success ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        {broadcastResult.success ? (
                          <>
                            <p className="font-bold text-sm text-emerald-950">
                              Homework sabhi bacho ko send ho gaya hai! 🎉
                            </p>
                            <p className="mt-1 leading-relaxed text-emerald-800">
                              Kamla Devi Shikshan Sansthan ({assignedClass}) ke {broadcastResult.sentCount || students.length} enrolled bacho ke parents ke WhatsApp par aaj ka homework successfully deliver ho gaya hai.
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="font-bold text-sm text-amber-950">
                              WhatsApp Dispatch Notice ({broadcastResult.sentCount || 0}/{broadcastResult.total || students.length} sent)
                            </p>
                            <p className="mt-1 leading-relaxed text-amber-800">
                              {broadcastResult.error ||
                                broadcastResult.results?.find((r) => !r.success)?.error ||
                                "Template approval pending on WhatsApp API portal, or recipient numbers need verification."}
                            </p>
                          </>
                        )}

                        {/* Direct WhatsApp Web Fallback Button */}
                        {broadcastResult.fallbackMessage && (
                          <div className="mt-3 flex items-center gap-2">
                            <a
                              href={`https://wa.me/?text=${encodeURIComponent(broadcastResult.fallbackMessage)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 shadow-xs transition-colors"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                              <span>Share via WhatsApp Web Directly</span>
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Left: Homework List by Subject (7 cols) */}
                <div className="lg:col-span-7 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-heading">
                      Subject-Wise Daily Tasks ({homeworkList.length})
                    </h3>
                    <span className="text-[11px] text-slate-400">Class {assignedClass}</span>
                  </div>

                  <div className="space-y-2.5">
                    {homeworkList.map((hw, idx) => (
                      <div
                        key={hw.id || idx}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs hover:border-slate-300 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-bold text-brand-700 border border-blue-100">
                            {hw.subject}
                          </span>
                          <span className="text-[11px] text-slate-400 font-medium">Due: {hw.dueDate}</span>
                        </div>
                        <p className="mt-2 text-xs font-medium text-slate-800 leading-relaxed">
                          {hw.title}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Live WhatsApp Message Preview (5 cols) */}
                <div className="lg:col-span-5 flex flex-col">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 font-heading mb-3">
                    Parent WhatsApp Message Preview
                  </h3>

                  {/* Simulated WhatsApp Phone Bubble matching CoApexAI School ERP Template */}
                  <div className="rounded-2xl border border-emerald-200 bg-[#EFEAE2] p-3.5 shadow-xs flex-1 flex flex-col justify-between">
                    <div className="rounded-xl bg-white p-3.5 shadow-xs border border-slate-200/80 text-[11px] text-slate-800 space-y-2 leading-relaxed">
                      <p className="font-bold text-slate-900 border-b border-slate-100 pb-1.5 flex items-center justify-between">
                        <span>🏫 Kamla Devi Shikshan Sansthan</span>
                        <span className="text-[9px] text-slate-400 font-normal">UTILITY</span>
                      </p>

                      <p className="font-bold text-emerald-800">
                        📚 Daily Homework Update
                      </p>

                      <p className="text-slate-600">
                        Dear Parent, 👋<br />
                        The following homework has been assigned to your child today:
                      </p>

                      <div className="rounded-lg bg-slate-50 p-2 text-[10.5px] border border-slate-100 space-y-0.5 font-medium">
                        <p>👨‍🎓 <strong>Student:</strong> {previewStudent.name}</p>
                        <p>👨 <strong>Father's Name:</strong> {previewStudent.fatherName || "Parent / Guardian"}</p>
                        <p>🏷️ <strong>Class:</strong> {previewStudent.class || assignedClass} | <strong>Roll No:</strong> {previewStudent.rollNo || "N/A"}</p>
                        <p>📅 <strong>Date:</strong> {formattedErpDate}</p>
                      </div>

                      <p className="font-bold text-slate-900 pt-1">📝 Subject-wise Homework:</p>

                      <p className="text-[10.5px] text-slate-700 leading-relaxed max-h-40 overflow-y-auto pr-1 rounded-md bg-slate-50/70 p-2 border border-slate-100">
                        {homeworkList.map((hw) => `${hw.subject}: ${hw.title}`).join(" • ")}
                      </p>

                      <p className="text-[10px] text-slate-600 pt-1 border-t border-slate-100">
                        📌 Kindly ensure that {previewFirstName} completes the assigned work and brings the required notebooks to school.
                      </p>

                      <p className="text-[10px] text-slate-600">
                        Thank you for your cooperation. 🤝
                      </p>

                      <div className="text-[9.5px] text-slate-400 pt-1">
                        <span>Powered by CoApexAI</span>
                      </div>
                    </div>

                    <div className="mt-3 text-center">
                      <span className="text-[10px] text-slate-500 font-medium">
                        Official School Communication • Kamla Devi Shikshan Sansthan
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 bg-slate-50/75 shrink-0">
              <div className="text-xs text-slate-500">
                Target: <strong>{students.length} students</strong> enrolled in <strong>{assignedClass}</strong>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowHomeworkModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Close
                </button>

                <button
                  type="button"
                  disabled={isBroadcasting || homeworkList.length === 0 || students.length === 0}
                  onClick={handleApproveAndBroadcast}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 transition-all active:scale-95 cursor-pointer"
                >
                  {isBroadcasting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending to Parents via WhatsApp...</span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      <span>Approve & Broadcast to WhatsApp</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
