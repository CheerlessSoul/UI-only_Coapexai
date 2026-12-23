"use client";

import React, { useRef, useState } from "react";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Link2,
  RefreshCw,
  Upload,
  X
} from "lucide-react";

const STUDENT_SCHEMA = {
  title: "Bulk Upload Students (Excel / Google Sheet)",
  idRule: "Auto ID: 4-char School Code + 2-digit Class + last 3 SR digits (e.g. KDSS05528)",
  requiredAliasGroups: [
    { label: "Name", aliases: ["name", "studentname", "fullname"] },
    { label: "SR Number", aliases: ["srnumber", "srno", "sr", "admissionno", "admissionnumber"] },
    { label: "Class", aliases: ["class", "assignedclass", "grade", "std"] },
    { label: "Roll No", aliases: ["rollno", "rollnumber", "roll"] },
    { label: "Father Name", aliases: ["fathername", "father", "guardianname", "guardian", "parentname"] },
    { label: "Phone", aliases: ["phone", "mobile", "whatsapp", "parentphone", "contact", "phonenumber"] }
  ],
  displayHeaders: [
    { key: "Name", req: true },
    { key: "SR Number", req: true },
    { key: "Class", req: true },
    { key: "Roll No", req: true },
    { key: "Father Name", req: true },
    { key: "Phone", req: true },
    { key: "Section", req: false },
    { key: "Mother Name", req: false },
    { key: "DOB", req: false },
    { key: "Gender", req: false },
    { key: "Emergency Contact", req: false },
    { key: "Email", req: false },
    { key: "Address", req: false },
    { key: "Blood Group", req: false },
    { key: "Medical Info", req: false },
    { key: "Photo URL", req: false },
    { key: "Password", req: false }
  ],
  sampleRow: {
    Name: "Aarav Sharma",
    "SR Number": "104528",
    Class: "Class 5th",
    Section: "A",
    "Roll No": "01",
    "Father Name": "Rajesh Sharma",
    "Mother Name": "Sunita Sharma",
    DOB: "12/05/2015",
    Gender: "Male",
    Phone: "9876543210",
    "Emergency Contact": "9876543211",
    Email: "aarav.sharma@kdss.edu.in",
    Address: "Jaipur, Rajasthan",
    "Blood Group": "O+",
    "Medical Info": "None",
    "Photo URL": "",
    Password: ""
  }
};

const FACULTY_SCHEMA = {
  title: "Bulk Upload Teachers & Principals (Excel / Google Sheet)",
  idRule: "Auto ID: TE + 6 unique digits (Teacher) | PR + 6 unique digits (Principal)",
  requiredAliasGroups: [
    { label: "Name", aliases: ["name", "teachername", "facultyname", "fullname"] },
    { label: "Role", aliases: ["role", "type", "accounttype"] },
    { label: "Phone", aliases: ["phone", "mobile", "contact", "phonenumber"] }
  ],
  displayHeaders: [
    { key: "Name", req: true },
    { key: "Role", req: true },
    { key: "Phone", req: true },
    { key: "Email", req: false },
    { key: "Assigned Class", req: false },
    { key: "Class Teacher", req: false },
    { key: "Subjects", req: false },
    { key: "Department", req: false },
    { key: "Designation", req: false },
    { key: "Qualification", req: false },
    { key: "Experience", req: false },
    { key: "Salary", req: false },
    { key: "Photo URL", req: false },
    { key: "Password", req: false }
  ],
  sampleRow: {
    Name: "Meena Verma",
    Role: "teacher",
    Phone: "9876543200",
    Email: "meena@kdss.edu.in",
    "Assigned Class": "Class 5th",
    "Class Teacher": "Yes",
    Subjects: "Mathematics, Science",
    Department: "Science & Maths",
    Designation: "Senior Teacher",
    Qualification: "M.Sc, B.Ed",
    Experience: "6 Years",
    Salary: "38000",
    "Photo URL": "",
    Password: ""
  }
};

