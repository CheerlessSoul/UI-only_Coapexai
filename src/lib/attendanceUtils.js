export function getTodayIsoKey() {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export function parseStudentAttendanceSnapshot(rawMap, uid, studentId) {
  const matched = [];
  if (rawMap && typeof rawMap === "object") {
    for (const [dateKey, entries] of Object.entries(rawMap)) {
      if (!entries || typeof entries !== "object") continue;
      for (const [recKey, rec] of Object.entries(entries)) {
        if (!rec || typeof rec !== "object") continue;
        const hits =
          (uid && (recKey === uid || rec.uid === uid || rec.studentId === uid)) ||
          (studentId && (recKey === studentId || rec.studentId === studentId));
        if (!hits) continue;

        const parsedDate = new Date(`${dateKey}T12:00:00`);
        const dayName = Number.isNaN(parsedDate.getTime())
          ? "Day"
          : parsedDate.toLocaleDateString("en-US", { weekday: "long" });
        const status = rec.status || "Present";
        const delta =
          rec.delta ||
          (status === "Present"
            ? "On Time (Before 09:15 AM)"
            : status === "Late"
            ? "Late Punch (After 09:15 AM)"
            : status === "Holiday"
            ? "Campus Holiday"
            : "Marked Absent");

        matched.push({
          date: dateKey,
          dateKey,
          day: dayName,
          timeIn: rec.timeIn || "--",
          timeOut: rec.timeOut || "--",
          gate: rec.gate || (rec.source === "rfid_esp32" ? "Gate #1 (CoRFID ESP32)" : "Class Register"),
          status,
          delta,
          source: rec.source || "portal"
        });
      }
    }
  }

  const isLive = matched.length > 0;
  const logs = isLive
    ? matched.sort((a, b) => (a.date < b.date ? 1 : -1))
    : [];

  const workingDays = logs.filter((l) => l.status !== "Holiday").length;
  const presentDays = logs.filter((l) => l.status === "Present").length;
  const lateDays = logs.filter((l) => l.status === "Late").length;
  const absentDays = logs.filter((l) => l.status === "Absent").length;
  const attendanceRate =
    workingDays > 0 ? Math.round(((presentDays + lateDays) / workingDays) * 1000) / 10 : 0;

  const todayKey = getTodayIsoKey();
  const todayLog = logs.find((l) => l.date === todayKey) || null;

  return {
    isLive,
    logs,
    todayLog,
    workingDays,
    presentDays,
    lateDays,
    absentDays,
    attendanceRate
  };
}
