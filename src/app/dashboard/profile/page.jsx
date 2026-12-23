"use client";

import React, { useEffect, useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { dbPatch, fetchSchoolConfig } from "@/lib/erpDb";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { parseStudentAttendanceSnapshot } from "@/lib/attendanceUtils";
import Image from "next/image";
import {
  User,
  ShieldCheck,
  CreditCard,
  Building2,
  Calendar,
  Phone,
  Mail,
  MapPin,
  QrCode,
  Award,
  CheckCircle2,
  Clock,
  Sparkles
} from "lucide-react";

export default function StudentProfilePage() {
  const { student, updateStudentProfileLocal } = useStudentAuth();
  const [liveAttRate, setLiveAttRate] = useState("0%");
  const [schoolSession, setSchoolSession] = useState("2026-27");
  const [phoneInput, setPhoneInput] = useState(student?.phone || "");
  const [emergencyInput, setEmergencyInput] = useState(student?.emergencyContact || student?.phone || "");
  const [photoInput, setPhotoInput] = useState(student?.photoURL || "");
  const [newPassword, setNewPassword] = useState("");
  const [showMedical, setShowMedical] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  useEffect(() => {
    setPhoneInput(student?.phone || "");
    setEmergencyInput(student?.emergencyContact || student?.phone || "");
    setPhotoInput(student?.photoURL || "");
    fetchSchoolConfig().then((cfg) => {
      if (cfg?.session) setSchoolSession(cfg.session);
    }).catch(() => {});
  }, [student]);

  useEffect(() => {
    const schoolId = student?.schoolId || "KDSS001";
    const unsub = onValue(
      ref(database, `studentAttendance/${schoolId}`),
      (snap) => {
        const data = snap.exists() ? snap.val() : null;
        const parsed = parseStudentAttendanceSnapshot(data, student?.uid, student?.studentId);
        setLiveAttRate(`${parsed.attendanceRate}%`);
      },
      () => {}
    );
    return () => unsub();
  }, [student?.uid, student?.studentId, student?.schoolId]);

  const studentPath = student?.uid
    ? student?.parentKey
      ? `students/${student.parentKey}/${student.uid}`
      : `students/${student.uid}`
    : null;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!studentPath) return;
    try {
      await dbPatch(studentPath, {
        phone: phoneInput,
        whatsapp: phoneInput,
        emergencyContact: emergencyInput,
        photoURL: photoInput
      });
      updateStudentProfileLocal({
        phone: phoneInput,
        emergencyContact: emergencyInput,
        photoURL: photoInput
      });
      setSaveMsg("Contact & profile photo settings saved.");
    } catch (err) {
      setSaveMsg("Failed to save profile: " + err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!studentPath || newPassword.trim().length < 4) return;
    try {
      await dbPatch(studentPath, { password: newPassword.trim() });
      setNewPassword("");
      setSaveMsg("Account password updated successfully.");
    } catch (err) {
      setSaveMsg("Failed to update password: " + err.message);
    }
  };

  const studentData = {
    name: student?.name || "Student",
    studentId: student?.studentId || student?.studentCode || "--",
    admissionNo: student?.srNumber || student?.admissionNo || "--",
    class: student?.class || "Class 5th",
    section: student?.section || "A",
    rollNo: student?.rollNo || "--",
    schoolName: student?.schoolName || "Kamla Devi Shikshan Sansthan",
    schoolCode: student?.schoolId || "KDSS001",
    dob: student?.dob || "--",
    bloodGroup: student?.bloodGroup || "--",
    classTeacher: student?.classTeacher || "Assigned by School",
    fatherName: student?.fatherName || "--",
    motherName: student?.motherName || "--",
    parentPhone: phoneInput || "--",
    parentEmail: student?.email || "--",
    address: student?.address || "--",
    rfidCardNo: student?.rfidUid || student?.rfidCardNo || "Not Assigned",
    rfidStatus: student?.rfidUid || student?.rfidCardNo ? "Active & Verified" : "Pending Card Binding",
    academicSession: schoolSession,
    admissionDate: student?.createdAt ? new Date(student.createdAt).toLocaleDateString("en-IN") : "--",
    overallAttendance: liveAttRate
  };

  return (
    <StudentLayout>
      {/* Page Header */}
      <div className="mb-4 sm:mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600 border border-brand-200">
            <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-brand-600">
            Student Identity
          </span>
        </div>
        <h1 className="mt-1 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 font-heading">
          Institutional Student Profile & Digital ID
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 mb-6">
        {/* Left Column: Virtual Digital Smart RFID ID Card */}
        <div>
          <div className="sticky top-20">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Official Digital Smart ID
            </h2>

            {/* Smart ID Card Container */}
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950 p-5 text-white shadow-lg relative">
              {/* Decorative Background Elements */}
              <div className="absolute -top-12 -right-12 h-36 w-36 rounded-full bg-brand-500/20 blur-2xl pointer-events-none" />
              <div className="absolute -bottom-8 -left-8 h-28 w-28 rounded-full bg-blue-600/15 blur-xl pointer-events-none" />

              {/* Card Header: School & Logo */}
              <div className="flex items-center justify-between border-b border-white/10 pb-3 relative z-10">
                <div className="flex items-center gap-2">
                  <div className="relative h-7 w-28 shrink-0">
                    <Image
                      src="/brand/coapexai_wordmark_white.svg"
                      alt="CoApexAI"
                      fill
                      className="object-contain"
                    />
                  </div>
                  <span className="text-[10px] font-medium text-slate-300 border-l border-white/20 pl-2">
                    Smart Campus
                  </span>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[9px] font-bold text-emerald-400 border border-emerald-500/30">
                  VERIFIED
                </span>
              </div>

              {/* Card Body: Photo & Name */}
              <div className="mt-4 flex items-center gap-3.5 relative z-10">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 to-blue-600 text-white font-bold text-2xl shadow-inner border border-white/20">
                  {photoInput ? (
                    <img src={photoInput} alt={studentData.name} className="h-full w-full object-cover" />
                  ) : (
                    studentData.name.charAt(0)
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold font-heading text-white leading-tight">
                    {studentData.name}
                  </h3>
                  <p className="text-xs font-semibold text-brand-300 mt-0.5">
                    {studentData.class} • Roll #{studentData.rollNo}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                    ID: {studentData.studentId}
                  </p>
                </div>
              </div>

              {/* RFID Metadata Grid */}
              <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-white/5 p-3 text-xs border border-white/5 relative z-10">
                <div>
                  <p className="text-[10px] text-slate-400">RFID Card #</p>
                  <p className="font-mono text-[11px] font-bold text-slate-200">{studentData.rfidCardNo}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Valid Session</p>
                  <p className="text-[11px] font-bold text-slate-200">{studentData.academicSession}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">School Code</p>
                  <p className="font-mono text-[11px] font-bold text-slate-200">{studentData.schoolCode}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Blood Group</p>
                  <p className="font-mono text-[11px] font-bold text-emerald-400">{studentData.bloodGroup}</p>
                </div>
              </div>

              {/* Simulated Barcode / RFID Footer */}
              <div className="mt-3.5 flex items-center justify-between pt-2 border-t border-white/10 text-[9px] text-slate-400 relative z-10">
                <div className="flex items-center gap-1 font-mono">
                  <CreditCard className="h-3 w-3 text-brand-400" />
                  <span>CONTACTLESS RFID RC522</span>
                </div>
                <span className="font-mono tracking-widest text-slate-400">|||||||||||||||</span>
              </div>
            </div>

            <p className="mt-2 text-center text-[11px] text-slate-400">
              Show this digital pass at school turnstiles.
            </p>
          </div>
        </div>

        {/* Right Columns: Detailed Profile Information */}
        <div className="lg:col-span-2 space-y-4 sm:space-y-5">
          {/* Section 1: Academic & Institution Information */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 font-heading flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="h-4 w-4 text-brand-600" />
              <span>Academic & Class Information</span>
            </h2>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Institution Name</p>
                <p className="mt-0.5 font-bold text-slate-900">{studentData.schoolName}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Class & Section</p>
                <p className="mt-0.5 font-bold text-slate-900">{studentData.class}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Roll Number</p>
                <p className="mt-0.5 font-bold font-mono text-slate-900">#{studentData.rollNo}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Class Teacher</p>
                <p className="mt-0.5 font-bold text-slate-900">{studentData.classTeacher}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Admission Date</p>
                <p className="mt-0.5 font-bold text-slate-900">{studentData.admissionDate}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Attendance Standing</p>
                <p className="mt-0.5 font-bold text-emerald-600">{studentData.overallAttendance} (Eligible for Exams)</p>
              </div>
            </div>
          </div>

          {/* Section 2: Parent & Guardian Contact Details */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 font-heading flex items-center gap-2 border-b border-slate-100 pb-3">
              <Phone className="h-4 w-4 text-emerald-600" />
              <span>Parent / Guardian Contacts</span>
            </h2>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Father / Primary Guardian</p>
                <p className="mt-0.5 font-bold text-slate-900">{studentData.fatherName}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Mother / Secondary Guardian</p>
                <p className="mt-0.5 font-bold text-slate-900">{studentData.motherName}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Registered WhatsApp & Mobile</p>
                <p className="mt-0.5 font-bold text-slate-900 font-mono">{studentData.parentPhone}</p>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Parent Email Address</p>
                <p className="mt-0.5 font-bold text-slate-900">{studentData.parentEmail}</p>
              </div>

              <div className="sm:col-span-2 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                <p className="text-[10px] font-medium text-slate-400">Registered Residential Address</p>
                <p className="mt-0.5 font-medium text-slate-700">{studentData.address}</p>
              </div>
            </div>
          </div>

          {/* Section 3: RFID Security & Gate Permissions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900 font-heading flex items-center gap-2 border-b border-slate-100 pb-3">
              <ShieldCheck className="h-4 w-4 text-purple-600" />
              <span>RFID Hardware Gate Permissions</span>
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Turnstile Gate #1 (Main Entrance)</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 font-semibold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>East Campus Gate #2</span>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 font-semibold text-brand-700 border border-blue-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>RFID Gate Check-In</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {saveMsg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {saveMsg}
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3 text-xs">
          <h2 className="text-sm font-bold text-slate-900">Update Contact, Emergency & Profile Photo</h2>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Parent / Contact Phone</label>
            <input type="text" value={phoneInput} onChange={(e) => setPhoneInput(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Emergency Contact</label>
            <input type="text" value={emergencyInput} onChange={(e) => setEmergencyInput(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Profile Photo URL</label>
            <input type="text" value={photoInput} onChange={(e) => setPhotoInput(e.target.value)} placeholder="https://..." className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2" />
          </div>
          <button type="submit" className="rounded-xl bg-brand-600 px-4 py-2 font-bold text-white hover:bg-brand-700 cursor-pointer">
            Save Contact & Photo
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Medical & Account Security</h2>
            <button type="button" onClick={() => setShowMedical((v) => !v)} className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700 cursor-pointer">
              {showMedical ? "Hide Medical Info" : "View Restricted Medical Info"}
            </button>
          </div>
          {showMedical && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-900">
              <p><strong>Blood Group:</strong> {studentData.bloodGroup}</p>
              <p><strong>Medical Notes:</strong> {student?.medicalInfo || "No known allergies"}</p>
            </div>
          )}
          <form onSubmit={handleChangePassword} className="space-y-3 border-t border-slate-100 pt-3">
            <label className="block font-semibold text-slate-600">Change Portal Password</label>
            <div className="flex gap-2">
              <input
                type="password"
                minLength={4}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 4 chars)"
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 font-bold text-white hover:bg-slate-800 cursor-pointer">
                Update
              </button>
            </div>
          </form>
        </div>
      </div>
    </StudentLayout>
  );
}
