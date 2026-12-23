"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useStudentAuth } from "@/lib/authContext";
import StudentNavbar from "./StudentNavbar";
import StudentSidebar from "./StudentSidebar";
import StudentBottomNav from "./StudentBottomNav";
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
  X
} from "lucide-react";

export default function StudentLayout({ children }) {
  const { student, loading, coins, logout } = useStudentAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!loading && !student) {
      router.push("/login");
    }
  }, [student, loading, router]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock body scroll & Escape key when mobile drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileMenuOpen]);

  if (loading || !student) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F6FA]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="text-xs font-medium text-slate-500">Loading student session...</p>
        </div>
      </div>
    );
  }

  const drawerItems = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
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

  const mobileDrawer =
    mobileMenuOpen && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Student navigation menu"
          >
            <div
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-gradient-to-b from-white via-[#F6F9FF] to-[#EEF4FF] text-[#111827] shadow-2xl">
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#DCE8FF] bg-white px-4">
                <img
                  src="/brand/coapexai_wordmark_electric_blue.svg"
                  alt="CoApexAI"
                  className="h-6 w-auto"
                />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#DCE8FF] bg-[#EEF4FF] text-[#0156FF] hover:bg-[#DCE8FF] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Compact Student Card */}
              <div className="mx-3 mt-3 shrink-0 rounded-2xl border border-[#DCE8FF] bg-white p-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#0156FF] to-[#0038B8] text-xs font-bold text-white">
                    {student?.photoURL ? (
                      <img
                        src={student.photoURL}
                        alt={student?.name || "Student"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      student?.name?.charAt(0) || "S"
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#071430] font-heading">
                      {student?.name || "Student"}
                    </p>
                    <p className="truncate text-[10px] font-medium text-slate-500 flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-[#0156FF] shrink-0" />
                      <span className="truncate">{student?.schoolName || "Kamla Devi Shikshan Sansthan"}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {drawerItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/dashboard" ? pathname === item.href : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold ${
                        active
                          ? "bg-[#0156FF] text-white shadow-sm"
                          : "text-slate-700 hover:bg-[#E4EEFF] hover:text-[#0156FF]"
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-[#0156FF]"}`} />
                        <span className="truncate">{item.name}</span>
                      </span>
                      {item.badge !== undefined && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold font-mono text-amber-800 border border-amber-200">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>

              <div className="shrink-0 border-t border-[#DCE8FF] bg-white/90 p-3 space-y-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between rounded-xl border border-[#B8D2FF] bg-[#EEF4FF] px-3 py-2 text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-[#0038B8]">
                    <Sparkles className="h-3.5 w-3.5 text-[#0156FF]" />
                    Session
                  </span>
                  <span className="font-mono font-bold text-[#071430]">2026-27</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F3F6FA]">
      {/* Fixed Left Sidebar on Desktop/Laptop (collapsible) */}
      {sidebarOpen && <StudentSidebar onClose={() => setSidebarOpen(false)} />}

      {/* Main Content Shell offset by Sidebar on lg: */}
      <div
        className={`${
          sidebarOpen ? "lg:pl-64" : "lg:pl-0"
        } flex min-h-screen min-w-0 flex-col transition-[padding] duration-200`}
      >
        <StudentNavbar
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Thumb-friendly Bottom Nav on Mobile/Tablet */}
      <StudentBottomNav />

      {/* Top-level Portaled Mobile/Tablet Drawer */}
      {mobileDrawer}
    </div>
  );
}
