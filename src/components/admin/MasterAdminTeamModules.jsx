"use client";

import React, { useEffect, useMemo, useState } from "react";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { dbDelete, dbPatch, dbPush, getIstTodayKey, logSystemActivity, objectToList } from "@/lib/erpDb";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Send,
  Timer,
  Trash2,
  Users,
  X
} from "lucide-react";

const TIMER_PRESETS = [
  { id: "30m", label: "30 Min", ms: 30 * 60 * 1000 },
  { id: "1h", label: "1 Hour", ms: 60 * 60 * 1000 },
  { id: "2h", label: "2 Hours", ms: 2 * 60 * 60 * 1000 },
  { id: "4h", label: "4 Hours", ms: 4 * 60 * 60 * 1000 },
  { id: "1d", label: "24 Hours", ms: 24 * 60 * 60 * 1000 },
  { id: "custom", label: "Custom", ms: 0 }
];

function formatRemaining(dueAt, nowMs) {
  if (!dueAt) return { label: "No timer", overdue: false };
  const diff = Number(dueAt) - nowMs;
  const abs = Math.abs(diff);
  const mins = Math.floor(abs / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  const remH = hrs % 24;
  const remM = mins % 60;
  const text =
    days > 0 ? `${days}d ${remH}h` : hrs > 0 ? `${hrs}h ${remM}m` : `${Math.max(1, remM)}m`;
  if (diff < 0) return { label: `Overdue by ${text}`, overdue: true };
  return { label: `${text} left`, overdue: false };
}

export default function MasterAdminTeamModules({
  activeTab,
  profile,
  employeesList = [],
  onNotify,
  onError
}) {
  const isMaster = profile?.role === "master";
  const myEmpId = String(profile?.employeeId || profile?.uid || "OWN-MASTER");
  const todayKey = getIstTodayKey();

  const [tasks, setTasks] = useState([]);
  const [messagesMap, setMessagesMap] = useState({});
  const [directMsgsMap, setDirectMsgsMap] = useState({});
  const [attendanceMap, setAttendanceMap] = useState({});
  const [attDate, setAttDate] = useState(todayKey);
  const [nowMs, setNowMs] = useState(Date.now());

  // Manage Employees state
  const [empSearch, setEmpSearch] = useState("");
  const [areaFilter, setAreaFilter] = useState("all");
  const [selectedEmpId, setSelectedEmpId] = useState(null);
  const [chatText, setChatText] = useState("");
  const [chatPriority, setChatPriority] = useState("Normal");
  const [sendingChat, setSendingChat] = useState(false);

  // Tasks state
  const [taskFilter, setTaskFilter] = useState("all"); // all | active | urgent | overdue | completed
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    priority: "Normal",
    targetMode: "all", // "all" | "selected"
    selectedIds: [],
    timerPreset: "2h",
    customDue: ""
  });
  const [savingTask, setSavingTask] = useState(false);
  const [expandedPerfEmp, setExpandedPerfEmp] = useState({});

  useEffect(() => {
    const unsubTasks = onValue(ref(database, "employeeTasks"), (snap) => {
      setTasks(
        objectToList(snap.exists() ? snap.val() : null).sort(
          (a, b) => (b.createdAt || 0) - (a.createdAt || 0)
        )
      );
    });
    const unsubMsgs = onValue(ref(database, "employeeMessages"), (snap) => {
      setMessagesMap(snap.exists() ? snap.val() : {});
    });
    const unsubDirect = onValue(ref(database, "directMessages"), (snap) => {
      setDirectMsgsMap(snap.exists() ? snap.val() : {});
    });
    const unsubAtt = onValue(ref(database, "employeeAttendance"), (snap) => {
      setAttendanceMap(snap.exists() ? snap.val() : {});
    });
    const timer = setInterval(() => setNowMs(Date.now()), 15000);
    return () => {
      unsubTasks();
      unsubMsgs();
      unsubDirect();
      unsubAtt();
      clearInterval(timer);
    };
  }, []);

  // All employees (prioritize role === "employee", fall back cleanly if owners also listed)
  const employees = useMemo(() => {
    return employeesList
      .filter((e) => {
        const r = String(e.role || "").toLowerCase();
        return r === "employee" || r === "master";
      })
      .map((e) => ({
        ...e,
        empId: String(e.employeeId || e.id),
        name: e.fullName || e.name || "Employee",
        area: String(e.city || e.area || "HQ").trim() || "HQ",
        isOwner: String(e.role || "").toLowerCase() === "master"
      }))
      .sort((a, b) => {
        if (a.isOwner !== b.isOwner) return a.isOwner ? 1 : -1;
        return a.area.localeCompare(b.area);
      });
  }, [employeesList]);

  const operationalEmployees = useMemo(() => {
    const ops = employees.filter((e) => !e.isOwner);
    return ops.length > 0 ? ops : employees;
  }, [employees]);

  // Distinct areas with counts for highlighting
  const areaCounts = useMemo(() => {
    const map = {};
    for (const emp of employees) {
      const a = emp.area || "HQ";
      map[a] = (map[a] || 0) + 1;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [employees]);

  // Compute live performance metrics for every employee based on tasks & urgent timers
  const employeePerformance = useMemo(() => {
    return operationalEmployees.map((emp) => {
      const myTasks = tasks.filter(
        (t) => t.assigneeId === emp.empId || t.assigneeId === "ALL"
      );
      let completedOnTime = 0;
      let completedLate = 0;
      let urgentOverdue = 0;
      let normalOverdue = 0;
      let pendingActive = 0;

      const enrichedTasks = myTasks.map((t) => {
        const isDone = t.status === "completed" || Boolean(t.completedBy?.[emp.empId]);
        const doneAt = t.completedBy?.[emp.empId]?.at || t.completedAt || null;
        const isPastDue = Boolean(t.dueAt) && nowMs > Number(t.dueAt);
        const wasLate = isDone && Boolean(t.dueAt) && doneAt && Number(doneAt) > Number(t.dueAt);
        const isUrgent = String(t.priority || "Normal").toLowerCase() === "urgent";

        if (isDone) {
          if (wasLate) completedLate += 1;
          else completedOnTime += 1;
        } else if (isPastDue) {
          if (isUrgent) urgentOverdue += 1;
          else normalOverdue += 1;
        } else {
          pendingActive += 1;
        }

        return {
          ...t,
          isDone,
          doneAt,
          wasLate,
          isOverdue: !isDone && isPastDue,
          isUrgent
        };
      });

      // Performance Score: 100 baseline; -15 per urgent overdue/missed, -5 per normal overdue/late
      const penalty = urgentOverdue * 15 + normalOverdue * 5 + completedLate * 5;
      const score = myTasks.length === 0 ? 100 : Math.max(0, Math.min(100, 100 - penalty));
      const threadKey = [myEmpId, emp.empId].sort().join("__");
      const dmList = objectToList(directMsgsMap?.[threadKey] || null);
      const legacyList = objectToList(messagesMap?.[emp.empId] || null);
      const msgs = [...dmList, ...legacyList].sort(
        (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
      );
      const urgentMsgCount = msgs.filter(
        (m) => String(m.priority || "").toLowerCase() === "urgent" && m.senderRole !== "master"
      ).length;

      // Employee attendance for selected date & total days present
      const attRec = attendanceMap?.[attDate]?.[emp.empId] || null;
      let totalDaysPresent = 0;
      for (const dayObj of Object.values(attendanceMap || {})) {
        if (dayObj?.[emp.empId]?.status === "Present") totalDaysPresent += 1;
      }

      return {
        ...emp,
        totalTasks: myTasks.length,
        completedOnTime,
        completedLate,
        urgentOverdue,
        normalOverdue,
        pendingActive,
        score,
        tasks: enrichedTasks,
        messages: msgs,
        urgentMsgCount,
        attToday: attRec,
        totalDaysPresent
      };
    });
  }, [operationalEmployees, tasks, messagesMap, directMsgsMap, attendanceMap, attDate, myEmpId, nowMs]);

  const filteredEmployees = useMemo(() => {
    const q = empSearch.toLowerCase().trim();
    return employeePerformance.filter((e) => {
      const matchesArea = areaFilter === "all" || e.area === areaFilter;
      const matchesSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.empId.toLowerCase().includes(q) ||
        e.area.toLowerCase().includes(q) ||
        String(e.designation || "").toLowerCase().includes(q) ||
        String(e.department || "").toLowerCase().includes(q);
      return matchesArea && matchesSearch;
    });
  }, [employeePerformance, areaFilter, empSearch]);

  const selectedEmp = useMemo(() => {
    if (!selectedEmpId) return null;
    return (
      employeePerformance.find((e) => e.empId === selectedEmpId) ||
      employees.find((e) => e.empId === selectedEmpId) ||
      null
    );
  }, [selectedEmpId, employeePerformance, employees]);

  const handleSendMessage = async (targetEmpId, e) => {
    if (e) e.preventDefault();
    if (!chatText.trim() || !targetEmpId) return;
    setSendingChat(true);
    try {
      const threadKey = [myEmpId, targetEmpId].sort().join("__");
      await dbPush(`directMessages/${threadKey}`, {
        senderId: myEmpId,
        senderName: profile?.name || (isMaster ? "Master Admin" : "Admin"),
        senderRole: isMaster ? "master" : "employee",
        recipientId: targetEmpId,
        priority: chatPriority,
        text: chatText.trim(),
        timestamp: Date.now(),
        dateLabel: new Date().toLocaleString("en-IN", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit"
        })
      });
      setChatText("");
      setChatPriority("Normal");
      onNotify?.("1-on-1 message sent live.");
    } catch (err) {
      onError?.(err.message);
    } finally {
      setSendingChat(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    if (taskForm.targetMode === "selected" && taskForm.selectedIds.length === 0) {
      onError?.("Please select at least one employee, or switch to 'All Employees at Once'.");
      return;
    }
    setSavingTask(true);
    try {
      let dueAt = null;
      if (taskForm.timerPreset === "custom") {
        if (taskForm.customDue) {
          dueAt = new Date(taskForm.customDue).getTime();
        }
      } else {
        const preset = TIMER_PRESETS.find((p) => p.id === taskForm.timerPreset);
        if (preset && preset.ms > 0) dueAt = Date.now() + preset.ms;
      }

      const targets =
        taskForm.targetMode === "all"
          ? [{ empId: "ALL", name: "All Employees", area: "All Areas" }]
          : taskForm.selectedIds.map((id) => {
              const found = operationalEmployees.find((emp) => emp.empId === id);
              return {
                empId: id,
                name: found?.name || id,
                area: found?.area || "HQ"
              };
            });

      for (const t of targets) {
        await dbPush("employeeTasks", {
          title: taskForm.title.trim(),
          description: taskForm.description.trim(),
          priority: taskForm.priority,
          assigneeId: t.empId,
          assigneeName: t.name,
          assigneeArea: t.area,
          assignedBy: profile?.name || "Master Admin",
          assignedById: myEmpId,
          timerPreset: taskForm.timerPreset,
          dueAt,
          status: "pending",
          createdAt: Date.now()
        });
      }

      await logSystemActivity({
        actorId: myEmpId,
        actorName: profile?.name || "Master Admin",
        role: profile?.role || "master",
        action: "ASSIGN_TASK",
        target: `${taskForm.title.trim()} (${taskForm.priority}) -> ${targets.length === 1 ? targets[0].name : `${targets.length} employees`}`
      });

      setTaskForm({
        title: "",
        description: "",
        priority: "Normal",
        targetMode: "all",
        selectedIds: [],
        timerPreset: "2h",
        customDue: ""
      });
      onNotify?.(
        taskForm.targetMode === "all"
          ? "Task assigned to all employees at once."
          : `Task assigned to ${targets.length} selected employee(s).`
      );
    } catch (err) {
      onError?.(err.message);
    } finally {
      setSavingTask(false);
    }
  };

  const handleMarkTaskDone = async (task, empIdForDone) => {
    try {
      const doneAt = Date.now();
      const targetKey = empIdForDone || myEmpId;
      if (task.assigneeId === "ALL") {
        await dbPatch(`employeeTasks/${task.id}/completedBy/${targetKey}`, {
          at: doneAt,
          by: profile?.name || targetKey
        });
      } else {
        await dbPatch(`employeeTasks/${task.id}`, {
          status: "completed",
          completedAt: doneAt,
          completedByName: profile?.name || targetKey
        });
      }
      onNotify?.(`Marked "${task.title}" completed.`);
    } catch (err) {
      onError?.(err.message);
    }
  };

  // Filtered tasks list
  const visibleTasks = useMemo(() => {
    const base = isMaster
      ? tasks
      : tasks.filter((t) => t.assigneeId === "ALL" || t.assigneeId === myEmpId);

    return base.filter((t) => {
      const isDone =
        t.status === "completed" ||
        (!isMaster && Boolean(t.completedBy?.[myEmpId]));
      const isOverdue = !isDone && Boolean(t.dueAt) && nowMs > Number(t.dueAt);
      const isUrgent = String(t.priority || "Normal").toLowerCase() === "urgent";
      if (taskFilter === "active") return !isDone && !isOverdue;
      if (taskFilter === "urgent") return isUrgent;
      if (taskFilter === "overdue") return isOverdue;
      if (taskFilter === "completed") return isDone;
      return true;
    });
  }, [tasks, isMaster, myEmpId, taskFilter, nowMs]);

  // =========================================================================
  // TAB: MANAGE EMPLOYEES (Highlighted by Area + Detail & Communication)
  // =========================================================================
  if (activeTab === "employees") {
    return (
      <div className="space-y-5 text-xs">
        <div className="rounded-2xl border border-[#DCE8FF] bg-gradient-to-r from-white via-white to-[#EEF4FF] p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#071430] font-heading flex items-center gap-2">
              <Users className="h-5 w-5 text-[#0156FF]" />
              Manage Employees by Area
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any employee to view full details, performance score, and direct communication.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={attDate}
              onChange={(e) => setAttDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700"
            />
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={empSearch}
                onChange={(e) => setEmpSearch(e.target.value)}
                placeholder="Search employee, area or ID..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 focus:border-[#0156FF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* All Admins / Employees Attendance Summary */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
            <p className="text-[11px] text-slate-500 font-semibold">Total Admins / Staff</p>
            <p className="text-xl font-bold text-slate-900 font-mono">{employeePerformance.length}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <p className="text-[11px] text-emerald-700 font-semibold">Present ({attDate})</p>
            <p className="text-xl font-bold text-emerald-700 font-mono">
              {employeePerformance.filter((e) => e.attToday?.status === "Present").length}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
            <p className="text-[11px] text-amber-800 font-semibold">Not Marked</p>
            <p className="text-xl font-bold text-amber-800 font-mono">
              {employeePerformance.filter((e) => e.attToday?.status !== "Present").length}
            </p>
          </div>
        </div>

        {/* Highlighted Area Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAreaFilter("all")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-bold transition-all cursor-pointer ${
              areaFilter === "all"
                ? "bg-[#0156FF] text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:border-[#0156FF]"
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            All Areas ({employeePerformance.length})
          </button>
          {areaCounts.map(([areaName, count]) => (
            <button
              key={areaName}
              type="button"
              onClick={() => setAreaFilter(areaName)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-bold transition-all cursor-pointer ${
                areaFilter === areaName
                  ? "bg-[#0156FF] text-white shadow-xs"
                  : "bg-[#EEF4FF] border border-[#DCE8FF] text-[#0156FF] hover:bg-blue-100"
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              {areaName} ({count})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Area-Highlighted Employee Cards */}
          <div className={`${selectedEmp ? "lg:col-span-6" : "lg:col-span-12"} grid grid-cols-1 ${selectedEmp ? "sm:grid-cols-1" : "md:grid-cols-2 lg:grid-cols-3"} gap-4`}>
            {filteredEmployees.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                No employees found. Add employees from <strong>Add Account</strong> tab.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const isSelected = selectedEmp?.empId === emp.empId;
                const scoreColor =
                  emp.score >= 80
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : emp.score >= 50
                    ? "bg-amber-50 text-amber-800 border-amber-200"
                    : "bg-rose-50 text-rose-700 border-rose-200";
                return (
                  <button
                    key={emp.empId}
                    type="button"
                    onClick={() => setSelectedEmpId(emp.empId)}
                    className={`text-left rounded-2xl border p-4 transition-all cursor-pointer space-y-3 ${
                      isSelected
                        ? "border-[#0156FF] bg-[#F4F8FF] shadow-md ring-1 ring-[#0156FF]"
                        : "border-slate-200 bg-white hover:border-[#0156FF] shadow-2xs"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0156FF] px-2.5 py-0.5 text-[10px] font-bold text-white mb-1.5">
                          <MapPin className="h-3 w-3" /> {emp.area}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900 font-heading">{emp.name}</h3>
                        <p className="text-[11px] text-slate-500">
                          <span className="font-mono font-bold text-[#0156FF]">{emp.empId}</span> • {emp.designation || "Manager"}
                        </p>
                      </div>
                      <span className={`rounded-lg border px-2 py-1 font-mono text-[11px] font-bold ${scoreColor}`}>
                        {emp.score}%
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${emp.attToday?.status === "Present" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
                        {emp.attToday?.status === "Present" ? `Present (${emp.attToday.timeIn || "Logged"})` : "Not Marked"}
                      </span>
                      <span className="text-slate-600 font-semibold">
                        Days: {emp.totalDaysPresent} • Done: {emp.completedOnTime + emp.completedLate}
                      </span>
                      {emp.urgentOverdue > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 font-bold text-rose-700">
                          <AlertTriangle className="h-3 w-3" /> {emp.urgentOverdue} Urgent Overdue
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-bold text-[#0156FF]">
                        <MessageSquare className="h-3.5 w-3.5" />
                        {emp.messages.length}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Right: Employee Details & Live Communication Panel */}
          {selectedEmp && (
            <div className="lg:col-span-6 rounded-2xl border border-[#DCE8FF] bg-white p-5 shadow-sm space-y-4 h-fit sticky top-20">
              <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 font-heading">{selectedEmp.name}</h2>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-2.5 py-0.5 text-[10px] font-bold text-[#0156FF]">
                      <MapPin className="h-3 w-3" /> {selectedEmp.area}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    ID: <span className="font-mono font-bold">{selectedEmp.empId}</span> • {selectedEmp.designation} • {selectedEmp.department}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEmpId(null)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Contact & Performance Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="rounded-xl bg-[#F8FAFF] border border-[#DCE8FF] p-2.5">
                  <p className="text-[10px] text-slate-500 font-semibold">Performance</p>
                  <p className="text-base font-bold text-[#0156FF] font-mono">{selectedEmp.score}%</p>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                  <p className="text-[10px] text-emerald-700 font-semibold">On Time</p>
                  <p className="text-base font-bold text-emerald-700 font-mono">{selectedEmp.completedOnTime}</p>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5">
                  <p className="text-[10px] text-rose-700 font-semibold">Urgent Missed</p>
                  <p className="text-base font-bold text-rose-700 font-mono">{selectedEmp.urgentOverdue}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-[10px] text-slate-600 font-semibold">Active Tasks</p>
                  <p className="text-base font-bold text-slate-900 font-mono">{selectedEmp.pendingActive}</p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1 text-[11px]">
                <p><strong>Email:</strong> {selectedEmp.email || "-"}</p>
                <p><strong>Phone:</strong> {selectedEmp.phone || "-"}</p>
                <p><strong>Area / Territory:</strong> {selectedEmp.area}</p>
                <p><strong>Attendance ({attDate}):</strong> {selectedEmp.attToday?.status === "Present" ? `Present at ${selectedEmp.attToday.timeIn || "Logged"}` : "Not Marked Yet"} • <strong>Total Days Present:</strong> {selectedEmp.totalDaysPresent || 0}</p>
                {selectedEmp.attToday?.selfieDataUrl && (
                  <div className="pt-2 flex items-center gap-3">
                    <img
                      src={selectedEmp.attToday.selfieDataUrl}
                      alt={`${selectedEmp.name} attendance selfie`}
                      className="h-16 w-20 rounded-xl object-cover border border-[#DCE8FF]"
                    />
                    <span className="text-[11px] font-semibold text-emerald-700">
                      Verified Selfie • {selectedEmp.attToday.timeIn || "Logged"}
                    </span>
                  </div>
                )}
                <p><strong>Status:</strong> {selectedEmp.status || "Active"}</p>
              </div>

              {/* Direct Communication Thread */}
              <div className="space-y-2.5 border-t border-slate-100 pt-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-[#0156FF]" />
                  Direct Communication ({selectedEmp.messages?.length || 0})
                </h3>
                <div className="max-h-56 overflow-y-auto space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  {(!selectedEmp.messages || selectedEmp.messages.length === 0) ? (
                    <p className="text-center text-slate-400 py-4">No messages yet. Start communicating below.</p>
                  ) : (
                    selectedEmp.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-2.5 border text-[11px] ${
                          String(m.priority || "").toLowerCase() === "urgent"
                            ? "border-rose-300 bg-rose-50"
                            : m.senderRole === "master"
                            ? "border-[#DCE8FF] bg-white ml-6"
                            : "border-slate-200 bg-white mr-6"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-bold">
                          <span className="text-slate-900">{m.senderName}</span>
                          <div className="flex items-center gap-1.5">
                            {String(m.priority || "").toLowerCase() === "urgent" && (
                              <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[9px] text-white">URGENT</span>
                            )}
                            <span className="text-[10px] font-normal text-slate-400">{m.dateLabel}</span>
                          </div>
                        </div>
                        <p className="mt-1 text-slate-700">{m.text}</p>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={(e) => handleSendMessage(selectedEmp.empId, e)} className="flex flex-wrap gap-2">
                  <select
                    value={chatPriority}
                    onChange={(e) => setChatPriority(e.target.value)}
                    className={`rounded-xl border px-2.5 py-2 font-bold ${
                      chatPriority === "Urgent"
                        ? "border-rose-300 bg-rose-50 text-rose-700"
                        : "border-slate-200 bg-slate-50 text-slate-700"
                    }`}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                  <input
                    required
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder={`Send update to ${selectedEmp.name}...`}
                    className="flex-1 min-w-[160px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 focus:border-[#0156FF] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingChat}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0156FF] px-4 py-2 font-bold text-white hover:bg-[#0038B8] disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" /> Send
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // TAB: TASKS & EXPANDABLE EMPLOYEE PERFORMANCE CHART
  // =========================================================================
  if (activeTab === "tasks") {
    const myEmpMessages = objectToList(messagesMap?.[myEmpId] || null).sort(
      (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
    );
    const maxScore = 100;

    return (
      <div className="space-y-6 text-xs">
        <div className="rounded-2xl border border-[#DCE8FF] bg-gradient-to-r from-white via-white to-[#EEF4FF] p-5 shadow-xs">
          <h1 className="text-xl font-bold text-[#071430] font-heading flex items-center gap-2">
            <Timer className="h-5 w-5 text-[#0156FF]" />
            {isMaster ? "Employee Tasks & Live Performance" : "My Assigned Tasks & Updates"}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {isMaster
              ? "Assign timed tasks (Urgent / Normal) to all employees or selected individuals. Missed urgent tasks automatically lower performance."
              : "Complete your assigned tasks before the timer expires and send urgent/normal updates to Master Admin."}
          </p>
        </div>

        {/* MASTER ADMIN: ASSIGN TASK FORM */}
        {isMaster && (
          <form onSubmit={handleCreateTask} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#0156FF]" /> Assign New Task
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="lg:col-span-2">
                <label className="block mb-1 font-semibold text-slate-700">Task Title *</label>
                <input
                  required
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  placeholder="e.g. Visit Lucknow Public School for Demo"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                />
              </div>

              <div>
                <label className="block mb-1 font-semibold text-slate-700">Priority *</label>
                <select
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 font-bold ${
                    taskForm.priority === "Urgent"
                      ? "border-rose-300 bg-rose-50 text-rose-700"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  <option value="Normal">Normal</option>
                  <option value="Urgent">Urgent (-15% if overdue)</option>
                </select>
              </div>

              <div>
                <label className="block mb-1 font-semibold text-slate-700">Timer / Deadline *</label>
                <select
                  value={taskForm.timerPreset}
                  onChange={(e) => setTaskForm({ ...taskForm, timerPreset: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold"
                >
                  {TIMER_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>{p.label}</option>
                  ))}
                </select>
              </div>

              {taskForm.timerPreset === "custom" && (
                <div className="lg:col-span-2">
                  <label className="block mb-1 font-semibold text-slate-700">Custom Deadline Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={taskForm.customDue}
                    onChange={(e) => setTaskForm({ ...taskForm, customDue: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                  />
                </div>
              )}

              <div className="lg:col-span-4">
                <label className="block mb-1 font-semibold text-slate-700">Task Details / Instructions</label>
                <textarea
                  rows={2}
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  placeholder="Write clear instructions for the employee..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                />
              </div>
            </div>

            {/* Target Selection: All at once OR Specific Employee(s) */}
            <div className="rounded-xl border border-[#DCE8FF] bg-[#F8FAFF] p-3.5 space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setTaskForm({ ...taskForm, targetMode: "all", selectedIds: [] })}
                  className={`rounded-lg px-3.5 py-1.5 font-bold cursor-pointer ${
                    taskForm.targetMode === "all"
                      ? "bg-[#0156FF] text-white"
                      : "bg-white border border-slate-200 text-slate-700"
                  }`}
                >
                  Send to All Employees at Once
                </button>
                <button
                  type="button"
                  onClick={() => setTaskForm({ ...taskForm, targetMode: "selected" })}
                  className={`rounded-lg px-3.5 py-1.5 font-bold cursor-pointer ${
                    taskForm.targetMode === "selected"
                      ? "bg-[#0156FF] text-white"
                      : "bg-white border border-slate-200 text-slate-700"
                  }`}
                >
                  Select Specific Employee(s)
                </button>
              </div>

              {taskForm.targetMode === "selected" && (
                <div className="flex flex-wrap gap-2">
                  {operationalEmployees.map((emp) => {
                    const checked = taskForm.selectedIds.includes(emp.empId);
                    return (
                      <button
                        key={emp.empId}
                        type="button"
                        onClick={() => {
                          setTaskForm((prev) => ({
                            ...prev,
                            selectedIds: checked
                              ? prev.selectedIds.filter((id) => id !== emp.empId)
                              : [...prev.selectedIds, emp.empId]
                          }));
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-semibold cursor-pointer ${
                          checked
                            ? "bg-[#0156FF] text-white border-[#0156FF]"
                            : "bg-white text-slate-700 border-slate-300 hover:border-[#0156FF]"
                        }`}
                      >
                        <MapPin className="h-3 w-3" />
                        {emp.name} ({emp.area})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingTask}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0156FF] px-6 py-2.5 font-bold text-white hover:bg-[#0038B8] disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {savingTask ? "Assigning..." : "Assign Task"}
            </button>
          </form>
        )}

        {/* MASTER ADMIN: EXPANDABLE EMPLOYEE PERFORMANCE CHART */}
        {isMaster && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 font-heading flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#0156FF]" />
                  Employee Performance Chart
                </h2>
                <p className="text-[11px] text-slate-500">
                  Urgent overdue tasks decrease score by 15%. Click Expand on any employee to inspect how they are working.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {employeePerformance.map((emp) => {
                const isExpanded = Boolean(expandedPerfEmp[emp.empId]);
                const barColor =
                  emp.score >= 80
                    ? "bg-emerald-500"
                    : emp.score >= 50
                    ? "bg-amber-500"
                    : "bg-rose-500";
                return (
                  <div key={emp.empId} className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                    <div className="p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">{emp.name}</span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-2 py-0.5 text-[10px] font-bold text-[#0156FF]">
                            <MapPin className="h-2.5 w-2.5" /> {emp.area}
                          </span>
                          {emp.urgentOverdue > 0 && (
                            <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                              {emp.urgentOverdue} Urgent Missed
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">{emp.score}%</span>
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedPerfEmp((prev) => ({ ...prev, [emp.empId]: !prev[emp.empId] }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-[#0156FF] hover:bg-blue-50 cursor-pointer"
                          >
                            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                            {isExpanded ? "Hide Details" : "Expand"}
                          </button>
                        </div>
                      </div>

                      <div className="h-2.5 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${Math.min(100, (emp.score / maxScore) * 100)}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 font-semibold">
                        <span>Total: {emp.totalTasks}</span>
                        <span className="text-emerald-700">On-Time: {emp.completedOnTime}</span>
                        <span className="text-amber-700">Late: {emp.completedLate + emp.normalOverdue}</span>
                        <span className="text-rose-700">Urgent Overdue: {emp.urgentOverdue}</span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-slate-200 bg-white p-3.5 space-y-2">
                        <p className="text-[11px] font-bold text-slate-700">
                          Task-by-Task Work Log for {emp.name}
                        </p>
                        {emp.tasks.length === 0 ? (
                          <p className="text-slate-400">No tasks assigned yet.</p>
                        ) : (
                          emp.tasks.map((tk) => {
                            const rem = formatRemaining(tk.dueAt, nowMs);
                            return (
                              <div key={tk.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                                <div>
                                  <span className={`mr-2 rounded px-1.5 py-0.5 text-[9px] font-bold ${tk.isUrgent ? "bg-rose-600 text-white" : "bg-blue-100 text-[#0156FF]"}`}>
                                    {tk.priority}
                                  </span>
                                  <span className="font-bold text-slate-900">{tk.title}</span>
                                </div>
                                <span
                                  className={`font-bold text-[10px] ${
                                    tk.isDone
                                      ? tk.wasLate ? "text-amber-700" : "text-emerald-700"
                                      : rem.overdue
                                      ? "text-rose-700"
                                      : "text-slate-600"
                                  }`}
                                >
                                  {tk.isDone ? (tk.wasLate ? "Completed Late" : "Completed On Time") : rem.label}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* EMPLOYEE ONLY: COMMUNICATE WITH MASTER ADMIN */}
        {!isMaster && (
          <div className="rounded-2xl border border-[#DCE8FF] bg-white p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#0156FF]" />
              Send Update to Master Admin
            </h2>
            <div className="max-h-48 overflow-y-auto space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              {myEmpMessages.length === 0 ? (
                <p className="text-slate-400 text-center py-2">Share urgent updates or progress with Master Admin here.</p>
              ) : (
                myEmpMessages.map((m) => (
                  <div key={m.id} className={`rounded-lg border p-2 ${String(m.priority || "").toLowerCase() === "urgent" ? "border-rose-300 bg-rose-50" : "border-slate-200 bg-white"}`}>
                    <div className="flex justify-between font-bold">
                      <span>{m.senderName}</span>
                      <span className="text-[10px] text-slate-400">{m.dateLabel}</span>
                    </div>
                    <p className="mt-0.5 text-slate-700">{m.text}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={(e) => handleSendMessage(myEmpId, e)} className="flex flex-wrap gap-2">
              <select
                value={chatPriority}
                onChange={(e) => setChatPriority(e.target.value)}
                className={`rounded-xl border px-3 py-2 font-bold ${chatPriority === "Urgent" ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}
              >
                <option value="Normal">Normal</option>
                <option value="Urgent">Urgent</option>
              </select>
              <input
                required
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Write update for Master Admin..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              />
              <button type="submit" disabled={sendingChat} className="inline-flex items-center gap-1.5 rounded-xl bg-[#0156FF] px-4 py-2 font-bold text-white cursor-pointer">
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </form>
          </div>
        )}

        {/* TASKS FEED WITH LIVE COUNTDOWN TIMERS */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 font-heading">
              Task Queue ({visibleTasks.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {["all", "active", "urgent", "overdue", "completed"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTaskFilter(f)}
                  className={`rounded-lg px-2.5 py-1 font-bold capitalize cursor-pointer ${
                    taskFilter === f ? "bg-[#0156FF] text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {visibleTasks.length === 0 ? (
            <p className="text-slate-500 text-center py-6">No tasks match this filter.</p>
          ) : (
            <div className="space-y-3">
              {visibleTasks.map((t) => {
                const isDone =
                  t.status === "completed" ||
                  (!isMaster && Boolean(t.completedBy?.[myEmpId]));
                const rem = formatRemaining(t.dueAt, nowMs);
                const isUrgent = String(t.priority || "Normal").toLowerCase() === "urgent";
                return (
                  <div
                    key={t.id}
                    className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      !isDone && rem.overdue && isUrgent
                        ? "border-rose-300 bg-rose-50/60"
                        : isDone
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                            isUrgent ? "bg-rose-600 text-white" : "bg-[#EEF4FF] text-[#0156FF]"
                          }`}
                        >
                          {t.priority}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{t.title}</h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                          <MapPin className="h-2.5 w-2.5 text-[#0156FF]" />
                          {t.assigneeName} ({t.assigneeArea})
                        </span>
                      </div>
                      {t.description && <p className="text-slate-600">{t.description}</p>}
                      <div className="flex items-center gap-3 text-[11px] font-semibold">
                        <span className={`inline-flex items-center gap-1 ${rem.overdue && !isDone ? "text-rose-700 font-bold" : "text-slate-500"}`}>
                          <Clock className="h-3 w-3" />
                          {isDone ? "Completed" : rem.label}
                        </span>
                        {t.dueAt && (
                          <span className="text-slate-400">
                            Due: {new Date(t.dueAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!isDone ? (
                        <button
                          type="button"
                          onClick={() => handleMarkTaskDone(t, isMaster ? t.assigneeId : myEmpId)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1.5 font-bold text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Done
                        </span>
                      )}
                      {isMaster && (
                        <button
                          type="button"
                          onClick={() => dbDelete(`employeeTasks/${t.id}`)}
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 cursor-pointer"
                          title="Delete Task"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}
