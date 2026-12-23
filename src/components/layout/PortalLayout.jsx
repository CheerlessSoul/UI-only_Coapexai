"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/authContext";
import Navbar from "./Navbar";
import PortalSidebar, { getRoleNavItems } from "./PortalSidebar";
import { Building2, LogOut, Sparkles, X } from "lucide-react";

export default function PortalLayout({
  children,
  requiredRoles = [],
  sectionName = "Portal",
  activeTab = "",
  onTabChange = null,
  hideSidebar = false
}) {
  const { profile, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const rolesKey = Array.isArray(requiredRoles) ? requiredRoles.join(",") : "";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!loading) {
      const allowed = rolesKey ? rolesKey.split(",") : [];
      if (!profile) {
        router.push("/login");
      } else if (allowed.length > 0 && !allowed.includes(profile.role)) {
        router.push("/login");
      }
    }
  }, [profile, loading, router, rolesKey]);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock body scroll & close on Escape when mobile drawer is open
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

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F3F6FA]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="text-xs font-medium text-slate-500">Verifying session permissions...</p>
        </div>
      </div>
    );
  }

  const role = profile?.role || "teacher";
  const allNavItems = getRoleNavItems(role);
  const mobileNavItems = allNavItems.filter((item) => !item.sidebarOnly);
  const isCompanyRole = role === "master" || role === "employee";
  const orgLabel = isCompanyRole
    ? "CoApexAI Company HQ"
    : profile?.schoolName || "Kamla Devi Shikshan Sansthan";

  const showDesktopSidebar = !hideSidebar && sidebarOpen;

  const mobileDrawer =
    mobileMenuOpen && mounted && !hideSidebar
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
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

              {/* Compact User Card */}
              <div className="mx-3 mt-3 shrink-0 rounded-2xl border border-[#DCE8FF] bg-white p-3 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#0156FF] to-[#0038B8] text-xs font-bold text-white">
                    {profile?.photoURL ? (
                      <img
                        src={profile.photoURL}
                        alt={profile?.name || "Profile"}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      profile?.name?.charAt(0) || "F"
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#071430] font-heading">
                      {profile?.name || "User"}
                    </p>
                    <p className="truncate text-[10px] font-medium text-slate-500 flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-[#0156FF] shrink-0" />
                      <span className="truncate">{orgLabel}</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {allNavItems.map((item) => {
                  const Icon = item.icon;
                  const isRouteMatch = !item.tab && pathname === item.href;
                  const isTabMatch =
                    Boolean(item.tab) && activeTab === item.tab && !pathname.includes("/profile");
                  const isActive = isRouteMatch || isTabMatch;

                  const rowClass = `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? "bg-[#0156FF] text-white shadow-sm"
                      : "text-slate-700 hover:bg-[#E4EEFF] hover:text-[#0156FF]"
                  }`;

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
                          setMobileMenuOpen(false);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={rowClass}
                      >
                        <Icon
                          className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-[#0156FF]"}`}
                        />
                        <span className="truncate">{item.name}</span>
                      </button>
                    );
                  }

                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={rowClass}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : "text-[#0156FF]"}`}
                      />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </div>

              <div className="shrink-0 border-t border-[#DCE8FF] bg-white/90 p-3 space-y-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between rounded-xl border border-[#B8D2FF] bg-[#EEF4FF] px-3 py-2 text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-[#0038B8]">
                    <Sparkles className="h-3.5 w-3.5 text-[#0156FF]" />
                    ERP Session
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
      {showDesktopSidebar && (
        <PortalSidebar
          activeTab={activeTab}
          onTabChange={onTabChange}
          onClose={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content Area offset by Left Sidebar on lg: */}
      <div
        className={`${
          showDesktopSidebar ? "lg:pl-64" : "lg:pl-0"
        } flex min-h-screen min-w-0 flex-col transition-[padding] duration-200`}
      >
        <Navbar
          activeSection={sectionName}
          hideMenu={hideSidebar}
          onTabChange={onTabChange}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main
          className={`mx-auto w-full max-w-7xl min-w-0 flex-1 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 ${
            hideSidebar ? "pb-10" : "pb-24 lg:pb-10"
          }`}
        >
          {children}
        </main>
      </div>

      {/* Bottom Navigation Bar for Mobile / Tablet */}
      {!hideSidebar && mobileNavItems.length > 0 && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-md items-center justify-around px-1.5 py-1.5 sm:py-2">
            {mobileNavItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              const isActive = Boolean(item.tab)
                ? activeTab === item.tab
                : pathname === item.href;

              const inner = (
                <>
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-xl transition-all ${
                      isActive
                        ? "bg-brand-50 text-brand-600 shadow-xs border border-brand-200/60"
                        : "hover:bg-slate-100"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        isActive ? "text-brand-600 stroke-[2.25]" : "text-slate-500 stroke-[1.75]"
                      }`}
                    />
                  </div>
                  <span
                    className={`max-w-full truncate text-[10px] tracking-tight leading-none ${
                      isActive ? "text-brand-600 font-bold" : "text-slate-500 font-medium"
                    }`}
                  >
                    {item.name}
                  </span>
                </>
              );

              if (item.tab && typeof onTabChange === "function") {
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => {
                      onTabChange(item.tab);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1 text-center transition-all cursor-pointer ${
                      isActive ? "text-brand-600 font-bold" : "text-slate-500 hover:text-slate-900 font-medium"
                    }`}
                  >
                    {inner}
                  </button>
                );
              }

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1 text-center transition-all ${
                    isActive ? "text-brand-600 font-bold" : "text-slate-500 hover:text-slate-900 font-medium"
                  }`}
                >
                  {inner}
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {/* Top-level Portaled Mobile/Tablet Drawer */}
      {mobileDrawer}
    </div>
  );
}
