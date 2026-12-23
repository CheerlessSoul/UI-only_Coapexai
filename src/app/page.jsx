"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  GraduationCap,
  BookOpenCheck,
  Building2,
  Briefcase,
  ShieldCheck,
  LogIn,
  ArrowRight
} from "lucide-react";

const UI_PORTALS = [
  {
    name: "Student Dashboard UI",
    desc: "Overview, Attendance, Homework, Exams, Timetable, Messages, Notices, Fees & Wallet",
    href: "/dashboard",
    icon: GraduationCap
  },
  {
    name: "Teacher Dashboard UI",
    desc: "Class Roster, Attendance, Homework Sender, Exams, Performance & Profile",
    href: "/teacher/dashboard",
    icon: BookOpenCheck
  },
  {
    name: "Principal Dashboard UI",
    desc: "Executive Overview, Students, Teachers, Academics, Fees, Transport & Reports",
    href: "/principal/dashboard",
    icon: Building2
  },
  {
    name: "Admin / Manager Dashboard UI",
    desc: "Selfie Attendance, Personal Tasks, Direct Messages, Schools & Profile",
    href: "/manager/dashboard",
    icon: Briefcase
  },
  {
    name: "Master Admin Dashboard UI",
    desc: "Schools, Add/Manage Accounts, Employees, Tasks, Analytics & Notifications",
    href: "/admin/dashboard",
    icon: ShieldCheck
  },
  {
    name: "Login Screen UI",
    desc: "Role Selector (Teacher / Principal) & Switch Dashboard Popup",
    href: "/login",
    icon: LogIn
  }
];

export default function UiShowcaseHome() {
  return (
    <div className="min-h-screen bg-[#F6F9FF] px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="relative mb-3 h-14 w-56">
            <Image
              src="/brand/coapexai_wordmark_electric_blue.svg"
              alt="CoApexAI"
              fill
              className="object-contain"
              priority
            />
          </div>
          <h1 className="text-2xl font-bold text-[#071430] font-heading">
            CoApexAI UI Showcase
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Static UI-only preview (no backend, no API keys, no real user data)
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {UI_PORTALS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center gap-4 rounded-2xl border border-[#DCE8FF] bg-white p-5 shadow-2xs transition-all hover:border-[#0156FF] hover:bg-[#F4F8FF] hover:shadow-md"
              >
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#DCE8FF] bg-[#EEF4FF] text-[#0156FF] transition-colors group-hover:bg-[#0156FF] group-hover:text-white">
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-[#071430] font-heading group-hover:text-[#0156FF]">
                    {item.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">{item.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#0156FF]" />
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