function normalizeKey(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function pickValue(normObj, aliases) {
  for (const a of aliases) {
    const val = normObj[a];
    if (val !== undefined && val !== null && String(val).trim() !== "") {
      return String(val).trim();
    }
  }
  return "";
}

function mapStudentRow(raw, defaultClass) {
  const norm = {};
  for (const [k, v] of Object.entries(raw || {})) {
    norm[normalizeKey(k)] = v;
  }
  return {
    name: pickValue(norm, ["name", "studentname", "fullname"]),
    srNumber: pickValue(norm, ["srnumber", "srno", "sr", "admissionno", "admissionnumber"]),
    rollNo: pickValue(norm, ["rollno", "rollnumber", "roll"]) || "01",
    assignedClass: pickValue(norm, ["class", "assignedclass", "grade", "std"]) || defaultClass,
    section: pickValue(norm, ["section", "sec"]) || "A",
    fatherName: pickValue(norm, ["fathername", "father", "guardianname", "guardian", "parentname"]),
    motherName: pickValue(norm, ["mothername", "mother"]),
    dob: pickValue(norm, ["dob", "dateofbirth", "birthdate"]),
    gender: pickValue(norm, ["gender", "sex"]) || "Not specified",
    phone: pickValue(norm, ["phone", "mobile", "whatsapp", "parentphone", "contact", "phonenumber"]),
    emergencyContact: pickValue(norm, ["emergencycontact", "emergency", "alternatephone"]),
    email: pickValue(norm, ["email", "emailid"]),
    address: pickValue(norm, ["address", "homeaddress", "city"]),
    bloodGroup: pickValue(norm, ["bloodgroup", "blood"]),
    medicalInfo: pickValue(norm, ["medicalinfo", "medical", "allergies", "health"]) || "None",
    photoURL: pickValue(norm, ["photourl", "photo", "avatar", "image"]),
    password: pickValue(norm, ["password", "pass"])
  };
}

function mapFacultyRow(raw) {
  const norm = {};
  for (const [k, v] of Object.entries(raw || {})) {
    norm[normalizeKey(k)] = v;
  }
  const roleRaw = pickValue(norm, ["role", "type", "accounttype"]).toLowerCase();
  const role = roleRaw.includes("principal") ? "principal" : "teacher";
  const ctRaw = pickValue(norm, ["classteacher", "isclassteacher"]).toLowerCase();
  return {
    name: pickValue(norm, ["name", "teachername", "facultyname", "fullname"]),
    role,
    phone: pickValue(norm, ["phone", "mobile", "contact", "phonenumber"]),
    email: pickValue(norm, ["email", "emailid"]),
    assignedClass: pickValue(norm, ["assignedclass", "class", "classteacherof"]),
    isClassTeacher: ctRaw === "yes" || ctRaw === "true" || ctRaw === "1",
    subjects: pickValue(norm, ["subjects", "subject", "teaching"]),
    department: pickValue(norm, ["department", "dept"]),
    designation: pickValue(norm, ["designation", "title", "post"]),
    qualification: pickValue(norm, ["qualification", "degree", "education"]),
    experience: pickValue(norm, ["experience", "exp"]),
    salary: pickValue(norm, ["salary", "pay"]),
    photoURL: pickValue(norm, ["photourl", "photo", "avatar", "image"]),
    password: pickValue(norm, ["password", "pass"])
  };
}

export default function BulkSheetImporter({
  open,
  onClose,
  mode = "students",
  defaultClass = "Class 5th",
  onImported
}) {
  const schema = mode === "faculty" ? FACULTY_SCHEMA : STUDENT_SCHEMA;
  const fileInputRef = useRef(null);

  const [sourceTab, setSourceTab] = useState("file"); // "file" | "gsheet"
  const [sheetUrl, setSheetUrl] = useState("");
  const [loadingSheet, setLoadingSheet] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fileName, setFileName] = useState("");
  const [parsedRows, setParsedRows] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [resultSummary, setResultSummary] = useState(null);

  if (!open) return null;

  const resetParseState = () => {
    setFileName("");
    setParsedRows([]);
    setWarnings([]);
    setErrorMsg("");
    setResultSummary(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const analyzeWorkbook = (wb, label) => {
    const firstSheetName = wb.SheetNames[0];
    if (!firstSheetName) {
      setErrorMsg("The uploaded sheet has no worksheets.");
      return;
    }
    const ws = wb.Sheets[firstSheetName];
    const jsonRows = XLSX.utils.sheet_to_json(ws, { defval: "" });
    if (!Array.isArray(jsonRows) || jsonRows.length === 0) {
      setErrorMsg("The sheet has no data rows.");
      return;
    }

    const headerKeys = Object.keys(jsonRows[0]).map(normalizeKey);
    const issueList = [];

    const missingHeaders = schema.requiredAliasGroups
      .filter((grp) => !grp.aliases.some((alias) => headerKeys.includes(alias)))
      .map((grp) => grp.label);
    if (missingHeaders.length > 0) {
      issueList.push(`Missing or misnamed columns: ${missingHeaders.join(", ")}`);
    }

    const mapped = jsonRows
      .map((raw) => (mode === "faculty" ? mapFacultyRow(raw) : mapStudentRow(raw, defaultClass)))
      .filter((r) => Object.values(r).some((v) => String(v || "").trim() !== ""));

    if (mapped.length === 0) {
      setErrorMsg("No valid records found in the sheet.");
      return;
    }

    mapped.forEach((row, idx) => {
      const rowNum = idx + 2;
      if (!row.name) issueList.push(`Row ${rowNum}: Missing Name`);
      if (mode === "students" && !row.srNumber) {
        issueList.push(`Row ${rowNum}: Missing SR Number (needed for unique School+Class+SR ID)`);
      }
      if (!row.phone) issueList.push(`Row ${rowNum}: Missing Phone`);
    });

    setFileName(label);
    setParsedRows(mapped);
    setWarnings(issueList);
    setErrorMsg("");
    setResultSummary(null);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      analyzeWorkbook(wb, file.name);
    } catch (err) {
      setErrorMsg("Could not read file. Upload valid .xlsx, .xls, or .csv.");
    }
  };

  const handleFetchGoogleSheet = async () => {
    if (!sheetUrl.trim()) {
      setErrorMsg("Paste a Google Sheet URL first.");
      return;
    }
    setLoadingSheet(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/sheets/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: sheetUrl.trim() })
      });
      const data = await res.json();
      if (!res.ok || !data.csvText) {
        setErrorMsg(data.error || "Could not load Google Sheet.");
      } else {
        const wb = XLSX.read(data.csvText, { type: "string" });
        analyzeWorkbook(wb, "Google Sheet");
      }
    } catch {
      setErrorMsg("Failed to connect to Google Sheet.");
    } finally {
      setLoadingSheet(false);
    }
  };

  const handleDownloadSample = (type) => {
    const ws = XLSX.utils.json_to_sheet([schema.sampleRow]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, mode === "faculty" ? "Teachers" : "Students");
    const baseName = mode === "faculty" ? "teachers_upload_template" : "students_upload_template";
    if (type === "csv") {
      XLSX.writeFile(wb, `${baseName}.csv`, { bookType: "csv" });
    } else {
      XLSX.writeFile(wb, `${baseName}.xlsx`);
    }
  };

  const handleUploadSubmit = async () => {
    if (parsedRows.length === 0) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      const endpoint = mode === "faculty" ? "/api/faculty" : "/api/students";
      const payload = mode === "faculty" ? { faculty: parsedRows } : { students: parsedRows };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Upload failed.");
      } else {
        const list = mode === "faculty" ? data.faculty || [] : data.students || [];
        setResultSummary({
          createdCount: data.createdCount || 0,
          updatedCount: data.updatedCount || 0,
          items: list
        });
        if (onImported) onImported(data);
      }
    } catch {
      setErrorMsg("Network error while uploading sheet.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl border border-slate-200 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-heading flex items-center gap-2">
              <FileSpreadsheet className="h-5 w-5 text-brand-600" />
              {schema.title}
            </h2>
            <p className="mt-1 text-[11px] font-semibold text-brand-700">{schema.idRule}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Template / Format Reference Box */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">Sheet Column Template</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadSample("xlsx")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Sample Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadSample("csv")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Sample CSV
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {schema.displayHeaders.map((col) => (
              <span
                key={col.key}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold border ${
                  col.req
                    ? "bg-brand-50 border-brand-200 text-brand-700"
                    : "bg-white border-slate-200 text-slate-600"
                }`}
              >
                {col.key}
                {col.req ? " *" : ""}
              </span>
            ))}
          </div>
        </div>

        {/* Source Switcher */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setSourceTab("file");
              resetParseState();
            }}
            className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold border cursor-pointer ${
              sourceTab === "file"
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            <Upload className="h-4 w-4" />
            Upload Excel / CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceTab("gsheet");
              resetParseState();
            }}
            className={`flex-1 inline-flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold border cursor-pointer ${
              sourceTab === "gsheet"
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-white text-slate-700 border-slate-200"
            }`}
          >
            <Link2 className="h-4 w-4" />
            Google Sheet Link
          </button>
        </div>

        {/* Upload Area */}
        {sourceTab === "file" ? (
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-5 text-center space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-600 file:px-3.5 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-brand-700 cursor-pointer"
            />
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              type="url"
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
              placeholder="Paste public / anyone-with-link Google Sheet URL..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-brand-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={loadingSheet}
              onClick={handleFetchGoogleSheet}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer disabled:opacity-60"
            >
              {loadingSheet ? "Checking..." : "Load Sheet"}
            </button>
          </div>
        )}

        {/* Error Box */}
        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* Cross-Check Format Warning (Upload Anyways / Upload Again) */}
        {parsedRows.length > 0 && warnings.length > 0 && !resultSummary && (
          <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold text-amber-900">
                  Sheet Format Warning ({parsedRows.length} rows detected from {fileName})
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-amber-800 max-h-28 overflow-y-auto">
                  {warnings.slice(0, 8).map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                  {warnings.length > 8 && <li>...and {warnings.length - 8} more warnings</li>}
                </ul>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={handleUploadSubmit}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Uploading..." : "Upload Anyways"}
              </button>
              <button
                type="button"
                onClick={resetParseState}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Upload Again
              </button>
            </div>
          </div>
        )}

        {/* Valid Format Ready Box */}
        {parsedRows.length > 0 && warnings.length === 0 && !resultSummary && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span>Format Verified — {parsedRows.length} rows ready from {fileName}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetParseState}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Upload Again
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleUploadSubmit}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Uploading..." : `Upload ${parsedRows.length} Accounts`}
              </button>
            </div>
          </div>
        )}

        {/* Preview First 4 Rows */}
        {parsedRows.length > 0 && !resultSummary && (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Name</th>
                  <th className="px-3 py-2">{mode === "faculty" ? "Role" : "SR Number"}</th>
                  <th className="px-3 py-2">{mode === "faculty" ? "Class / Subjects" : "Class"}</th>
                  <th className="px-3 py-2">Phone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedRows.slice(0, 4).map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-semibold text-slate-900">{row.name || "—"}</td>
                    <td className="px-3 py-2 font-mono text-slate-700">
                      {mode === "faculty" ? row.role : row.srNumber || "—"}
                    </td>
                    <td className="px-3 py-2 text-slate-700">
                      {mode === "faculty"
                        ? `${row.assignedClass || "—"} ${row.subjects ? `(${row.subjects})` : ""}`
                        : row.assignedClass}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-600">{row.phone || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Completed Summary */}
        {resultSummary && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900">
                Done: {resultSummary.createdCount} Created • {resultSummary.updatedCount} Updated
              </span>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {resultSummary.items.slice(0, 12).map((item, i) => (
                <div key={i} className="rounded-lg bg-white px-2.5 py-1.5 border border-emerald-100 flex justify-between">
                  <span className="font-semibold text-slate-800 truncate">{item.name}</span>
                  <span className="font-mono font-bold text-brand-700 ml-2">
                    {item.studentId || item.teacherId || item.id}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
