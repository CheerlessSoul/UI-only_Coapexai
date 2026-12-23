"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { database } from "@/lib/firebase";
import { onValue, ref, update } from "firebase/database";
import { Bell, Camera, CheckCheck, Clock, MapPin, X } from "lucide-react";

export default function MasterNotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const unsub = onValue(
      ref(database, "masterNotifications"),
      (snap) => {
        if (!snap.exists()) {
          setNotifications([]);
          return;
        }
        const list = Object.entries(snap.val())
          .map(([id, val]) => ({ id, ...val }))
          .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        setNotifications(list);
      },
      () => {}
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open && !selected) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setSelected(null);
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, selected]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleOpenNotification = async (notif) => {
    setSelected(notif);
    setOpen(false);
    if (!notif.read && notif.id) {
      try {
        await update(ref(database, `masterNotifications/${notif.id}`), { read: true });
      } catch (err) {
        console.warn("Could not mark notification read:", err);
      }
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    const patch = {};
    unread.forEach((n) => {
      patch[`${n.id}/read`] = true;
    });
    try {
      await update(ref(database, "masterNotifications"), patch);
    } catch (err) {
      console.warn("Could not mark all read:", err);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Attendance Notifications"
        aria-label="Attendance Notifications"
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-[#EEF4FF] hover:text-[#0156FF] cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel (Portaled so header never traps z-index) */}
      {open &&
        mounted &&
        createPortal(
          <div className="fixed inset-0 z-[95]">
            <div className="fixed inset-0" onClick={() => setOpen(false)} />
            <div className="fixed right-3 top-[4.5rem] sm:right-6 z-10 w-[calc(100vw-1.5rem)] max-w-sm overflow-hidden rounded-2xl border border-[#DCE8FF] bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#DCE8FF] bg-[#F6F9FF] px-4 py-3">
                <div>
                  <h3 className="text-xs font-bold text-[#071430] font-heading">
                    Attendance Notifications
                  </h3>
                  <p className="text-[10px] text-slate-500">
                    {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#EEF4FF] px-2 py-1 text-[10px] font-bold text-[#0156FF] hover:bg-[#DCE8FF] cursor-pointer"
                    >
                      <CheckCheck className="h-3 w-3" />
                      <span>Read all</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-slate-400">
                    No attendance selfies yet.
                  </div>
                ) : (
                  notifications.slice(0, 30).map((notif) => (
                    <button
                      key={notif.id}
                      type="button"
                      onClick={() => handleOpenNotification(notif)}
                      className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F4F8FF] cursor-pointer ${
                        !notif.read ? "bg-[#EEF4FF]/55" : "bg-white"
                      }`}
                    >
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#DCE8FF] bg-slate-100 flex items-center justify-center">
                        {notif.selfieDataUrl ? (
                          <img
                            src={notif.selfieDataUrl}
                            alt={notif.name || "Selfie"}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Camera className="h-4 w-4 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#071430]">
                          {notif.name || notif.empId} marked Present
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {notif.timeIn || "Today"} • {notif.area || "HQ"}
                        </p>
                        <p className="mt-0.5 text-[10px] font-semibold text-[#0156FF]">
                          Click to view selfie →
                        </p>
                      </div>
                      {!notif.read && (
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Full Selfie Preview Modal */}
      {selected &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Attendance selfie preview"
          >
            <div
              className="fixed inset-0 bg-[#071430]/65 backdrop-blur-sm"
              onClick={() => setSelected(null)}
            />
            <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#DCE8FF] bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#DCE8FF] bg-gradient-to-r from-white to-[#EEF4FF] px-5 py-4">
                <div>
                  <h2 className="text-sm font-bold text-[#071430] font-heading">
                    {selected.name || selected.empId}
                  </h2>
                  <p className="text-[11px] font-mono text-slate-500">{selected.empId}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#DCE8FF] bg-slate-100 flex items-center justify-center">
                  {selected.selfieDataUrl ? (
                    <img
                      src={selected.selfieDataUrl}
                      alt={`${selected.name} attendance selfie`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <p className="text-xs text-slate-400">No selfie image attached.</p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-[10px] font-semibold text-emerald-700 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> Check-In
                    </p>
                    <p className="mt-0.5 font-bold text-emerald-900">
                      {selected.timeIn || "Logged"}
                    </p>
                    <p className="text-[10px] font-mono text-emerald-700">{selected.dateKey}</p>
                  </div>
                  <div className="rounded-xl border border-[#DCE8FF] bg-[#F6F9FF] p-3">
                    <p className="text-[10px] font-semibold text-[#0156FF] flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> Location
                    </p>
                    <p className="mt-0.5 font-bold text-[#071430]">
                      {selected.area || "HQ"}
                    </p>
                    <p className="text-[10px] text-slate-500">Status: Present</p>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
