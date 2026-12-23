"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStudentAuth } from "@/lib/authContext";
import { LogOut, Building2, Coins, ShieldCheck, Menu, PanelLeftOpen } from "lucide-react";

const ROUTE_TITLES = {
  "/dashboard": "Student Dashboard Overview",
  "/dashboard/attendance": "Gate Entry & Attendance Intelligence",
  "/dashboard/homework": "Daily Coursework & Assignments",
  "/dashboard/academics": "Syllabus, Notes & Assignment Submissions",
  "/dashboard/exams": "Examinations, Marks & Report Cards",
  "/dashboard/timetable": "Daily & Weekly Timetable",
  "/dashboard/messages": "Teacher Messaging & Doubts",
  "/dashboard/notices": "Notice Board",
  "/dashboard/notices/recent": "Latest Notice",
  "/dashboard/fees": "Fee Structure, Invoices & Receipts",
  "/dashboard/activities": "Sports, Clubs, Events & Certificates",
  "/dashboard/wallet": "CoWallet & Academic Rewards Hub",
  "/dashboard/profile": "Student Profile & Digital Smart ID"
};

export default function StudentNavbar({
  sidebarOpen = true,
  onToggleSidebar = null,
  onOpenMobileMenu = null
}) {
  const { student, logout, coins } = useStudentAuth();
  const pathname = usePathname();
  const pageTitle = ROUTE_TITLES[pathname] || "Student Learning Workspace";

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/85 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Drawer Button / Desktop Reopen Button + Logo / Section Title */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open student navigation menu"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          {!sidebarOpen && typeof onToggleSidebar === "function" && (
            <button
              type="button"
              onClick={onToggleSidebar}
              title="Open sidebar"
              aria-label="Open sidebar"
              className="hidden lg:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-[#EEF4FF] hover:text-[#0156FF] cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          <Link
            href="/dashboard"
            className="relative h-7 w-28 sm:h-8 sm:w-36 shrink-0 transition-opacity hover:opacity-90 lg:hidden"
          >
            <Image src="/brand/coapexai_wordmark_electric_blue.svg" alt="CoApexAI" fill className="object-contain" priority />
          </Link>

          <div className="hidden min-w-0 lg:flex items-center gap-2.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 font-heading leading-none">
                {pageTitle}
              </h2>
              <p className="mt-1 truncate text-[11px] text-slate-400 leading-none">
                {student?.schoolName || "Kamla Devi Shikshan Sansthan"} • {student?.studentId || "Portal Active"}
              </p>
            </div>
          </div>
        </div>

        {/* Right: School Pill + Live CoCoins Pill + Profile Avatar + Logout */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 py-1.5 text-xs text-slate-600 xl:flex">
            <Building2 className="h-3.5 w-3.5 text-brand-600 shrink-0" />
            <span className="font-semibold text-slate-700 truncate max-w-[180px]">
              {student?.schoolName || "Kamla Devi Shikshan Sansthan"}
            </span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          </div>

          {/* Top Bar Live CoCoins Pill */}
          <Link
            href="/dashboard/wallet"
            className="flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-50 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-amber-900 shadow-2xs transition-all hover:border-amber-400 hover:shadow-xs active:scale-95"
            title="Click to view CoWallet & Rewards"
          >
            <Coins className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span className="font-mono text-xs font-bold">{coins ?? 0}</span>
            <span className="hidden sm:inline text-[10px] text-amber-700 font-semibold">Coins</span>
          </Link>

          {/* Student Profile Avatar */}
          <Link
            href="/dashboard/profile"
            className="flex shrink-0 items-center gap-2 pl-0.5 group cursor-pointer"
            title="View Student Profile & Digital ID"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-brand-700 font-bold text-xs border border-brand-200 shadow-2xs group-hover:scale-105 group-hover:border-brand-500 transition-all">
              {student?.photoURL ? (
                <img src={student.photoURL} alt={student?.name || "Student"} className="h-full w-full object-cover" />
              ) : (
                student?.name?.charAt(0) || "S"
              )}
            </div>

            <div className="hidden text-left sm:block lg:hidden xl:block">
              <span className="text-xs font-semibold text-slate-900 block leading-none group-hover:text-brand-600 transition-colors">
                {student?.name || "Student"}
              </span>
              <p className="mt-1 text-[11px] text-slate-400 leading-none">
                {student?.class || "Class 5th"} • #{student?.rollNo || "01"}
              </p>
            </div>
          </Link>

          {/* Logout Button */}
          <button
            onClick={logout}
            title="Sign out of student portal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
