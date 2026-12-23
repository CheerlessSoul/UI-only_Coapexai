"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  GraduationCap,
  BookOpenCheck,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  ArrowUpRight,
  X
} from "lucide-react";

const ALL_PORTALS = [
  {
    id: "student",
    name: "Student Dashboard",
    role: "Students & Parents (UI Preview)",
    url: "/dashboard",
    icon: GraduationCap,
    iconWrap: "bg-[#EEF4FF] text-[#0156FF] border-[#DCE8FF] group-hover:bg-[#0156FF] group-hover:text-white group-hover:border-[#0156FF]"
  },
  {
    id: "teacher",
    name: "Teacher & Principal Dashboard",
    role: "Teachers & Principal (UI Preview)",
    url: "/teacher/dashboard",
    icon: BookOpenCheck,
    iconWrap: "bg-[#EEF4FF] text-[#0156FF] border-[#DCE8FF] group-hover:bg-[#0156FF] group-hover:text-white group-hover:border-[#0156FF]"
  },
  {
    id: "admin",
    name: "Admin / Manager Dashboard",
    role: "Operations Team (UI Preview)",
    url: "/manager/dashboard",
    icon: Briefcase,
    iconWrap: "bg-[#EEF4FF] text-[#0156FF] border-[#DCE8FF] group-hover:bg-[#0156FF] group-hover:text-white group-hover:border-[#0156FF]"
  },
  {
    id: "master",
    name: "Master Admin Dashboard",
    role: "Company Owners & HQ (UI Preview)",
    url: "/admin/dashboard",
    icon: ShieldCheck,
    iconWrap: "bg-[#071430] text-white border-[#071430] group-hover:bg-[#0156FF] group-hover:border-[#0156FF]"
  }
];

export default function PortalSwitcherModal({ currentPortal }) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const normalizedCurrent = currentPortal === "principal" ? "teacher" : currentPortal;
  const otherPortals = ALL_PORTALS.filter((p) => p.id !== normalizedCurrent);

  return (
    <>
      <div className="mt-4 text-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0156FF] hover:text-[#0038B8] hover:underline transition-colors cursor-pointer"
        >
          <span>Not your dashboard?</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Switch dashboard"
          >
            <div
              className="fixed inset-0 bg-[#071430]/55 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />
            <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#DCE8FF] bg-gradient-to-b from-white via-[#F6F9FF] to-[#EEF4FF] shadow-2xl">
              <div className="flex items-center justify-between gap-3 border-b border-[#DCE8FF] bg-white px-6 py-4">
                <div>
                  <img
                    src="/brand/coapexai_wordmark_electric_blue.svg"
                    alt="CoApexAI"
                    className="h-5 w-auto mb-1.5"
                  />
                  <h2 className="text-base font-bold text-[#071430] font-heading leading-tight">
                    Switch Dashboard
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close popup"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE8FF] bg-[#F6F9FF] text-slate-600 transition-colors hover:bg-[#E4EEFF] hover:text-[#0156FF] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 space-y-3 max-h-[70vh] overflow-y-auto">
                {otherPortals.map((portal) => {
                  const Icon = portal.icon;
                  return (
                    <Link
                      key={portal.id}
                      href={portal.url}
                      onClick={() => setOpen(false)}
                      className="group flex items-center gap-4 rounded-2xl border border-[#DCE8FF] bg-white p-4 shadow-2xs transition-all hover:border-[#0156FF] hover:bg-[#F4F8FF] hover:shadow-md active:scale-[0.99]"
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-colors ${portal.iconWrap}`}
                      >
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-[#071430] font-heading group-hover:text-[#0156FF]">
                          {portal.name}
                        </p>
                        <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                          {portal.role}
                        </p>
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FF] text-[#0156FF] transition-all group-hover:bg-[#0156FF] group-hover:text-white">
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
