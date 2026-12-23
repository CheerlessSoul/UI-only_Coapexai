"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/lib/authContext";
import MasterNotificationBell from "@/components/admin/MasterNotificationBell";
import { LogOut, User, Building2, ShieldCheck, Menu, PanelLeftOpen } from "lucide-react";

export default function Navbar({
  activeSection = "Faculty Workspace",
  hideMenu = false,
  onTabChange = null,
  sidebarOpen = true,
  onToggleSidebar = null,
  onOpenMobileMenu = null
}) {
  const { profile, logout } = useAuth();
  const isCompanyRole = profile?.role === "master" || profile?.role === "employee";
  const orgLabel = isCompanyRole ? "CoApexAI Company HQ" : profile?.schoolName || "Kamla Devi Shikshan Sansthan";

  const getRoleBadge = (role) => {
    switch (role) {
      case "teacher":
        return (
          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-600 border border-blue-200">
            Teacher
          </span>
        );
      case "principal":
        return (
          <span className="rounded-full bg-purple-50 px-2.5 py-0.5 text-[11px] font-semibold text-purple-700 border border-purple-200">
            Principal
          </span>
        );
      case "master":
        return (
          <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Master Admin
          </span>
        );
      case "employee":
        return (
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
            Operations
          </span>
        );
      default:
        return (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
            Portal
          </span>
        );
    }
  };

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200/85 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Drawer Button / Desktop Reopen Button + Logo / Section Heading */}
        <div className="flex min-w-0 items-center gap-2.5">
          {!hideMenu && (
            <>
              <button
                type="button"
                onClick={onOpenMobileMenu}
                aria-label="Open navigation menu"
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
            </>
          )}

          <Link href="/" className="relative h-7 w-28 sm:h-8 sm:w-36 shrink-0 lg:hidden">
            <Image src="/brand/coapexai_wordmark_electric_blue.svg" alt="CoApexAI" fill className="object-contain" priority />
          </Link>

          <div className="hidden min-w-0 lg:flex items-center gap-2.5">
            <span className="h-2 w-2 shrink-0 rounded-full bg-brand-600" />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 font-heading leading-none">
                {activeSection}
              </h2>
              <p className="mt-1 truncate text-[11px] text-slate-400 leading-none">
                {orgLabel} • Academic Session 2026–2027
              </p>
            </div>
          </div>
        </div>

        {/* Right: School Context, Role Badge, Profile Avatar & Logout */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 py-1.5 text-xs text-slate-600 md:flex">
            <Building2 className="h-3.5 w-3.5 text-brand-600 shrink-0" />
            <span className="font-semibold text-slate-700 truncate max-w-[180px]">{orgLabel}</span>
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          </div>

          <div className="hidden sm:block">{getRoleBadge(profile?.role)}</div>

          {/* Live Attendance Selfie Notifications (Master Admin only) */}
          {profile?.role === "master" && <MasterNotificationBell />}

          {/* Profile Logo Button next to Logout */}
          <Link
            href={
              profile?.role === "principal"
                ? "/principal/dashboard?tab=admin"
                : profile?.role === "master"
                  ? "/admin/dashboard?tab=profile"
                  : profile?.role === "employee"
                    ? "/manager/dashboard?tab=profile"
                    : "/teacher/profile"
            }
            onClick={() => {
              if ((profile?.role === "master" || profile?.role === "employee") && typeof onTabChange === "function") {
                onTabChange("profile");
              }
            }}
            title="View Profile"
            className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-brand-700 border border-brand-200 shadow-2xs hover:bg-brand-500 hover:text-white transition-all cursor-pointer"
          >
            {profile?.photoURL ? (
              <img src={profile.photoURL} alt={profile?.name || "Profile"} className="h-full w-full object-cover" />
            ) : (
              <User className="h-4 w-4" />
            )}
          </Link>

          {/* Logout Button */}
          <button
            onClick={logout}
            title="Sign out of portal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
