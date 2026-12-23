// UI-only static template helpers (no API dispatch)

export const WHATSAPP_TEMPLATES = {
  daily_homework: { name: "daily_homework", label: "Daily Homework Update" },
  attendance_alert: { name: "attendance_alert", label: "Attendance Alert" },
  fee_reminder: { name: "fee_reminder", label: "Fee Reminder" },
  exam_schedule: { name: "exam_schedule", label: "Exam Schedule" },
  school_notice: { name: "school_notice", label: "School Notice" }
};

export function formatHomeworkWhatsAppText(studentName, className, date, subjects = []) {
  const lines = (subjects || []).map((s) => `• *${s.subject}*: ${s.homework}`).join("\n");
  return `*CoApexAI School*\n*Student:* ${studentName}\n*Class:* ${className}\n*Date:* ${date}\n\n${lines}`;
}

export function buildHomeworkTemplatePayload() {
  return {};
}
