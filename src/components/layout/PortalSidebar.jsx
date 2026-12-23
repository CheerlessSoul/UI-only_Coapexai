"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/authContext";
import {
  Home,
  CheckCircle2,
  Send,
  User,
  Users,
  UserCheck,
  UserPlus,
  Megaphone,
  Building2,
  ClipboardList,
  LogOut,
  Sparkles,
  GraduationCap,
  BookOpen,
  FileSpreadsheet,
  TrendingUp,
  MessageSquare,
  CalendarClock,
  BarChart3,
  CreditCard,
  Clock,
  Wrench,
  Bus,
  ShieldAlert,
  Settings,
  PanelLeftClose
} from "lucide-react";

export function getRoleNavItems(role) {
  switch (role) {
    case "principal":
      return [
        { name: "Executive Overview", tab: "overview", href: "/principal/dashboard?tab=overview", icon: Home },
        { name: "Students", tab: "students", href: "/principal/dashboard?tab=students", icon: GraduationCap },
        { name: "Teachers & Staff", tab: "faculty", href: "/principal/dashboard?tab=faculty", icon: UserCheck },
        { name: "Academics", tab: "academics", href: "/principal/dashboard?tab=academics", icon: BookOpen, sidebarOnly: true },
        { name: "Attendance Monitor", tab: "attendance", href: "/principal/dashboard?tab=attendance", icon: CheckCircle2, sidebarOnly: true },
        { name: "Exams & Results", tab: "exams", href: "/principal/dashboard?tab=exams", icon: FileSpreadsheet, sidebarOnly: true },
        { name: "Fees & Finance", tab: "fees", href: "/principal/dashboard?tab=fees", icon: CreditCard, sidebarOnly: true },
        { name: "Communication", tab: "notices", href: "/principal/dashboard?tab=notices", icon: Megaphone },
        { name: "Timetable", tab: "timetable", href: "/principal/dashboard?tab=timetable", icon: Clock, sidebarOnly: true },
        { name: "Infrastructure", tab: "infrastructure", href: "/principal/dashboard?tab=infrastructure", icon: Wrench, sidebarOnly: true },
        { name: "Transport", tab: "transport", href: "/principal/dashboard?tab=transport", icon: Bus, sidebarOnly: true },
        { name: "Discipline & Welfare", tab: "discipline", href: "/principal/dashboard?tab=discipline", icon: ShieldAlert, sidebarOnly: true },
        { name: "Reports & Analytics", tab: "reports", href: "/principal/dashboard?tab=reports", icon: BarChart3, sidebarOnly: true },
        { name: "System Admin", tab: "admin", href: "/principal/dashboard?tab=admin", icon: Settings, sidebarOnly: true }
      ];
    case "master":
      return [
        { name: "Home", tab: "home", href: "/admin/dashboard?tab=home", icon: Home },
        { name: "Add Account", tab: "add-account", href: "/admin/dashboard?tab=add-account", icon: UserPlus },
        { name: "Manage Accounts", tab: "manage-accounts", href: "/admin/dashboard?tab=manage-accounts", icon: Users },
        { name: "Schools", tab: "schools", href: "/admin/dashboard?tab=schools", icon: Building2 },
        { name: "Employees", tab: "employees", href: "/admin/dashboard?tab=employees", icon: UserCheck },
        { name: "Tasks", tab: "tasks", href: "/admin/dashboard?tab=tasks", icon: ClipboardList },
        { name: "Profile", tab: "profile", href: "/admin/dashboard?tab=profile", icon: User }
      ];
    case "employee":
      return [
        { name: "Home", tab: "home", href: "/manager/dashboard?tab=home", icon: Home },
        { name: "My Tasks", tab: "tasks", href: "/manager/dashboard?tab=tasks", icon: ClipboardList },
        { name: "Messages", tab: "messages", href: "/manager/dashboard?tab=messages", icon: MessageSquare },
        { name: "Schools", tab: "schools", href: "/manager/dashboard?tab=schools", icon: Building2 },
        { name: "Profile", tab: "profile", href: "/manager/dashboard?tab=profile", icon: User }
      ];
    case "teacher":
    default:
      return [
        { name: "Home", tab: "home", href: "/teacher/dashboard?tab=home", icon: Home },
        { name: "Classes & Roster", tab: "classes", href: "/teacher/dashboard?tab=classes", icon: GraduationCap, sidebarOnly: true },
        { name: "Attendance", tab: "attendance", href: "/teacher/dashboard?tab=attendance", icon: CheckCircle2 },
        { name: "Lessons & Syllabus", tab: "academics", href: "/teacher/dashboard?tab=academics", icon: BookOpen, sidebarOnly: true },
        { name: "Homework", tab: "send-homework", href: "/teacher/dashboard?tab=send-homework", icon: Send },
        { name: "Exams & Marks", tab: "exams", href: "/teacher/dashboard?tab=exams", icon: FileSpreadsheet, sidebarOnly: true },
        { name: "Performance", tab: "performance", href: "/teacher/dashboard?tab=performance", icon: TrendingUp, sidebarOnly: true },
        { name: "Communication", tab: "communication", href: "/teacher/dashboard?tab=communication", icon: MessageSquare, sidebarOnly: true },
        { name: "Leave & Schedule", tab: "leave", href: "/teacher/dashboard?tab=leave", icon: CalendarClock, sidebarOnly: true },
        { name: "Reports", tab: "reports", href: "/teacher/dashboard?tab=reports", icon: BarChart3, sidebarOnly: true },
        { name: "My Profile", tab: null, href: "/teacher/profile", icon: User, sidebarOnly: true }
      ];
  }
}

