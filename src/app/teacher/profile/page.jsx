"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PortalLayout from "@/components/layout/PortalLayout";
import { useAuth } from "@/lib/authContext";
import {
  User,
  Mail,
  Phone,
  Building2,
  BookOpen,
  Calendar,
  ShieldCheck,
  Award,
  ArrowLeft,
  LogOut,
  Edit3,
  CheckCircle2,
  Users,
  Send,
  Sparkles,
  School
} from "lucide-react";

export default function TeacherProfilePage() {
  const { profile, logout, updateProfileLocal } = useAuth();
  const router = useRouter();

  const [facultyData, setFacultyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [photoInput, setPhotoInput] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [pwSuccess, setPwSuccess] = useState(false);

  useEffect(() => {
    fetchTeacherFacultyRecord();
  }, [profile]);

  const fetchTeacherFacultyRecord = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/faculty");
      const data = await res.json();
      if (data?.faculty && data.faculty.length > 0) {
        // Try to match current logged-in teacher by email, id, or name
        const match = data.faculty.find(
          (f) =>
            (profile?.email && f.email?.toLowerCase() === profile.email.toLowerCase()) ||
            (profile?.name && f.name?.toLowerCase() === profile.name.toLowerCase()) ||
            (profile?.teacherId && f.teacherId === profile.teacherId)
        );

        if (match) {
          setFacultyData(match);
          setPhoneInput(match.phone || profile?.phone || "");
          setPhotoInput(match.photoURL || profile?.photoURL || "");
        } else if (profile) {
          setFacultyData({
            name: profile.name,
            teacherId: profile.teacherId || "FACULTY",
            email: profile.email,
            phone: profile.phone || "",
            photoURL: profile.photoURL || "",
            assignedClass: profile.assignedClass || "Class 5th",
            isClassTeacher: false,
            teachingAssignments: profile.teachingAssignments || []
          });
          setPhoneInput(profile.phone || "");
          setPhotoInput(profile.photoURL || "");
        }
      }
    } catch (err) {
      console.warn("Could not fetch faculty details", err);
    } finally {
      setLoading(false);
    }
  };

  const teacherName = facultyData?.name || profile?.name || "Faculty Member";
  const teacherId = facultyData?.teacherId || profile?.teacherId || profile?.uid || "--";
  const email = facultyData?.email || profile?.email || "--";
  const phone = isEditingPhone ? phoneInput : (facultyData?.phone || profile?.phone || "--");
  const assignedClass = facultyData?.assignedClass || profile?.assignedClass || "None";
  const isClassTeacher = facultyData?.isClassTeacher ?? (assignedClass !== "None" && assignedClass !== "All Classes");
  const assignments = facultyData?.teachingAssignments || profile?.teachingAssignments || [];

  const handleUpdateContact = async (e) => {
    e.preventDefault();
    const targetId = facultyData?.id || profile?.uid;
    if (targetId && !String(targetId).startsWith("demo-")) {
      const res = await fetch("/api/faculty", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetId, phone: phoneInput, photoURL: photoInput })
      }).catch(() => null);
      if (res && !res.ok) {
        alert("Could not save changes to server.");
        return;
      }
    }
    setFacultyData((prev) => (prev ? { ...prev, phone: phoneInput, photoURL: photoInput } : prev));
    updateProfileLocal?.({ phone: phoneInput, photoURL: photoInput });
    setIsEditingPhone(false);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  return (
    <PortalLayout requiredRoles={["teacher", "principal", "master"]} sectionName="Faculty Profile">
      <div className="mx-auto max-w-5xl space-y-6 pb-12">
        {/* Top Navigation & Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/teacher/dashboard"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition-all cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Active Faculty Member
            </span>

            <button
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/60 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Hero Profile Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
          {/* Cover Header */}
          <div className="h-36 bg-gradient-to-r from-[#071430] via-[#0038B8] to-[#0156FF] p-6 flex flex-col justify-between text-white relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <School className="h-5 w-5 opacity-90" />
                <span className="text-xs font-bold uppercase tracking-wider opacity-90">
                  Kamla Devi Shikshan Sansthan
                </span>
              </div>
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-[11px] font-semibold backdrop-blur-xs">
                Official Faculty Profile
              </span>
            </div>
            <div className="text-[11px] text-white/80 font-medium">
              Academic Session 2026–2027 • Teacher ID: {teacherId}
            </div>
          </div>

          {/* Profile Details Bar */}
          <div className="p-6 pt-0">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-4">
              {/* Avatar + Main Name */}
              <div className="flex items-end gap-4">
                <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center rounded-2xl bg-white p-1.5 shadow-md border-2 border-white">
                  <div className="flex h-full w-full items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#0156FF] to-[#0038B8] text-2xl sm:text-3xl font-black text-white shadow-inner font-heading">
                    {photoInput || facultyData?.photoURL || profile?.photoURL ? (
                      <img
                        src={photoInput || facultyData?.photoURL || profile?.photoURL}
                        alt={teacherName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      teacherName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <span className="absolute bottom-2 right-2 h-4 w-4 rounded-full border-2 border-white bg-emerald-500" />
                </div>

                <div className="pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 font-heading">
                      {teacherName}
                    </h1>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 border border-blue-200">
                      {isClassTeacher ? `Class Teacher (${assignedClass})` : "Subject Teacher"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Kamla Devi Shikshan Sansthan • Teacher ID: <span className="font-mono font-bold text-slate-700">{teacherId}</span>
                  </p>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/teacher/dashboard"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-brand-700 transition-colors"
                >
                  <Users className="h-4 w-4" />
                  <span>View Class Students</span>
                </Link>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-slate-100 pt-5 mt-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                <span className="text-[11px] font-medium text-slate-500">Assigned Class</span>
                <p className="mt-1 text-base font-bold text-slate-900 font-heading">{assignedClass}</p>
                <p className="text-[10px] text-slate-400">Class Authority</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                <span className="text-[11px] font-medium text-slate-500">Subjects Taught</span>
                <p className="mt-1 text-base font-bold text-brand-600 font-heading">
                  {assignments.length} Classes
                </p>
                <p className="text-[10px] text-slate-400">Active Curriculum</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                <span className="text-[11px] font-medium text-slate-500">Department</span>
                <p className="mt-1 text-base font-bold text-indigo-600 font-heading">Academic Faculty</p>
                <p className="text-[10px] text-slate-400">Regular Staff</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                <span className="text-[11px] font-medium text-slate-500">Portal Authority</span>
                <p className="mt-1 text-base font-bold text-emerald-600 font-heading">Verified</p>
                <p className="text-[10px] text-slate-400">Attendance & HW</p>
              </div>
            </div>
          </div>
        </div>

        {/* 2-Column Info Section */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {/* Left Column: Personal Information (5 cols) */}
          <div className="md:col-span-5 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-brand-600">
                    <User className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 font-heading">
                    Personal & Contact Info
                  </h2>
                </div>

                <button
                  onClick={() => setIsEditingPhone(!isEditingPhone)}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-800 transition-colors flex items-center gap-1"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>{isEditingPhone ? "Cancel" : "Edit Contact & Photo"}</span>
                </button>
              </div>

              {saveSuccess && (
                <div className="mb-3 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Contact & profile photo updated!</span>
                </div>
              )}
              {pwSuccess && (
                <div className="mb-3 rounded-lg bg-emerald-50 p-2.5 text-xs text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Account password updated successfully!</span>
                </div>
              )}

              <div className="space-y-3.5 text-xs">
                <div>
                  <span className="text-slate-400 block mb-0.5 text-[11px]">Full Legal Name</span>
                  <p className="font-semibold text-slate-800 text-sm">{teacherName}</p>
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5 text-[11px]">Teacher / Employee Code</span>
                  <p className="font-mono font-bold text-slate-900 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200 inline-block">
                    {teacherId}
                  </p>
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5 text-[11px]">Registered School Email</span>
                  <p className="font-medium text-slate-700 flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span>{email}</span>
                  </p>
                </div>

                <div>
                  <span className="text-slate-400 block mb-0.5 text-[11px]">Mobile & WhatsApp Number</span>
                  {isEditingPhone ? (
                    <form onSubmit={handleUpdateContact} className="mt-1 space-y-2">
                      <input
                        type="text"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 focus:border-brand-500 focus:outline-none"
                      />
                      <input
                        type="url"
                        value={photoInput}
                        onChange={(e) => setPhotoInput(e.target.value)}
                        placeholder="Profile Photo URL (https://...)"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-800 focus:border-brand-500 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600 transition-colors cursor-pointer"
                      >
                        Save Contact & Photo
                      </button>
                    </form>
                  ) : (
                    <p className="font-medium text-slate-700 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 text-slate-400" />
                      <span>{phone}</span>
                    </p>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <span className="text-slate-400 block mb-0.5 text-[11px]">Institution</span>
                  <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-brand-600" />
                    <span>Kamla Devi Shikshan Sansthan</span>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Powered by CoApexAI School Management OS</p>
                </div>
              </div>
            </div>

            {/* School Authority Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900 font-heading">
                  System Roles & Permissions
                </h2>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-600">Daily Attendance Marking</span>
                  <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded text-[11px]">Authorized</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-600">Subject Homework Submission</span>
                  <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded text-[11px]">Authorized</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-600">Class Teacher Approval</span>
                  <span className="text-brand-700 font-semibold bg-blue-50 px-2 py-0.5 rounded text-[11px]">
                    {isClassTeacher ? assignedClass : "Not Assigned"}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-600">Parent WhatsApp Broadcast</span>
                  <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded text-[11px]">Active</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Teaching Portfolio & Quick Actions (7 cols) */}
          <div className="md:col-span-7 space-y-6">
            {/* Subject Teaching Assignments */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 font-heading">
                    Teaching Portfolio & Subjects Assigned
                  </h2>
                </div>

                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {assignments.length} Total
                </span>
              </div>

              <div className="space-y-3">
                {assignments.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 shadow-2xs font-bold text-brand-600 text-sm">
                        {item.class?.replace(/Class/i, "").trim() || idx + 1}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-slate-900 text-xs">{item.subject}</p>
                          <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700 border border-blue-100">
                            {item.class}
                          </span>
                        </div>
                      </div>
                    </div>

                    <Link
                      href="/teacher/dashboard?tab=send-homework"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-brand-700 hover:border-brand-300 hover:bg-brand-50 transition-all shadow-2xs cursor-pointer"
                    >
                      <Send className="h-3 w-3" />
                      <span>Send Homework</span>
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            {/* Class Teacher Responsibility Card */}
            {isClassTeacher && (
              <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/50 via-white to-indigo-50/30 p-5 shadow-xs">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white shadow-xs">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-brand-800">
                        Class Teacher Leadership
                      </span>
                      <span className="text-xs font-bold text-slate-800">{assignedClass}</span>
                    </div>

                    <h3 className="mt-1 text-sm font-bold text-slate-900 font-heading">
                      Daily Class Monitoring & WhatsApp Broadcaster
                    </h3>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <Link
                        href="/teacher/dashboard?tab=classes"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-brand-700 transition-colors"
                      >
                        <Users className="h-3.5 w-3.5" />
                        <span>Manage Enrolled Students</span>
                      </Link>

                      <Link
                        href="/teacher/dashboard?tab=send-homework"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Review Today's Homework</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        {/* Employment, Qualification, Restricted Salary & Password Security */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1.5">
            <h3 className="text-sm font-bold text-slate-900">Employment & Credentials</h3>
            <p className="text-slate-600"><strong>Department:</strong> {facultyData?.department || "Academics"}</p>
            <p className="text-slate-600"><strong>Qualification:</strong> {facultyData?.qualification || "--"}</p>
            <p className="text-slate-600"><strong>Experience:</strong> {facultyData?.experience || "--"}</p>
            <p className="text-slate-600"><strong>Leave Balance:</strong> {facultyData?.leaveBalance ?? 12} Days</p>
            <p className="text-slate-600"><strong>Salary (Restricted):</strong> {facultyData?.salary ? `Rs. ${facultyData.salary} / month` : "Restricted"}</p>
          </div>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const formEl = e.currentTarget;
              const pw = formEl.elements.newPw.value;
              const targetId = facultyData?.id || profile?.uid;
              if (!pw || pw.length < 4 || !targetId || String(targetId).startsWith("demo-")) return;
              const res = await fetch("/api/faculty", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: targetId, password: pw })
              }).catch(() => null);
              if (!res || !res.ok) {
                alert("Could not update password.");
                return;
              }
              formEl.reset();
              setPwSuccess(true);
              setTimeout(() => setPwSuccess(false), 3000);
            }}
            className="space-y-2"
          >
            <h3 className="text-sm font-bold text-slate-900">Change Account Password</h3>
            <input name="newPw" type="password" minLength={4} required placeholder="New password (min 4 chars)" className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white cursor-pointer">Update Password</button>
          </form>
        </div>
      </div>
    </PortalLayout>
  );
}
