"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck2,
  BookOpenCheck,
  Megaphone,
  User
} from "lucide-react";

export default function StudentBottomNav() {
  const pathname = usePathname();

  const navItems = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
    { name: "Attendance", href: "/dashboard/attendance", icon: CalendarCheck2 },
    { name: "Homework", href: "/dashboard/homework", icon: BookOpenCheck },
    { name: "Notices", href: "/dashboard/notices", icon: Megaphone },
    { name: "My Profile", href: "/dashboard/profile", icon: User }
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/90 bg-white/95 backdrop-blur-lg shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-[max(0.25rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 py-1.5 sm:py-2">
        {navItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl py-1 text-center transition-all ${
                isActive
                  ? "text-brand-600 font-bold"
                  : "text-slate-500 hover:text-slate-900 font-medium"
              }`}
            >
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
                className={`text-[10px] tracking-tight leading-none ${
                  isActive ? "text-brand-600 font-bold" : "text-slate-500 font-medium"
                }`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