export default function PortalSidebar({ activeTab = "", onTabChange = null, onClose = null }) {
  const { profile, logout } = useAuth();
  const pathname = usePathname();

  const role = profile?.role || "teacher";
  const navItems = getRoleNavItems(role);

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

      {/* Faculty / Staff Identity Card */}
      <div className="mx-3.5 mt-3 rounded-2xl border border-[#DCE8FF] bg-white p-3.5 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#0156FF] to-[#0038B8] text-white font-bold text-sm shadow-xs">
            {profile?.photoURL ? (
              <img src={profile.photoURL} alt={profile?.name || "Profile"} className="h-full w-full object-cover" />
            ) : (
              profile?.name?.charAt(0) || "F"
            )}
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-bold text-[#071430] font-heading">
              {profile?.name || "Faculty Member"}
            </p>
            <p className="truncate text-[11px] font-medium text-slate-500">
              {role === "master" || role === "employee"
                ? `${profile?.designation || (role === "master" ? "Owner" : "Manager")} • ${profile?.employeeId || "HQ"}`
                : profile?.assignedClass || profile?.designation || profile?.schoolName || "Kamla Devi Shikshan Sansthan"}
            </p>
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2 text-[10px] font-semibold text-slate-600">
          <Building2 className="h-3 w-3 text-[#0156FF] shrink-0" />
          <span className="truncate">
            {role === "master" || role === "employee"
              ? "CoApexAI Company HQ"
              : profile?.schoolName || "Kamla Devi Shikshan Sansthan"}
          </span>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <div className="mt-5 flex-1 overflow-y-auto px-3 space-y-1">
        <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Workspace Menu
        </p>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isRouteMatch = !item.tab && pathname === item.href;
          const isTabMatch = Boolean(item.tab) && activeTab === item.tab && !pathname.includes("/profile");
          const isActive = isRouteMatch || isTabMatch;

          const itemClass = `group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
            isActive
              ? "bg-[#0156FF] text-white shadow-sm"
              : "text-slate-700 hover:bg-[#E4EEFF] hover:text-[#0156FF]"
          }`;

          const iconBox = (
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                isActive
                  ? "bg-white/20 text-white"
                  : "bg-[#EEF4FF] text-[#0156FF] group-hover:bg-[#0156FF] group-hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
          );

          if (item.tab && typeof onTabChange === "function") {
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  onTabChange(item.tab);
                  if (typeof window !== "undefined" && pathname) {
                    window.history.replaceState(null, "", `${pathname}?tab=${item.tab}`);
                  }
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={itemClass}
              >
                {iconBox}
                <span className="truncate">{item.name}</span>
              </button>
            );
          }

          return (
            <Link key={item.name} href={item.href} className={itemClass}>
              {iconBox}
              <span className="truncate">{item.name}</span>
            </Link>
          );
        })}
      </div>

      {/* Bottom Footer */}
      <div className="border-t border-[#DCE8FF] p-3.5 space-y-2.5 bg-white/80">
        <div className="flex items-center justify-between rounded-xl bg-[#EEF4FF] border border-[#B8D2FF] px-3 py-2 text-[11px]">
          <span className="flex items-center gap-1.5 font-semibold text-[#0038B8]">
            <Sparkles className="h-3.5 w-3.5 text-[#0156FF]" />
            ERP Session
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
