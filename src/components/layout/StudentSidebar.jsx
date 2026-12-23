"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStudentAuth } from "@/lib/authContext";
import {
  LayoutDashboard,
  CalendarCheck2,
  BookOpenCheck,
  GraduationCap,
  FileSpreadsheet,
  Clock,
  MessageSquare,
  Megaphone,
  CreditCard,
  Trophy,
  Coins,
  User,
  LogOut,
  Building2,
  Sparkles,
  PanelLeftClose
} from "lucide-react";

export default function StudentSidebar({ onClose = null }) {
  const pathname = usePathname();
  const { student, coins, logout } = useStudentAuth();

  const navItems = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard, exact: true },
    { name: "Attendance", href: "/dashboard/attendance", icon: CalendarCheck2 },
    { name: "Homework", href: "/dashboard/homework", icon: BookOpenCheck },
    { name: "Academics & Notes", href: "/dashboard/academics", icon: GraduationCap },
    { name: "Exams & Results", href: "/dashboard/exams", icon: FileSpreadsheet },
    { name: "Timetable", href: "/dashboard/timetable", icon: Clock },
    { name: "Messages & Doubts", href: "/dashboard/messages", icon: MessageSquare },
    { name: "Notice Board", href: "/dashboard/notices", icon: Megaphone },
    { name: "Fees & Receipts", href: "/dashboard/fees", icon: CreditCard },
    { name: "Activities & Awards", href: "/dashboard/activities", icon: Trophy },
    { name: "CoWallet & Rewards", href: "/dashboard/wallet", icon: Coins, badge: `${coins ?? 0}` },
    { name: "My Profile & ID", href: "/dashboard/profile", icon: User }
  ];

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 z-40 border-r border-[#DCE8FF] bg-gradient-to-b from-white via-[#F6F9FF] to-[#EEF4FF] text-[#111827]">
      {/* Brand Lockup Header with Close Button */}
      <div className="mx-3.5 mt-4 mb-1 flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 border border-[#DCE8FF] shadow-2xs">
        <img src="/brand/coapexai_wordmark_electric_blue.svg" alt="CoApexAI" className="h-6 w-auto min-w-0" />
        {typeof onClose === "function" && (
          <button
            type="button"
            onClick={onClose}
            title="Close sidebar"
            aria-label="Close sidebar"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#DCE8FF] bg-[#F6F9FF] text-slate-600 transition-colors hover:bg-[#E4EEFF] hover:text-[#0156FF] cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Student Identity Summary Box */}
      <div className="mx-3.5 mt-3 rounded-2xl border border-[#DCE8FF] bg-white p-3.5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#0156FF] to-[#0038B8] text-white font-bold text-sm shadow-xs">
            {student?.photoURL ? (
              <img src={student.photoURL} alt={student?.name || "Student"} className="h-full w-full object-cover" />
            ) : (
              student?.name?.charAt(0) || "S"
            )}
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[#071430] font-heading">
              {student?.name || "Student"}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500">
              {student?.class || "Class 5th"} • #{student?.rollNo || "01"}
            </p>
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2 text-[10px] font-semibold text-slate-600">
          <Building2 className="h-3 w-3 text-[#0156FF] shrink-0" />
          <span className="truncate">{student?.schoolName || "Kamla Devi Shikshan Sansthan"}</span>
        </div>
      </div>

      {/* Primary Navigation Menu */}
      <div className="mt-5 flex-1 overflow-y-auto px-3 space-y-1">
        <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Navigation
        </p>

        {navItems.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                isActive
                  ? "bg-[#0156FF] text-white shadow-sm"
                  : "text-slate-700 hover:bg-[#E4EEFF] hover:text-[#0156FF]"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-[#EEF4FF] text-[#0156FF] group-hover:bg-[#0156FF] group-hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className="truncate">{item.name}</span>
              </div>

              {item.badge !== undefined && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold font-mono text-amber-800 border border-amber-200">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </div>

      {/* Bottom Footer Actions */}
      <div className="border-t border-[#DCE8FF] p-3.5 space-y-2.5 bg-white/80">
        <div className="flex items-center justify-between rounded-xl bg-[#EEF4FF] border border-[#B8D2FF] px-3 py-2 text-[11px]">
          <span className="flex items-center gap-1.5 font-semibold text-[#0038B8]">
            <Sparkles className="h-3.5 w-3.5 text-[#0156FF]" />
            Session
          </span>
          <span className="font-bold font-mono text-[#071430]">2026-27</span>
        </div>

        <button
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-700 active:scale-[0.98] cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
