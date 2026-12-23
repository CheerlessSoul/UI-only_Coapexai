"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";
import MasterAdminTeamModules from "@/components/admin/MasterAdminTeamModules";
import { useAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import {
  ALL_CLASSES,
  dbDelete,
  dbGet,
  dbPatch,
  dbSet,
  flattenStudents,
  generateDefaultPassword,
  getSchoolIdCode,
  logSystemActivity,
  objectToList,
  SCHOOL_ID,
  SCHOOL_NAME,
  SCHOOL_SESSION
} from "@/lib/erpDb";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Edit2,
  GraduationCap,
  Home,
  KeyRound,
  Loader2,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Users,
  X
} from "lucide-react";

const VALID_ADMIN_TABS = ["home", "add-account", "manage-accounts", "schools", "employees", "tasks", "profile"];

const POWER_DEFINITIONS = [
  { key: "canAddSchool", label: "Add & Edit Partner Schools" },
  { key: "canCreatePrincipal", label: "Create & Assign Principal IDs" },
  { key: "canManageAccounts", label: "Manage & Edit All App Accounts" },
  { key: "canManageAdmins", label: "Create Admin Accounts & Customize Powers" },
  { key: "canViewSchoolData", label: "Inspect School Students & Teachers" },
  { key: "canManageHardware", label: "Manage CoRFID Gates & Hardware" }
];

const DEFAULT_OWNER_POWERS = {
  canAddSchool: true,
  canCreatePrincipal: true,
  canManageAccounts: true,
  canManageAdmins: true,
  canViewSchoolData: true,
  canManageHardware: true
};

const DEFAULT_MANAGER_POWERS = {
  canAddSchool: true,
  canCreatePrincipal: true,
  canManageAccounts: true,
  canManageAdmins: false,
  canViewSchoolData: true,
  canManageHardware: true
};

function AdminTabSync({ onTab }) {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  useEffect(() => {
    if (tabParam && VALID_ADMIN_TABS.includes(tabParam)) {
      onTab(tabParam);
    }
  }, [tabParam, onTab]);
  return null;
}

