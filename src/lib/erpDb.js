// UI-only static helpers and dummy constants (zero Firebase / network calls)

export const SCHOOL_ID = "DEMO01";
export const SCHOOL_NAME = "CoApexAI Demo School";
export const SCHOOL_SESSION = "2026-2027";

export const ALL_CLASSES = [
  "Nursery",
  "LKG",
  "UKG",
  "Class 1st",
  "Class 2nd",
  "Class 3rd",
  "Class 4th",
  "Class 5th",
  "Class 6th",
  "Class 7th",
  "Class 8th",
  "Class 9th",
  "Class 10th",
  "Class 11th",
  "Class 12th"
];

export const ALL_SUBJECTS = [
  "Mathematics",
  "English",
  "Hindi",
  "Science",
  "Social Science",
  "Computer",
  "Sanskrit"
];

export function formatClassDisplay(cls) {
  return String(cls || "Class 5th");
}

export function calculateGrade(pct = 0) {
  const n = Number(pct) || 0;
  if (n >= 90) return "A+";
  if (n >= 80) return "A";
  if (n >= 70) return "B+";
  if (n >= 60) return "B";
  if (n >= 50) return "C";
  if (n >= 35) return "D";
  return "F";
}

export async function fetchSchoolConfig() {
  return {
    schoolId: SCHOOL_ID,
    schoolName: SCHOOL_NAME,
    session: SCHOOL_SESSION,
    classes: ALL_CLASSES,
    subjects: ALL_SUBJECTS
  };
}

export function getIstTodayKey() {
  return "2026-12-23";
}

export function normalizeClassKey(cls) {
  return String(cls || "Class 5th").trim();
}

export function getSchoolIdCode(name = "") {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (words.length >= 4) return words.slice(0, 4).map((w) => w[0].toUpperCase()).join("");
  return (String(name).replace(/[^a-zA-Z]/g, "").slice(0, 4) || "SCHL").toUpperCase();
}

export function generateDefaultPassword(fullName = "") {
  const first = String(fullName).trim().split(/\s+/)[0] || "user";
  return `${first.toLowerCase()}123`;
}

export function generateStudentUniqueId() {
  return "DEMO05001";
}

export function generateFacultyUniqueId() {
  return "TEDEMO01";
}

export function objectToList(obj) {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj).map(([id, val]) => ({ id, ...(val || {}) }));
}

export function flattenStudents(studentsRoot) {
  if (!studentsRoot || typeof studentsRoot !== "object") return [];
  const out = [];
  for (const [key, val] of Object.entries(studentsRoot)) {
    if (val && typeof val === "object" && (val.name || val.fullName || val.studentId)) {
      out.push({ id: key, ...val });
    } else if (val && typeof val === "object") {
      for (const [sid, sdata] of Object.entries(val)) {
        if (sdata && typeof sdata === "object") out.push({ id: sid, ...sdata });
      }
    }
  }
  return out;
}

export async function dbGet() {
  return null;
}

export async function dbSet() {
  return true;
}

export async function dbPatch() {
  return true;
}

export async function dbPush() {
  return "ui-preview-id";
}

export async function dbDelete() {
  return true;
}

export async function logSystemActivity() {
  return true;
}

export function exportToCsv(filename = "preview.csv", rows = []) {
  if (typeof window === "undefined" || !rows.length) return;
  const headers = Object.keys(rows[0] || {});
  const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
