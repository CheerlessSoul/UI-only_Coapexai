"use client";

import React, { useEffect, useState } from "react";
import { ALL_CLASSES, ALL_SUBJECTS } from "@/lib/erpDb";
import { X } from "lucide-react";

const BLANK_STUDENT = {
  name: "",
  srNumber: "",
  rollNo: "",
  assignedClass: "Class 5th",
  section: "A",
  fatherName: "",
  motherName: "",
  dob: "",
  gender: "Not specified",
  phone: "",
  emergencyContact: "",
  email: "",
  address: "",
  bloodGroup: "",
  medicalInfo: "None",
  photoURL: "",
  password: ""
};

export function StudentFormModal({
  open,
  onClose,
  defaultClass = "Class 5th",
  allowClassEdit = true,
  initialData = null,
  onSaved
}) {
  const isEdit = Boolean(initialData?.uid || initialData?.id);
  const [form, setForm] = useState(BLANK_STUDENT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialData) {
      setForm({
        name: initialData.name || initialData.fullName || "",
        srNumber: initialData.srNumber || initialData.admissionNo || "",
        rollNo: initialData.rollNo || initialData.rollNumber || initialData.roll || "",
        assignedClass: initialData.class || defaultClass,
        section: initialData.section || "A",
        fatherName: initialData.fatherName || "",
        motherName: initialData.motherName || "",
        dob: initialData.dob || "",
        gender: initialData.gender || "Not specified",
        phone: initialData.phone || initialData.whatsapp || "",
        emergencyContact: initialData.emergencyContact || "",
        email: initialData.email || "",
        address: initialData.address || "",
        bloodGroup: initialData.bloodGroup || "",
        medicalInfo: initialData.medicalInfo || "None",
        photoURL: initialData.photoURL || "",
        password: ""
      });
    } else {
      setForm({
        ...BLANK_STUDENT,
        assignedClass: defaultClass,
        password: ""
      });
    }
  }, [open, initialData, defaultClass]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const method = isEdit ? "PATCH" : "POST";
      const payload = isEdit
        ? {
            uid: initialData.uid || initialData.id,
            parentKey: initialData.parentKey || null,
            ...form,
            class: form.assignedClass
          }
        : form;

      const res = await fetch("/api/students", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save student");
      }
      if (onSaved) onSaved(data, isEdit);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-heading">
              {isEdit ? `Edit Student (${initialData.id || initialData.studentId})` : `Add Student Account`}
            </h2>
            {!isEdit && (
              <p className="mt-0.5 text-[11px] font-semibold text-brand-700">
                Auto ID: 4-char School Code + 2-digit Class + last 3 SR digits (e.g. KDSS05528)
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-slate-700">Student Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aarav Sharma"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">SR Number *</label>
              <input
                required
                value={form.srNumber}
                onChange={(e) => setForm({ ...form, srNumber: e.target.value })}
                placeholder="e.g. 104528"
                className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-slate-700">Class *</label>
              <select
                disabled={!allowClassEdit}
                value={form.assignedClass}
                onChange={(e) => setForm({ ...form, assignedClass: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-slate-800 disabled:bg-slate-50"
              >
                {ALL_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Section</label>
              <input
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
                placeholder="A"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Roll No *</label>
              <input
                required
                value={form.rollNo}
                onChange={(e) => setForm({ ...form, rollNo: e.target.value })}
                placeholder="01"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Father / Guardian Name *</label>
              <input
                required
                value={form.fatherName}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                placeholder="Rajesh Sharma"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Mother Name</label>
              <input
                value={form.motherName}
                onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                placeholder="Sunita Sharma"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Date of Birth</label>
              <input
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                placeholder="DD/MM/YYYY"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-slate-800"
              >
                <option value="Not specified">Not specified</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Blood Group</label>
              <input
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                placeholder="O+"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Parent WhatsApp Phone *</label>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Emergency Contact</label>
              <input
                type="tel"
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                placeholder="Alternate number"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@kdss.edu.in"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="City / Locality"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Medical / Allergies</label>
              <input
                value={form.medicalInfo}
                onChange={(e) => setForm({ ...form, medicalInfo: e.target.value })}
                placeholder="None"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Photo URL</label>
              <input
                value={form.photoURL}
                onChange={(e) => setForm({ ...form, photoURL: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">
                {isEdit ? "New Password (optional)" : "Password (blank = firstname123)"}
              </label>
              <input
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={isEdit ? "Leave blank to keep existing" : "Auto: firstname123"}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-slate-800"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-5 py-2 font-bold text-white hover:bg-brand-700 cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const BLANK_FACULTY = {
  name: "",
  role: "teacher",
  email: "",
  phone: "",
  assignedClass: "Class 5th",
  isClassTeacher: true,
  initialSubject: "Mathematics",
  initialClass: "Class 5th",
  department: "Academic Faculty",
  designation: "Faculty Member",
  qualification: "B.Ed, M.A.",
  experience: "3 Years",
  salary: "",
  photoURL: "",
  password: ""
};

export function FacultyFormModal({ open, onClose, initialData = null, onSaved }) {
  const isEdit = Boolean(initialData?.id);
  const [form, setForm] = useState(BLANK_FACULTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
    if (initialData) {
      setForm({
        name: initialData.name || initialData.fullName || "",
        role: String(initialData.role || "teacher").toLowerCase().includes("principal") ? "principal" : "teacher",
        email: initialData.email || "",
        phone: initialData.phone || "",
        assignedClass: initialData.assignedClass || "None",
        isClassTeacher: Boolean(initialData.isClassTeacher),
        initialSubject: initialData.teachingAssignments?.[0]?.subject || "Mathematics",
        initialClass: initialData.teachingAssignments?.[0]?.class || "Class 5th",
        department: initialData.department || "Academic Faculty",
        designation: initialData.designation || "Faculty Member",
        qualification: initialData.qualification || "B.Ed, M.A.",
        experience: initialData.experience || "3 Years",
        salary: initialData.salary || "",
        photoURL: initialData.photoURL || "",
        password: ""
      });
    } else {
      setForm({
        ...BLANK_FACULTY,
        password: ""
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/faculty", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                id: initialData.id,
                ...form,
                isClassTeacher: form.role === "principal" ? false : form.assignedClass !== "None"
              }
            : {
                ...form,
                isClassTeacher: form.role === "principal" ? false : form.assignedClass !== "None",
                teachingAssignments:
                  form.role === "principal"
                    ? []
                    : [{ class: form.initialClass, subject: form.initialSubject }]
              }
        )
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save account");
      }
      if (onSaved) onSaved(data, isEdit);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-heading">
              {isEdit ? `Edit Staff (${initialData.teacherId || initialData.id})` : "Add Teacher / Principal Account"}
            </h2>
            {!isEdit && (
              <p className="mt-0.5 text-[11px] font-semibold text-brand-700">
                Auto ID: TE + 6 digits (Teacher) | PR + 6 digits (Principal)
              </p>
            )}
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block mb-1 font-semibold text-slate-700">Full Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Mrs. Anjali Sharma"
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Account Role *</label>
              <select
                value={form.role}
                onChange={(e) =>
                  setForm({
                    ...form,
                    role: e.target.value,
                    designation: e.target.value === "principal" ? "Principal" : "Faculty Member"
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-800"
              >
                <option value="teacher">Teacher (TE...)</option>
                <option value="principal">Principal (PR...)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Phone / WhatsApp *</label>
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="9876543210"
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="teacher@kdss.edu.in"
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Designation</label>
              <input
                value={form.designation}
                onChange={(e) => setForm({ ...form, designation: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Qualification</label>
              <input
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Experience</label>
              <input
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Monthly Salary</label>
              <input
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: e.target.value })}
                placeholder="e.g. 38000"
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">
                {isEdit ? "New Password (optional)" : "Password (blank = firstname123)"}
              </label>
              <input
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={isEdit ? "Leave blank to keep existing" : "Auto: firstname123"}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Class Teacher Of</label>
              <select
                value={form.assignedClass}
                onChange={(e) =>
                  setForm({
                    ...form,
                    assignedClass: e.target.value,
                    isClassTeacher: e.target.value !== "None"
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-800"
              >
                <option value="None">None (Subject / Admin Only)</option>
                {ALL_CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 font-semibold text-slate-700">Photo URL</label>
              <input
                value={form.photoURL}
                onChange={(e) => setForm({ ...form, photoURL: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          </div>

          {!isEdit && form.role === "teacher" && (
            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-3">
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Initial Teaching Class</label>
                <select
                  value={form.initialClass}
                  onChange={(e) => setForm({ ...form, initialClass: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-800"
                >
                  {ALL_CLASSES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-slate-700">Initial Subject</label>
                <select
                  value={form.initialSubject}
                  onChange={(e) => setForm({ ...form, initialSubject: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-800"
                >
                  {ALL_SUBJECTS.map((sub) => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-brand-600 px-5 py-2 font-bold text-white hover:bg-brand-700 shadow-xs cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