export default function MasterAdminDashboard() {
  const { profile, updateProfileLocal } = useAuth();
  const [activeTab, setActiveTab] = useState("home");
  const [banner, setBanner] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Live RTDB Data
  const [schoolsMap, setSchoolsMap] = useState({});
  const [configsMap, setConfigsMap] = useState({});
  const [allFaculty, setAllFaculty] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [employeesList, setEmployeesList] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({});
  const [examResultsMap, setExamResultsMap] = useState({});
  const [invoicesList, setInvoicesList] = useState([]);

  // Schools Tab Drill-Down State
  const [selectedSchool, setSelectedSchool] = useState(null);
  const [schoolViewMode, setSchoolViewMode] = useState("students"); // "students" | "teachers"
  const [schoolSearch, setSchoolSearch] = useState("");
  const [memberSearch, setMemberSearch] = useState("");

  // Add Account Tab Mode & Forms
  const [addSection, setAddSection] = useState("admin"); // "admin" | "school" | "principal"
  const [adminForm, setAdminForm] = useState({
    name: "",
    role: "employee",
    designation: "Company Manager",
    department: "School Onboarding",
    city: "",
    phone: "",
    email: "",
    password: "",
    permissions: { ...DEFAULT_MANAGER_POWERS }
  });
  const [schoolForm, setSchoolForm] = useState({
    name: "",
    city: "",
    address: "",
    board: "CBSE",
    session: SCHOOL_SESSION,
    phone: "",
    email: "",
    gateCount: 1,
    status: "Active",
    createPrincipal: true,
    principalName: "",
    principalPhone: "",
    principalEmail: "",
    principalPassword: ""
  });
  const [principalForm, setPrincipalForm] = useState({
    schoolId: "",
    name: "",
    phone: "",
    email: "",
    qualification: "M.Ed / Ph.D",
    password: ""
  });
  const [savingAdd, setSavingAdd] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedCred, setCopiedCred] = useState(false);

  // Manage Accounts Tab State
  const [accountFilter, setAccountFilter] = useState("all"); // "all" | "admin" | "principal" | "teacher" | "student"
  const [accountSearch, setAccountSearch] = useState("");
  const [editingAccount, setEditingAccount] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  // Profile Tab State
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
      onValue(ref(database, "schools"), (snap) => setSchoolsMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "schoolConfig"), (snap) => setConfigsMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "faculty"), (snap) => setAllFaculty(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "students"), (snap) => setAllStudents(flattenStudents(snap.exists() ? snap.val() : {}))),
      onValue(ref(database, "employees"), (snap) => setEmployeesList(objectToList(snap.exists() ? snap.val() : null))),
      onValue(ref(database, "studentAttendance"), (snap) => setAttendanceMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "examResults"), (snap) => setExamResultsMap(snap.exists() ? snap.val() : {})),
      onValue(ref(database, "fees/invoices"), (snap) => setInvoicesList(objectToList(snap.exists() ? snap.val() : null)))
    ];
    return () => unsubs.forEach((fn) => fn());
  }, []);

  useEffect(() => {
    if (profile) {
      setSelfForm({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        designation: profile.designation || (profile.role === "master" ? "Owner" : "Manager"),
        department: profile.department || "CoApexAI HQ",
        city: profile.city || "",
        photoURL: profile.photoURL || ""
      });
    }
  }, [profile]);

  const myPowers = useMemo(() => {
    if (profile?.role === "master" && !profile?.permissions) return DEFAULT_OWNER_POWERS;
    return profile?.permissions || (profile?.role === "master" ? DEFAULT_OWNER_POWERS : DEFAULT_MANAGER_POWERS);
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

  // Merge registered schools + schoolConfig so existing KDSS001 always shows cleanly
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
          session: cfg.session || SCHOOL_SESSION,
          phone: cfg.helpline || "",
          email: cfg.email || "",
          status: "Active",
          gateCount: Number(cfg.gateCount || 1)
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
        board: "CBSE",
        session: SCHOOL_SESSION,
        status: "Active",
        gateCount: 1
      };
    }
    return Object.entries(merged)
      .map(([key, val]) => ({
        id: key,
        schoolId: val.schoolId || key,
        schoolCode: val.schoolCode || getSchoolIdCode(val.name || SCHOOL_NAME),
        ...val
      }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [schoolsMap, configsMap, allStudents.length, allFaculty.length]);

  useEffect(() => {
    if (!principalForm.schoolId && schools.length > 0) {
      setPrincipalForm((prev) => ({ ...prev, schoolId: schools[0].schoolId }));
    }
  }, [schools, principalForm.schoolId]);

  // Compute live performance metrics per school from Firebase data
  const schoolMetrics = useMemo(() => {
    // Flatten examResults map for average score lookup
    const flatExams = [];
    for (const [k1, v1] of Object.entries(examResultsMap || {})) {
      if (!v1 || typeof v1 !== "object") continue;
      for (const [k2, v2] of Object.entries(v1)) {
        if (v2 && typeof v2 === "object" && ("total" in v2 || "theory" in v2)) {
          flatExams.push(v2);
        } else if (v2 && typeof v2 === "object") {
          for (const rec of Object.values(v2)) {
            if (rec && typeof rec === "object") flatExams.push(rec);
          }
        }
      }
    }

    return schools.map((sch) => {
      const sid = sch.schoolId || sch.id;
      const schStudents = allStudents.filter((s) => (s.schoolId || SCHOOL_ID) === sid);
      const schFaculty = allFaculty.filter((f) => (f.schoolId || SCHOOL_ID) === sid);
      const schStudentIds = new Set();
      schStudents.forEach((s) => {
        if (s.studentId) schStudentIds.add(String(s.studentId));
        if (s.id) schStudentIds.add(String(s.id));
        if (s.uid) schStudentIds.add(String(s.uid));
      });

      // Attendance rate for this school
      const schAttDays = attendanceMap?.[sid] || {};
      let attTotal = 0;
      let attPresent = 0;
      for (const dayObj of Object.values(schAttDays)) {
        if (!dayObj || typeof dayObj !== "object") continue;
        for (const rec of Object.values(dayObj)) {
          if (!rec?.status || rec.status === "Pending") continue;
          attTotal += 1;
          if (rec.status === "Present" || rec.status === "Late") attPresent += 1;
        }
      }
      const attendancePct = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : 0;

      // Exam average % for students of this school
      const schExams = flatExams.filter((r) => schStudentIds.has(String(r.studentId)));
      let examPct = 0;
      if (schExams.length > 0) {
        const sumPct = schExams.reduce((acc, r) => {
          const maxM = Math.max(1, Number(r.maxMarks || 100));
          return acc + (Number(r.total || 0) / maxM) * 100;
        }, 0);
        examPct = Math.round(sumPct / schExams.length);
      }

      // Fee collection % for students of this school
      const schInvoices = invoicesList.filter((inv) => schStudentIds.has(String(inv.studentId)));
      const paidInv = schInvoices.filter((inv) => inv.status === "paid").length;
      const feePct = schInvoices.length > 0 ? Math.round((paidInv / schInvoices.length) * 100) : 0;

      const activeMetrics = [attendancePct, examPct, feePct].filter((v) => v > 0);
      const overallPct =
        activeMetrics.length > 0
          ? Math.round(activeMetrics.reduce((a, b) => a + b, 0) / activeMetrics.length)
          : 0;

      const linkedPrincipal = schFaculty.find((f) => String(f.role || "").toLowerCase() === "principal");

      return {
        ...sch,
        studentCount: schStudents.length,
        teacherCount: schFaculty.length,
        principalName: linkedPrincipal?.fullName || linkedPrincipal?.name || sch.principalName || "Not Assigned",
        principalId: linkedPrincipal?.teacherId || sch.principalId || "",
        attendancePct,
        examPct,
        feePct,
        overallPct
      };
    });
  }, [schools, allStudents, allFaculty, attendanceMap, examResultsMap, invoicesList]);

  // Unified Accounts list across the entire application for Manage Accounts
  const unifiedAccounts = useMemo(() => {
    const admins = employeesList
      .filter((e) => {
        const r = String(e.role || "").toLowerCase();
        return r === "master" || r === "employee";
      })
      .map((e) => ({
        accountType: "admin",
        key: `admin_${e.id}`,
        uid: e.id,
        displayId: e.employeeId || e.id,
        name: e.fullName || e.name || "Admin",
        roleLabel: e.role === "master" ? "Owner (Master)" : "Company Manager",
        subLabel: `${e.designation || "Admin"} • ${e.department || "CoApexAI"}`,
        email: e.email || "",
        phone: e.phone || "",
        status: e.status || "Active",
        raw: e
      }));

    const facultyRows = allFaculty.map((f) => {
      const isP = String(f.role || "").toLowerCase() === "principal";
      return {
        accountType: isP ? "principal" : "teacher",
        key: `fac_${f.id}`,
        uid: f.id,
        displayId: f.teacherId || f.id,
        name: f.fullName || f.name || "Faculty",
        roleLabel: isP ? "Principal" : "Teacher",
        subLabel: `${f.schoolName || f.schoolId || SCHOOL_NAME} • ${isP ? "School Head" : f.assignedClass || "Subject Teacher"}`,
        email: f.email || "",
        phone: f.phone || "",
        status: f.status || "Active",
        raw: f
      };
    });

    const studentRows = allStudents.map((s) => ({
      accountType: "student",
      key: `stu_${s.uid}`,
      uid: s.uid,
      displayId: s.studentId || s.studentCode || s.uid,
      name: s.fullName || s.name || "Student",
      roleLabel: "Student",
      subLabel: `${s.schoolName || SCHOOL_NAME} • ${s.class || "Unassigned"} (Roll #${s.rollNo || "-"})`,
      email: s.email || "",
      phone: s.phone || s.whatsapp || "",
      status: s.status || "active",
      raw: s
    }));

    return [...admins, ...facultyRows, ...studentRows];
  }, [employeesList, allFaculty, allStudents]);

  const filteredAccounts = useMemo(() => {
    const q = accountSearch.toLowerCase().trim();
    return unifiedAccounts.filter((acc) => {
      const matchesType = accountFilter === "all" || acc.accountType === accountFilter;
      const matchesSearch =
        !q ||
        String(acc.name || "").toLowerCase().includes(q) ||
        String(acc.displayId || "").toLowerCase().includes(q) ||
        String(acc.email || "").toLowerCase().includes(q) ||
        String(acc.phone || "").toLowerCase().includes(q) ||
        String(acc.subLabel || "").toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [unifiedAccounts, accountFilter, accountSearch]);

  const handleCopyCredentials = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedCred(true);
    setTimeout(() => setCopiedCred(false), 2000);
  };

  const getPortalUrlForAccount = (cred) => {
    const label = `${cred?.type || ""} ${cred?.role || ""}`.toLowerCase();
    if (label.includes("student")) return "/dashboard";
    if (label.includes("teacher") || label.includes("principal")) return "/teacher/dashboard";
    if (label.includes("master") || label.includes("owner")) return "/admin/dashboard";
    return "/manager/dashboard";
  };

  const getWhatsAppShareLink = (cred) => {
    const portalUrl = getPortalUrlForAccount(cred);
    const text = `Hello ${cred.name},\nYour ${cred.type} for ${cred.schoolName} has been created on CoApexAI.\n\nLogin Portal: ${portalUrl}\nLogin ID: ${cred.id}\nPassword: ${cred.password}`;
    const digits = String(cred.phone || "").replace(/[^0-9]/g, "");
    const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  // Add Admin Account Submit
  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    if (!myPowers.canManageAdmins) {
      return showError("Your account does not have permission to create Admin accounts.");
    }
    setSavingAdd(true);
    try {
      const cleanName = adminForm.name.trim();
      if (!cleanName) throw new Error("Full Name is required.");
      const existingIds = new Set(employeesList.map((m) => String(m.employeeId || m.id).toUpperCase()));
      const prefix = adminForm.role === "master" ? "OWN" : "MGR";
      let empId = "";
      for (let i = 101; i <= 999; i++) {
        const candidate = `${prefix}${i}`;
        if (!existingIds.has(candidate)) {
          empId = candidate;
          break;
        }
      }
      if (!empId) empId = `${prefix}${String(Date.now()).slice(-4)}`;

      const resolvedPassword = String(adminForm.password || "").trim() || generateDefaultPassword(cleanName);
      const record = {
        id: empId,
        employeeId: empId,
        name: cleanName,
        fullName: cleanName,
        role: adminForm.role === "master" ? "master" : "employee",
        designation: adminForm.designation || (adminForm.role === "master" ? "Owner" : "Manager"),
        department: adminForm.department || "Company Operations",
        city: adminForm.city || "HQ",
        phone: adminForm.phone || "",
        email: adminForm.email || `${empId.toLowerCase()}@coapexai.com`,
        password: resolvedPassword,
        permissions: adminForm.permissions,
        status: "Active",
        createdAt: Date.now()
      };

      await dbSet(`employees/${empId}`, record);
      await logSystemActivity({
        actorId: profile?.employeeId || profile?.uid || "master",
        actorName: profile?.name || "Master Admin",
        role: profile?.role || "master",
        action: "CREATE_ADMIN_ACCOUNT",
        target: `${empId} (${record.role})`
      });

      setCreatedCredentials({
        type: record.role === "master" ? "Owner Admin Account" : "Manager Admin Account",
        id: empId,
        password: resolvedPassword,
        name: cleanName,
        schoolName: "CoApexAI Company HQ",
        phone: record.phone
      });
      setAdminForm({
        name: "",
        role: "employee",
        designation: "Company Manager",
        department: "School Onboarding",
        city: "",
        phone: "",
        email: "",
        password: "",
        permissions: { ...DEFAULT_MANAGER_POWERS }
      });
      notify(`Created Admin account ${empId} (${cleanName}).`);
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingAdd(false);
    }
  };

  // Add School Submit
  const handleCreateSchool = async (e) => {
    e.preventDefault();
    if (!myPowers.canAddSchool) {
      return showError("Your account does not have permission to add schools.");
    }
    setSavingAdd(true);
    try {
      const res = await fetch("/api/schools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(schoolForm)
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to register school");

      if (data.principal) {
        setCreatedCredentials({
          type: "Principal ID",
          id: data.principal.teacherId,
          password: data.principal.password,
          name: data.principal.fullName,
          schoolName: data.school?.name,
          phone: data.principal.phone
        });
      }
      setSchoolForm({
        name: "",
        city: "",
        address: "",
        board: "CBSE",
        session: SCHOOL_SESSION,
        phone: "",
        email: "",
        gateCount: 1,
        status: "Active",
        createPrincipal: true,
        principalName: "",
        principalPhone: "",
        principalEmail: "",
        principalPassword: ""
      });
      notify(`Added school "${data.school?.name}" (${data.school?.schoolId}).`);
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingAdd(false);
    }
  };

  // Create Principal ID Submit
  const handleCreatePrincipal = async (e) => {
    e.preventDefault();
    if (!myPowers.canCreatePrincipal) {
      return showError("Your account does not have permission to create Principal IDs.");
    }
    setSavingAdd(true);
    try {
      const targetSchool = schools.find((s) => s.schoolId === principalForm.schoolId) || schools[0];
      const schoolId = targetSchool?.schoolId || principalForm.schoolId || SCHOOL_ID;
      const schoolName = targetSchool?.name || SCHOOL_NAME;

      const res = await fetch("/api/faculty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: principalForm.name,
          phone: principalForm.phone,
          email: principalForm.email,
          qualification: principalForm.qualification,
          password: principalForm.password,
          role: "principal",
          designation: "Principal",
          department: "Administration",
          schoolId,
          schoolName
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed to create Principal ID");

      const pRecord = data.teacher;
      await fetch("/api/schools", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolId,
          principalId: pRecord.teacherId,
          principalName: pRecord.fullName,
          principalEmail: pRecord.email
        })
      });

      setCreatedCredentials({
        type: "Principal ID",
        id: pRecord.teacherId,
        password: pRecord.password,
        name: pRecord.fullName,
        schoolName,
        phone: pRecord.phone
      });
      setPrincipalForm({
        schoolId,
        name: "",
        phone: "",
        email: "",
        qualification: "M.Ed / Ph.D",
        password: ""
      });
      notify(`Created Principal ID ${pRecord.teacherId} for ${schoolName}.`);
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingAdd(false);
    }
  };

  // Manage Accounts: Open Edit Modal
  const openEditAnyAccount = (acc) => {
    setEditingAccount(acc);
    if (acc.accountType === "admin") {
      const r = acc.raw;
      setEditForm({
        name: r.fullName || r.name || "",
        role: r.role === "master" ? "master" : "employee",
        designation: r.designation || "",
        department: r.department || "",
        city: r.city || "",
        email: r.email || "",
        phone: r.phone || "",
        status: r.status || "Active",
        password: "",
        permissions: r.permissions || (r.role === "master" ? { ...DEFAULT_OWNER_POWERS } : { ...DEFAULT_MANAGER_POWERS })
      });
    } else if (acc.accountType === "principal" || acc.accountType === "teacher") {
      const r = acc.raw;
      setEditForm({
        name: r.fullName || r.name || "",
        role: acc.accountType,
        schoolId: r.schoolId || SCHOOL_ID,
        schoolName: r.schoolName || SCHOOL_NAME,
        assignedClass: r.assignedClass || "None",
        designation: r.designation || "",
        department: r.department || "",
        qualification: r.qualification || "",
        experience: r.experience || "",
        salary: r.salary || "",
        leaveBalance: r.leaveBalance ?? 12,
        email: r.email || "",
        phone: r.phone || "",
        status: r.status || "Active",
        password: ""
      });
    } else {
      const r = acc.raw;
      setEditForm({
        name: r.fullName || r.name || "",
        class: r.class || "Class 5th",
        section: r.section || "A",
        rollNo: r.rollNo || r.rollNumber || "",
        srNumber: r.srNumber || "",
        schoolId: r.schoolId || SCHOOL_ID,
        schoolName: r.schoolName || SCHOOL_NAME,
        fatherName: r.fatherName || "",
        motherName: r.motherName || "",
        dob: r.dob || "",
        gender: r.gender || "Not specified",
        phone: r.phone || r.whatsapp || "",
        emergencyContact: r.emergencyContact || "",
        email: r.email || "",
        address: r.address || "",
        bloodGroup: r.bloodGroup || "",
        medicalInfo: r.medicalInfo || "",
        wallet: Number(r.wallet ?? 0),
        status: r.status || "active",
        password: ""
      });
    }
  };

  // Manage Accounts: Save Any Account Changes
  const handleSaveEditedAccount = async (e) => {
    e.preventDefault();
    if (!editingAccount) return;
    setSavingEdit(true);
    try {
      const { accountType, uid, raw } = editingAccount;
      if (accountType === "admin") {
        const patch = {
          name: editForm.name,
          fullName: editForm.name,
          role: editForm.role,
          designation: editForm.designation,
          department: editForm.department,
          city: editForm.city,
          email: editForm.email,
          phone: editForm.phone,
          status: editForm.status,
          permissions: editForm.permissions
        };
        if (String(editForm.password || "").trim()) {
          patch.password = String(editForm.password).trim();
        }
        await dbPatch(`employees/${uid}`, patch);
      } else if (accountType === "principal" || accountType === "teacher") {
        const targetSchool = schools.find((s) => s.schoolId === editForm.schoolId);
        const res = await fetch("/api/faculty", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: uid,
            name: editForm.name,
            fullName: editForm.name,
            role: editForm.role,
            schoolId: editForm.schoolId,
            schoolName: targetSchool?.name || editForm.schoolName || SCHOOL_NAME,
            assignedClass: editForm.role === "principal" ? "All Classes" : editForm.assignedClass,
            isClassTeacher: editForm.role === "teacher" && editForm.assignedClass !== "None",
            designation: editForm.designation,
            department: editForm.department,
            qualification: editForm.qualification,
            experience: editForm.experience,
            salary: editForm.salary,
            leaveBalance: Number(editForm.leaveBalance ?? 12),
            email: editForm.email,
            phone: editForm.phone,
            status: editForm.status,
            password: editForm.password
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update faculty account");
      } else {
        const targetSchool = schools.find((s) => s.schoolId === editForm.schoolId);
        const res = await fetch("/api/students", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid,
            parentKey: raw.parentKey || null,
            ...editForm,
            schoolName: targetSchool?.name || editForm.schoolName || SCHOOL_NAME
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to update student account");
      }

      await logSystemActivity({
        actorId: profile?.employeeId || profile?.uid || "master",
        actorName: profile?.name || "Master Admin",
        role: profile?.role || "master",
        action: "EDIT_ACCOUNT",
        target: `${editingAccount.displayId} (${accountType})`
      });
      setEditingAccount(null);
      notify(`Updated ${editForm.name} successfully.`);
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteAccount = async (acc) => {
    if (!confirm(`Permanently delete ${acc.name} (${acc.displayId})?`)) return;
    try {
      if (acc.accountType === "admin") {
        await dbDelete(`employees/${acc.uid}`);
      } else if (acc.accountType === "principal" || acc.accountType === "teacher") {
        const res = await fetch(`/api/faculty?id=${encodeURIComponent(acc.uid)}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete faculty");
      } else {
        const q = new URLSearchParams({
          uid: acc.uid,
          ...(acc.raw?.parentKey ? { parentKey: acc.raw.parentKey } : {})
        });
        const res = await fetch(`/api/students?${q.toString()}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete student");
      }
      notify(`Deleted account ${acc.displayId}.`);
    } catch (err) {
      showError(err.message);
    }
  };

  // Profile Tab: Upload avatar photo
  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSide = 256;
        const scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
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
      const targetKey = profile?.employeeId || profile?.uid || "OWN-MASTER";
      const payload = {
        id: targetKey,
        employeeId: targetKey,
        name: selfForm.name.trim(),
        fullName: selfForm.name.trim(),
        email: selfForm.email.trim(),
        phone: selfForm.phone.trim(),
        designation: selfForm.designation.trim(),
        department: selfForm.department.trim(),
        city: selfForm.city.trim(),
        photoURL: selfForm.photoURL.trim(),
        role: profile?.role || "master",
        permissions: myPowers,
        updatedAt: Date.now()
      };
      await dbPatch(`employees/${targetKey}`, payload);
      updateProfileLocal({
        name: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        designation: payload.designation,
        department: payload.department,
        city: payload.city,
        photoURL: payload.photoURL
      });
      notify("Profile saved and updated live across the portal.");
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangeSelfPassword = async (e) => {
    e.preventDefault();
    if (!pwForm.next || pwForm.next.length < 4) {
      return showError("New password must be at least 4 characters.");
    }
    if (pwForm.next !== pwForm.confirm) {
      return showError("New password and confirm password do not match.");
    }
    setSavingPw(true);
    try {
      const targetKey = profile?.employeeId || profile?.uid || "OWN-MASTER";
      const existing = await dbGet(`employees/${targetKey}`);
      const storedPass = existing?.password || (profile?.uid === "demo-master-uid" ? "admin123" : "");
      if (storedPass && pwForm.current !== storedPass) {
        throw new Error("Current password is incorrect.");
      }
      await dbPatch(`employees/${targetKey}`, {
        id: targetKey,
        employeeId: targetKey,
        name: profile?.name || selfForm.name,
        fullName: profile?.name || selfForm.name,
        email: profile?.email || selfForm.email,
        role: profile?.role || "master",
        password: pwForm.next
      });
      setPwForm({ current: "", next: "", confirm: "" });
      notify("Password updated successfully.");
    } catch (err) {
      showError(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  // Switch sidebar tab helper (ensures selectedSchool drill-down exits if user picks another tab)
  const handleTabSwitch = useCallback((tab) => {
    setSelectedSchool(null);
    setActiveTab(tab);
  }, []);

  const hideSidebar = activeTab === "schools" && Boolean(selectedSchool);

  // Drill-down school members
  const selectedSchoolStudents = useMemo(() => {
    if (!selectedSchool) return [];
    const sid = selectedSchool.schoolId || selectedSchool.id;
    const q = memberSearch.toLowerCase().trim();
    return allStudents
      .filter((s) => (s.schoolId || SCHOOL_ID) === sid)
      .filter(
        (s) =>
          !q ||
          String(s.fullName || s.name || "").toLowerCase().includes(q) ||
          String(s.class || "").toLowerCase().includes(q) ||
          String(s.studentId || s.studentCode || s.uid || "").toLowerCase().includes(q)
      );
  }, [selectedSchool, allStudents, memberSearch]);

  const selectedSchoolTeachers = useMemo(() => {
    if (!selectedSchool) return [];
    const sid = selectedSchool.schoolId || selectedSchool.id;
    const q = memberSearch.toLowerCase().trim();
    return allFaculty
      .filter((f) => (f.schoolId || SCHOOL_ID) === sid)
      .filter(
        (f) =>
          !q ||
          String(f.fullName || f.name || "").toLowerCase().includes(q) ||
          String(f.teacherId || f.id || "").toLowerCase().includes(q) ||
          String(f.assignedClass || "").toLowerCase().includes(q) ||
          String(f.designation || "").toLowerCase().includes(q)
      );
  }, [selectedSchool, allFaculty, memberSearch]);

  // Max value for graph bar scaling
  const maxHeadcount = Math.max(1, ...schoolMetrics.map((m) => Math.max(m.studentCount, m.teacherCount, 1)));
  const avgNetworkPerformance =
    schoolMetrics.length > 0
      ? Math.round(schoolMetrics.reduce((acc, s) => acc + s.overallPct, 0) / schoolMetrics.length)
      : 0;

  return (
    <PortalLayout
      requiredRoles={["master"]}
      sectionName="CoApexAI Master Admin"
      activeTab={activeTab}
      onTabChange={handleTabSwitch}
      hideSidebar={hideSidebar}
    >
      <Suspense fallback={null}>
        <AdminTabSync onTab={setActiveTab} />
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
          TAB 1: HOME (School Count, Growth Graph & Performance Analytics)
         ===================================================================== */}
      {activeTab === "home" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-[#DCE8FF] bg-gradient-to-r from-white via-white to-[#EEF4FF] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold text-[#071430] font-heading">
                CoApexAI Master Control
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Welcome, <span className="font-semibold text-slate-800">{profile?.name}</span> ({profile?.role === "master" ? "Owner" : "Manager"})
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddSection("school");
                  setActiveTab("add-account");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0156FF] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0038B8] cursor-pointer"
              >
                <Building2 className="h-3.5 w-3.5" /> Add School & Principal
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("schools")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE8FF] bg-white px-3.5 py-2 text-xs font-bold text-[#0156FF] hover:bg-[#EEF4FF] cursor-pointer"
              >
                View All Schools &rarr;
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Listed Schools</p>
              <p className="mt-1 text-2xl font-bold text-[#0156FF] font-heading">{schoolMetrics.length}</p>
              <p className="mt-1 text-[11px] text-slate-400">Active Registered Tenants</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Total Students</p>
              <p className="mt-1 text-2xl font-bold text-emerald-600 font-heading">{allStudents.length}</p>
              <p className="mt-1 text-[11px] text-slate-400">Across All Schools</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Faculty & Principals</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 font-heading">{allFaculty.length}</p>
              <p className="mt-1 text-[11px] text-slate-400">{schoolMetrics.filter((s) => s.principalId).length} Principals Linked</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-500">Avg Performance</p>
              <p className="mt-1 text-2xl font-bold text-[#071430] font-heading">{avgNetworkPerformance}%</p>
              <p className="mt-1 text-[11px] text-slate-400">Attendance • Exams • Fees</p>
            </div>
          </div>

          {/* GRAPH SECTION: Schools Listed + Performance Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Graph 1: Listed Schools Enrollment Comparison */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#0156FF]" />
                    Listed Schools Strength Graph
                  </h2>
                  <p className="text-[11px] text-slate-500">Students vs Faculty distribution per registered school</p>
                </div>
                <span className="rounded-full bg-[#EEF4FF] px-2.5 py-1 text-[11px] font-bold text-[#0156FF]">
                  {schoolMetrics.length} Schools
                </span>
              </div>

              {schoolMetrics.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No schools registered yet.</p>
              ) : (
                <div className="space-y-4">
                  {/* Clean Visual SVG Bar Graph */}
                  <div className="rounded-xl border border-slate-100 bg-[#F8FAFF] p-3">
                    <svg viewBox={`0 0 ${Math.max(360, schoolMetrics.length * 110)} 145`} className="w-full h-36">
                      {[0, 0.25, 0.5, 0.75, 1].map((g) => (
                        <line
                          key={g}
                          x1="12"
                          x2={Math.max(348, schoolMetrics.length * 110 - 12)}
                          y1={15 + g * 95}
                          y2={15 + g * 95}
                          stroke="#E2E8F0"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                      ))}
                      {schoolMetrics.map((sch, idx) => {
                        const xBase = 24 + idx * 105;
                        const sHeight = Math.max(4, Math.round((sch.studentCount / maxHeadcount) * 90));
                        const tHeight = Math.max(4, Math.round((sch.teacherCount / maxHeadcount) * 90));
                        return (
                          <g key={sch.schoolId}>
                            <rect x={xBase} y={110 - sHeight} width="24" height={sHeight} rx="5" fill="#0156FF" />
                            <text x={xBase + 12} y={105 - sHeight} textAnchor="middle" fontSize="9" fontWeight="700" fill="#0156FF">
                              {sch.studentCount}
                            </text>
                            <rect x={xBase + 28} y={110 - tHeight} width="24" height={tHeight} rx="5" fill="#10B981" />
                            <text x={xBase + 40} y={105 - tHeight} textAnchor="middle" fontSize="9" fontWeight="700" fill="#059669">
                              {sch.teacherCount}
                            </text>
                            <text x={xBase + 26} y="128" textAnchor="middle" fontSize="9" fontWeight="700" fill="#334155">
                              {sch.schoolCode || sch.schoolId}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                    <div className="mt-1 flex items-center justify-center gap-4 text-[11px] font-semibold">
                      <span className="flex items-center gap-1.5 text-[#0156FF]">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#0156FF]" /> Students
                      </span>
                      <span className="flex items-center gap-1.5 text-emerald-700">
                        <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Faculty & Staff
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Graph 2: Live School Performance Analytics */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900 font-heading">
                    School Performance Monitor
                  </h2>
                  <p className="text-[11px] text-slate-500">Real-time Attendance, Exam Avg & Fee Collection per school</p>
                </div>
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                  Live Firebase
                </span>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {schoolMetrics.map((sch) => (
                  <div
                    key={sch.schoolId}
                    onClick={() => {
                      setSelectedSchool(sch);
                      setSchoolViewMode("students");
                      setActiveTab("schools");
                    }}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 hover:border-[#0156FF] transition-colors cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-slate-900">{sch.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {sch.schoolId} • Principal: {sch.principalName}
                        </p>
                      </div>
                      <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 font-mono font-bold text-[#0156FF]">
                        {sch.overallPct}% Score
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[10px]">
                      <div>
                        <div className="flex justify-between font-semibold text-slate-600 mb-0.5">
                          <span>Attendance</span>
                          <span>{sch.attendancePct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${sch.attendancePct}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-semibold text-slate-600 mb-0.5">
                          <span>Exams</span>
                          <span>{sch.examPct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full bg-[#0156FF]" style={{ width: `${sch.examPct}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between font-semibold text-slate-600 mb-0.5">
                          <span>Fees</span>
                          <span>{sch.feePct}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div className="h-full bg-amber-500" style={{ width: `${sch.feePct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: ADD ACCOUNT (Admin w/ Custom Powers + Add School + Principal ID)
         ===================================================================== */}
      {activeTab === "add-account" && (
        <div className="space-y-5 text-xs">
          {/* Created Credentials Banner */}
          {createdCredentials && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold text-emerald-950">
                      {createdCredentials.type} Created ({createdCredentials.schoolName})
                    </p>
                    <p className="text-emerald-800 mt-0.5">
                      Login Portal: <span className="font-mono underline">{getPortalUrlForAccount(createdCredentials).replace(/^https?:\/\//, "")}</span>
                    </p>
                  </div>
                </div>
                <button type="button" onClick={() => setCreatedCredentials(null)} className="font-bold text-emerald-700 cursor-pointer">
                  Dismiss
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-emerald-200/70 pt-3">
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-mono font-bold text-emerald-950">
                  <span>ID: {createdCredentials.id}</span>
                  <span className="text-slate-300">|</span>
                  <span>Pass: {createdCredentials.password}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyCredentials(
                      `${createdCredentials.type} (${createdCredentials.schoolName})\nID: ${createdCredentials.id}\nPassword: ${createdCredentials.password}\nLogin: ${getPortalUrlForAccount(createdCredentials)}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 font-semibold text-emerald-900 cursor-pointer"
                >
                  {copiedCred ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedCred ? "Copied" : "Copy Credentials"}</span>
                </button>
                <a
                  href={getWhatsAppShareLink(createdCredentials)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700"
                >
                  <Share2 className="h-3.5 w-3.5" /> Share via WhatsApp
                </a>
              </div>
            </div>
          )}

          {/* Switcher Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAddSection("admin")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-bold transition-all cursor-pointer ${
                addSection === "admin"
                  ? "bg-[#0156FF] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Shield className="h-4 w-4" /> Add Admin & Customize Powers
            </button>
            <button
              type="button"
              onClick={() => setAddSection("school")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-bold transition-all cursor-pointer ${
                addSection === "school"
                  ? "bg-[#0156FF] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Building2 className="h-4 w-4" /> Add School (+ Principal)
            </button>
            <button
              type="button"
              onClick={() => setAddSection("principal")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-bold transition-all cursor-pointer ${
                addSection === "principal"
                  ? "bg-[#0156FF] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <ShieldCheck className="h-4 w-4" /> Create Principal ID
            </button>
          </div>

          {/* 1. ADD ADMIN ACCOUNT & CUSTOMIZE POWER */}
          {addSection === "admin" && (
            <form onSubmit={handleCreateAdmin} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900 font-heading">
                  Add Company Admin / Manager & Customize Account Powers
                </h2>
                <p className="text-slate-500 mt-0.5">
                  Create an Owner or Manager account and choose exactly which actions that account can perform.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Full Name *</label>
                  <input
                    required
                    value={adminForm.name}
                    onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                    placeholder="e.g. Vikram Rathore"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Account Level *</label>
                  <select
                    value={adminForm.role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setAdminForm({
                        ...adminForm,
                        role: nextRole,
                        designation: nextRole === "master" ? "Company Owner" : "Company Manager",
                        permissions: nextRole === "master" ? { ...DEFAULT_OWNER_POWERS } : { ...DEFAULT_MANAGER_POWERS }
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold"
                  >
                    <option value="employee">Company Manager / Ops</option>
                    <option value="master">Company Owner (Master)</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Designation</label>
                  <input
                    value={adminForm.designation}
                    onChange={(e) => setAdminForm({ ...adminForm, designation: e.target.value })}
                    placeholder="Regional Manager"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Department</label>
                  <input
                    value={adminForm.department}
                    onChange={(e) => setAdminForm({ ...adminForm, department: e.target.value })}
                    placeholder="School Onboarding"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">City / Territory</label>
                  <input
                    value={adminForm.city}
                    onChange={(e) => setAdminForm({ ...adminForm, city: e.target.value })}
                    placeholder="Lucknow"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Phone</label>
                  <input
                    value={adminForm.phone}
                    onChange={(e) => setAdminForm({ ...adminForm, phone: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    value={adminForm.email}
                    onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                    placeholder="name@coapexai.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Password</label>
                  <input
                    value={adminForm.password}
                    onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                    placeholder="Auto: firstname123"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
              </div>

              {/* Customize Account Powers */}
              <div className="rounded-xl border border-[#DCE8FF] bg-[#F6F9FF] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#071430]">Customize Account Powers & Permissions</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAdminForm({ ...adminForm, permissions: { ...DEFAULT_OWNER_POWERS } })}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-[#0156FF] cursor-pointer"
                    >
                      Enable All
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdminForm({ ...adminForm, permissions: { ...DEFAULT_MANAGER_POWERS } })}
                      className="rounded-lg bg-white border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 cursor-pointer"
                    >
                      Manager Default
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {POWER_DEFINITIONS.map((pw) => (
                    <label
                      key={pw.key}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-semibold text-slate-800 cursor-pointer hover:border-[#0156FF]"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(adminForm.permissions?.[pw.key])}
                        onChange={(e) =>
                          setAdminForm({
                            ...adminForm,
                            permissions: { ...adminForm.permissions, [pw.key]: e.target.checked }
                          })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-[#0156FF]"
                      />
                      <span>{pw.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0156FF] px-6 py-2.5 font-bold text-white hover:bg-[#0038B8] disabled:opacity-60 cursor-pointer"
              >
                {savingAdd && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Create Admin Account</span>
              </button>
            </form>
          )}

          {/* 2. ADD SCHOOL (+ OPTIONAL PRINCIPAL) */}
          {addSection === "school" && (
            <form onSubmit={handleCreateSchool} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 font-heading">Add Partner School</h2>
                  {schoolForm.name && (
                    <p className="text-[11px] font-bold text-[#0156FF] mt-0.5">
                      Auto School Code Prefix: <span className="font-mono">{getSchoolIdCode(schoolForm.name)}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block mb-1 font-semibold text-slate-700">School Name *</label>
                  <input
                    required
                    value={schoolForm.name}
                    onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })}
                    placeholder="e.g. Lucknow Public School"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">City & State</label>
                  <input
                    value={schoolForm.city}
                    onChange={(e) => setSchoolForm({ ...schoolForm, city: e.target.value })}
                    placeholder="Lucknow, UP"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Board</label>
                  <select
                    value={schoolForm.board}
                    onChange={(e) => setSchoolForm({ ...schoolForm, board: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <option value="CBSE">CBSE</option>
                    <option value="ICSE">ICSE</option>
                    <option value="UP Board">UP Board / State</option>
                    <option value="RBSE">RBSE / State</option>
                    <option value="IB">IB / International</option>
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Phone</label>
                  <input
                    value={schoolForm.phone}
                    onChange={(e) => setSchoolForm({ ...schoolForm, phone: e.target.value })}
                    placeholder="School Helpline"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    value={schoolForm.email}
                    onChange={(e) => setSchoolForm({ ...schoolForm, email: e.target.value })}
                    placeholder="info@school.edu"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block mb-1 font-semibold text-slate-700">Campus Address</label>
                  <input
                    value={schoolForm.address}
                    onChange={(e) => setSchoolForm({ ...schoolForm, address: e.target.value })}
                    placeholder="Full Address"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Session</label>
                  <input
                    value={schoolForm.session}
                    onChange={(e) => setSchoolForm({ ...schoolForm, session: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#DCE8FF] bg-[#F6F9FF] p-4 space-y-3">
                <label className="flex items-center gap-2 font-bold text-[#071430] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(schoolForm.createPrincipal)}
                    onChange={(e) => setSchoolForm({ ...schoolForm, createPrincipal: e.target.checked })}
                    className="h-4 w-4 rounded text-[#0156FF]"
                  />
                  Also Create Principal ID (PRxxxxxx) for this School
                </label>
                {schoolForm.createPrincipal && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <input
                      required
                      value={schoolForm.principalName}
                      onChange={(e) => setSchoolForm({ ...schoolForm, principalName: e.target.value })}
                      placeholder="Principal Name *"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                    <input
                      value={schoolForm.principalPhone}
                      onChange={(e) => setSchoolForm({ ...schoolForm, principalPhone: e.target.value })}
                      placeholder="Principal Phone"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                    <input
                      type="email"
                      value={schoolForm.principalEmail}
                      onChange={(e) => setSchoolForm({ ...schoolForm, principalEmail: e.target.value })}
                      placeholder="Principal Email"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                    <input
                      value={schoolForm.principalPassword}
                      onChange={(e) => setSchoolForm({ ...schoolForm, principalPassword: e.target.value })}
                      placeholder="Password (auto: firstname123)"
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={savingAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0156FF] px-6 py-2.5 font-bold text-white hover:bg-[#0038B8] disabled:opacity-60 cursor-pointer"
              >
                {savingAdd && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Register School</span>
              </button>
            </form>
          )}

          {/* 3. CREATE PRINCIPAL ID */}
          {addSection === "principal" && (
            <form onSubmit={handleCreatePrincipal} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900 font-heading">Create Principal ID (PRxxxxxx)</h2>
                <p className="text-slate-500 mt-0.5">Issue a Principal login account for any registered school.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Select School *</label>
                  <select
                    required
                    value={principalForm.schoolId}
                    onChange={(e) => setPrincipalForm({ ...principalForm, schoolId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold"
                  >
                    {schools.map((s) => (
                      <option key={s.schoolId} value={s.schoolId}>{s.name} ({s.schoolId})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Principal Full Name *</label>
                  <input
                    required
                    value={principalForm.name}
                    onChange={(e) => setPrincipalForm({ ...principalForm, name: e.target.value })}
                    placeholder="Dr. Ramesh Chandra"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Phone</label>
                  <input
                    value={principalForm.phone}
                    onChange={(e) => setPrincipalForm({ ...principalForm, phone: e.target.value })}
                    placeholder="10-digit mobile"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    value={principalForm.email}
                    onChange={(e) => setPrincipalForm({ ...principalForm, email: e.target.value })}
                    placeholder="principal@school.edu"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Qualification</label>
                  <input
                    value={principalForm.qualification}
                    onChange={(e) => setPrincipalForm({ ...principalForm, qualification: e.target.value })}
                    placeholder="M.Ed / Ph.D"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Password</label>
                  <input
                    value={principalForm.password}
                    onChange={(e) => setPrincipalForm({ ...principalForm, password: e.target.value })}
                    placeholder="Auto: firstname123"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingAdd}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {savingAdd && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Generate Principal ID</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 3: MANAGE ACCOUNTS (Every Account Across App — Edit Any Field)
         ===================================================================== */}
      {activeTab === "manage-accounts" && (
        <div className="space-y-4 text-xs">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: "all", label: `All (${unifiedAccounts.length})` },
                { id: "admin", label: `Admins (${unifiedAccounts.filter((a) => a.accountType === "admin").length})` },
                { id: "principal", label: `Principals (${unifiedAccounts.filter((a) => a.accountType === "principal").length})` },
                { id: "teacher", label: `Teachers (${unifiedAccounts.filter((a) => a.accountType === "teacher").length})` },
                { id: "student", label: `Students (${unifiedAccounts.filter((a) => a.accountType === "student").length})` }
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setAccountFilter(pill.id)}
                  className={`rounded-lg px-3 py-1.5 font-bold transition-colors cursor-pointer ${
                    accountFilter === pill.id
                      ? "bg-[#0156FF] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={accountSearch}
                onChange={(e) => setAccountSearch(e.target.value)}
                placeholder="Search any ID, name, phone, email..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 focus:border-[#0156FF] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Unique ID</th>
                    <th className="px-4 py-3">Account Holder</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">School / Details</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No accounts match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAccounts.map((acc) => (
                      <tr key={acc.key} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-mono font-bold text-[#0156FF]">{acc.displayId}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{acc.name}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                              acc.accountType === "admin"
                                ? "bg-slate-900 text-white border-slate-900"
                                : acc.accountType === "principal"
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : acc.accountType === "teacher"
                                ? "bg-blue-50 text-[#0156FF] border-blue-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {acc.roleLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{acc.subLabel}</td>
                        <td className="px-4 py-3 text-slate-500">
                          <div>{acc.phone || "-"}</div>
                          <div className="text-[11px]">{acc.email}</div>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          {myPowers.canManageAccounts && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditAnyAccount(acc)}
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-bold text-[#0156FF] hover:bg-blue-100 cursor-pointer"
                              >
                                <Edit2 className="h-3 w-3" /> Edit Info
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAccount(acc)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </>
                          )}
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

      {/* =====================================================================
          TAB 4: SCHOOLS (Buttons List -> Click School -> Hide Sidebar + Back Top-Left + Show Students / Show Teachers)
         ===================================================================== */}
      {activeTab === "schools" && !selectedSchool && (
        <div className="space-y-5 text-xs">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-heading">
                Schools Directory ({schoolMetrics.length})
              </h2>
              <p className="text-slate-500">Click any school below to inspect its Students and Teachers</p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={schoolSearch}
                onChange={(e) => setSchoolSearch(e.target.value)}
                placeholder="Search school name or ID..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 focus:border-[#0156FF] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {schoolMetrics
              .filter(
                (s) =>
                  !schoolSearch.trim() ||
                  String(s.name || "").toLowerCase().includes(schoolSearch.toLowerCase()) ||
                  String(s.schoolId || "").toLowerCase().includes(schoolSearch.toLowerCase()) ||
                  String(s.city || "").toLowerCase().includes(schoolSearch.toLowerCase())
              )
              .map((sch) => (
                <button
                  key={sch.schoolId}
                  type="button"
                  onClick={() => {
                    setSelectedSchool(sch);
                    setSchoolViewMode("students");
                    setMemberSearch("");
                  }}
                  className="text-left rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition-all hover:border-[#0156FF] hover:shadow-md hover:-translate-y-0.5 cursor-pointer group space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0156FF] group-hover:bg-[#0156FF] group-hover:text-white transition-colors">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-700">
                      {sch.schoolId}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 font-heading group-hover:text-[#0156FF]">
                      {sch.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {sch.city || sch.board || "Registered Campus"} • Principal: {sch.principalName}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] font-bold">
                    <span className="text-emerald-700">{sch.studentCount} Students</span>
                    <span className="text-[#0156FF]">{sch.teacherCount} Teachers</span>
                    <span className="text-slate-400 group-hover:text-[#0156FF]">Open &rarr;</span>
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Selected School Full-Screen Drill-Down (Sidebar Removed + Top-Left Back Button + Show Students / Show Teachers) */}
      {activeTab === "schools" && selectedSchool && (
        <div className="space-y-5 text-xs">
          {/* Top-Left Back Button */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedSchool(null);
                setMemberSearch("");
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 font-bold text-slate-800 shadow-2xs hover:bg-slate-50 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 text-[#0156FF]" />
              <span>Back to Schools</span>
            </button>

            <span className="rounded-lg bg-[#EEF4FF] border border-[#DCE8FF] px-3 py-1.5 font-mono font-bold text-[#0156FF]">
              {selectedSchool.schoolId} • {selectedSchool.name}
            </span>
          </div>

          {/* Two Primary Mode Buttons: Show Students & Show Teachers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSchoolViewMode("students")}
              className={`flex items-center justify-between rounded-2xl border p-5 transition-all cursor-pointer ${
                schoolViewMode === "students"
                  ? "border-[#0156FF] bg-[#0156FF] text-white shadow-md"
                  : "border-slate-200 bg-white text-slate-900 hover:border-[#0156FF]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    schoolViewMode === "students" ? "bg-white/20 text-white" : "bg-[#EEF4FF] text-[#0156FF]"
                  }`}
                >
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <p className="text-base font-bold font-heading">Show Students</p>
                  <p className={`text-[11px] ${schoolViewMode === "students" ? "text-blue-100" : "text-slate-500"}`}>
                    Student Name, Class & Unique ID
                  </p>
                </div>
              </div>
              <span className="text-xl font-bold font-mono">{selectedSchool.studentCount}</span>
            </button>

            <button
              type="button"
              onClick={() => setSchoolViewMode("teachers")}
              className={`flex items-center justify-between rounded-2xl border p-5 transition-all cursor-pointer ${
                schoolViewMode === "teachers"
                  ? "border-[#0156FF] bg-[#0156FF] text-white shadow-md"
                  : "border-slate-200 bg-white text-slate-900 hover:border-[#0156FF]"
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    schoolViewMode === "teachers" ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <UserCheck className="h-6 w-6" />
                </div>
                <div className="text-left">
                  <p className="text-base font-bold font-heading">Show Teachers</p>
                  <p className={`text-[11px] ${schoolViewMode === "teachers" ? "text-blue-100" : "text-slate-500"}`}>
                    Teacher Name, Class / Role & Unique ID
                  </p>
                </div>
              </div>
              <span className="text-xl font-bold font-mono">{selectedSchool.teacherCount}</span>
            </button>
          </div>

          {/* Search & List Table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 p-4 bg-slate-50/60">
              <h3 className="text-sm font-bold text-slate-900 font-heading">
                {schoolViewMode === "students"
                  ? `Students List — ${selectedSchool.name} (${selectedSchoolStudents.length})`
                  : `Teachers & Faculty List — ${selectedSchool.name} (${selectedSchoolTeachers.length})`}
              </h3>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder={schoolViewMode === "students" ? "Search student, class, ID..." : "Search teacher, role, ID..."}
                  className="w-full rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 focus:border-[#0156FF] focus:outline-none"
                />
              </div>
            </div>

            {schoolViewMode === "students" ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Unique ID</th>
                      <th className="px-4 py-3">Student Name</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Roll #</th>
                      <th className="px-4 py-3">Parent / Phone</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedSchoolStudents.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                          No students enrolled in {selectedSchool.name} yet.
                        </td>
                      </tr>
                    ) : (
                      selectedSchoolStudents.map((st) => (
                        <tr key={st.uid} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 font-mono font-bold text-[#0156FF]">
                            {st.studentId || st.studentCode || st.uid}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">{st.fullName || st.name}</td>
                          <td className="px-4 py-3">
                            <span className="rounded-md bg-blue-50 border border-blue-100 px-2.5 py-0.5 font-semibold text-[#0156FF]">
                              {st.class || "-"}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-600">#{st.rollNo || "-"}</td>
                          <td className="px-4 py-3 text-slate-500">{st.fatherName || "-"} • {st.phone || "-"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Unique ID</th>
                      <th className="px-4 py-3">Teacher Name</th>
                      <th className="px-4 py-3">Role / Assigned Class</th>
                      <th className="px-4 py-3">Contact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedSchoolTeachers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                          No teachers or principal added for {selectedSchool.name} yet.
                        </td>
                      </tr>
                    ) : (
                      selectedSchoolTeachers.map((tc) => (
                        <tr key={tc.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 font-mono font-bold text-[#0156FF]">{tc.teacherId || tc.id}</td>
                          <td className="px-4 py-3 font-bold text-slate-900">{tc.fullName || tc.name}</td>
                          <td className="px-4 py-3">
                            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-semibold text-emerald-800">
                              {tc.role === "principal" ? "Principal" : tc.assignedClass && tc.assignedClass !== "None" ? `Class Teacher (${tc.assignedClass})` : "Subject Teacher"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{tc.email || "-"} • {tc.phone || "-"}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 5: PROFILE (Self Profile Editor & Password Change)
         ===================================================================== */}
      {activeTab === "profile" && (
        <div className="space-y-6 text-xs">
          {/* Identity Hero Card */}
          <div className="rounded-2xl border border-[#DCE8FF] bg-gradient-to-r from-[#071430] via-[#0A255E] to-[#0156FF] p-6 text-white shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative h-20 w-20 shrink-0">
                <div className="h-20 w-20 overflow-hidden rounded-2xl border-2 border-white/40 bg-white/15 flex items-center justify-center text-2xl font-bold">
                  {selfForm.photoURL ? (
                    <img src={selfForm.photoURL} alt={selfForm.name} className="h-full w-full object-cover" />
                  ) : (
                    (selfForm.name || "M").charAt(0).toUpperCase()
                  )}
                </div>
                <label className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#0156FF] shadow-md cursor-pointer hover:bg-blue-50">
                  <Camera className="h-3.5 w-3.5" />
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-bold font-heading">{selfForm.name || "Master Admin"}</h1>
                  <span className="rounded-md bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                    {profile?.role === "master" ? "Company Owner" : "Company Manager"}
                  </span>
                </div>
                <p className="text-blue-100 mt-1">
                  ID: <span className="font-mono font-bold text-white">{profile?.employeeId || profile?.uid}</span> • {selfForm.designation} • {selfForm.department}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {POWER_DEFINITIONS.filter((pw) => myPowers?.[pw.key]).map((pw) => (
                    <span key={pw.key} className="rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                      {pw.label}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Edit Personal Info */}
            <form onSubmit={handleSaveSelfProfile} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
              <h2 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
                <User className="h-4 w-4 text-[#0156FF]" /> Edit My Profile Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Full Name *</label>
                  <input
                    required
                    value={selfForm.name}
                    onChange={(e) => setSelfForm({ ...selfForm, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Email</label>
                  <input
                    type="email"
                    value={selfForm.email}
                    onChange={(e) => setSelfForm({ ...selfForm, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Phone</label>
                  <input
                    value={selfForm.phone}
                    onChange={(e) => setSelfForm({ ...selfForm, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Designation</label>
                  <input
                    value={selfForm.designation}
                    onChange={(e) => setSelfForm({ ...selfForm, designation: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Department</label>
                  <input
                    value={selfForm.department}
                    onChange={(e) => setSelfForm({ ...selfForm, department: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">City</label>
                  <input
                    value={selfForm.city}
                    onChange={(e) => setSelfForm({ ...selfForm, city: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0156FF] px-5 py-2.5 font-bold text-white hover:bg-[#0038B8] disabled:opacity-60 cursor-pointer"
              >
                {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Save Profile Changes</span>
              </button>
            </form>

            {/* Change Password */}
            <form onSubmit={handleChangeSelfPassword} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
              <h2 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#0156FF]" /> Change Account Password
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Current Password</label>
                  <input
                    type="password"
                    value={pwForm.current}
                    onChange={(e) => setPwForm({ ...pwForm, current: e.target.value })}
                    placeholder="Enter current password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">New Password *</label>
                  <input
                    type="password"
                    required
                    value={pwForm.next}
                    onChange={(e) => setPwForm({ ...pwForm, next: e.target.value })}
                    placeholder="Minimum 4 characters"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block mb-1 font-semibold text-slate-700">Confirm New Password *</label>
                  <input
                    type="password"
                    required
                    value={pwForm.confirm}
                    onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
                    placeholder="Re-enter new password"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingPw}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Update Password</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL: UNIVERSAL ACCOUNT EDITOR (Manage Accounts -> Edit Any Info)
         ===================================================================== */}
      {editingAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 font-heading">
                  Edit {editingAccount.roleLabel}: {editingAccount.name} ({editingAccount.displayId})
                </h2>
              </div>
              <button type="button" onClick={() => setEditingAccount(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditedAccount} className="space-y-3 text-xs">
              {editingAccount.accountType === "admin" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">Full Name</label>
                      <input required value={editForm.name || ""} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">Role</label>
                      <select value={editForm.role || "employee"} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white">
                        <option value="master">Company Owner (Master)</option>
                        <option value="employee">Company Manager</option>
                      </select>
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">Designation</label>
                      <input value={editForm.designation || ""} onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">Department</label>
                      <input value={editForm.department || ""} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">City</label>
                      <input value={editForm.city || ""} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">Phone</label>
                      <input value={editForm.phone || ""} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">Email</label>
                      <input value={editForm.email || ""} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                    <div>
                      <label className="block mb-1 font-semibold text-slate-700">New Password (optional)</label>
                      <input value={editForm.password || ""} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave blank to keep existing" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#DCE8FF] bg-[#F6F9FF] p-3 space-y-2">
                    <p className="font-bold text-[#071430]">Account Powers</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {POWER_DEFINITIONS.map((pw) => (
                        <label key={pw.key} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(editForm.permissions?.[pw.key])}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                permissions: { ...(editForm.permissions || {}), [pw.key]: e.target.checked }
                              })
                            }
                          />
                          <span>{pw.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {(editingAccount.accountType === "principal" || editingAccount.accountType === "teacher") && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Full Name</label>
                    <input required value={editForm.name || ""} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">School</label>
                    <select value={editForm.schoolId || SCHOOL_ID} onChange={(e) => setEditForm({ ...editForm, schoolId: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white">
                      {schools.map((s) => <option key={s.schoolId} value={s.schoolId}>{s.name} ({s.schoolId})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Role</label>
                    <select value={editForm.role || "teacher"} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white">
                      <option value="principal">Principal</option>
                      <option value="teacher">Teacher</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Assigned Class</label>
                    <select value={editForm.assignedClass || "None"} onChange={(e) => setEditForm({ ...editForm, assignedClass: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white">
                      <option value="None">None / Subject Only</option>
                      <option value="All Classes">All Classes</option>
                      {ALL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Email</label>
                    <input value={editForm.email || ""} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Phone</label>
                    <input value={editForm.phone || ""} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Designation</label>
                    <input value={editForm.designation || ""} onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Department</label>
                    <input value={editForm.department || ""} onChange={(e) => setEditForm({ ...editForm, department: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Qualification</label>
                    <input value={editForm.qualification || ""} onChange={(e) => setEditForm({ ...editForm, qualification: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Salary / Leave Balance</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={editForm.salary || ""} onChange={(e) => setEditForm({ ...editForm, salary: e.target.value })} placeholder="Salary" className="rounded-xl border border-slate-200 px-3 py-2" />
                      <input type="number" value={editForm.leaveBalance ?? 12} onChange={(e) => setEditForm({ ...editForm, leaveBalance: e.target.value })} placeholder="Leave" className="rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Status</label>
                    <select value={editForm.status || "Active"} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white">
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">New Password (optional)</label>
                    <input value={editForm.password || ""} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave blank to keep existing" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                </div>
              )}

              {editingAccount.accountType === "student" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Student Full Name</label>
                    <input required value={editForm.name || ""} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">School</label>
                    <select value={editForm.schoolId || SCHOOL_ID} onChange={(e) => setEditForm({ ...editForm, schoolId: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 bg-white">
                      {schools.map((s) => <option key={s.schoolId} value={s.schoolId}>{s.name} ({s.schoolId})</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Class & Section</label>
                    <div className="grid grid-cols-2 gap-2">
                      <select value={editForm.class || "Class 5th"} onChange={(e) => setEditForm({ ...editForm, class: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 bg-white">
                        {ALL_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input value={editForm.section || "A"} onChange={(e) => setEditForm({ ...editForm, section: e.target.value })} placeholder="Sec" className="rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Roll No & SR Number</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={editForm.rollNo || ""} onChange={(e) => setEditForm({ ...editForm, rollNo: e.target.value })} placeholder="Roll No" className="rounded-xl border border-slate-200 px-3 py-2" />
                      <input value={editForm.srNumber || ""} onChange={(e) => setEditForm({ ...editForm, srNumber: e.target.value })} placeholder="SR #" className="rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Father's Name</label>
                    <input value={editForm.fatherName || ""} onChange={(e) => setEditForm({ ...editForm, fatherName: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Mother's Name</label>
                    <input value={editForm.motherName || ""} onChange={(e) => setEditForm({ ...editForm, motherName: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Phone / WhatsApp</label>
                    <input value={editForm.phone || ""} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">Email</label>
                    <input value={editForm.email || ""} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">DOB & Blood Group</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={editForm.dob || ""} onChange={(e) => setEditForm({ ...editForm, dob: e.target.value })} placeholder="DOB" className="rounded-xl border border-slate-200 px-3 py-2" />
                      <input value={editForm.bloodGroup || ""} onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })} placeholder="Blood Group" className="rounded-xl border border-slate-200 px-3 py-2" />
                    </div>
                  </div>
                  <div>
                    <label className="block mb-1 font-semibold text-slate-700">CoCoins Balance & Status</label>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="number" value={editForm.wallet ?? 0} onChange={(e) => setEditForm({ ...editForm, wallet: Number(e.target.value) })} className="rounded-xl border border-slate-200 px-3 py-2" />
                      <select value={editForm.status || "active"} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-2 bg-white">
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block mb-1 font-semibold text-slate-700">Address</label>
                    <input value={editForm.address || ""} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block mb-1 font-semibold text-slate-700">New Password (optional)</label>
                    <input value={editForm.password || ""} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} placeholder="Leave blank to keep existing" className="w-full rounded-xl border border-slate-200 px-3 py-2" />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setEditingAccount(null)} className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0156FF] px-5 py-2 font-bold text-white hover:bg-[#0038B8] disabled:opacity-60 cursor-pointer">
                  {savingEdit && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <MasterAdminTeamModules
        activeTab={activeTab}
        profile={profile}
        employeesList={employeesList}
        onNotify={notify}
        onError={showError}
      />
    </PortalLayout>
  );
}
