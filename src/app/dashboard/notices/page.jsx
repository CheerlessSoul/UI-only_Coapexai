"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import {
  Megaphone,
  Search,
  Calendar,
  Building2,
  FileText,
  Tag,
  AlertCircle,
  RefreshCw,
  ChevronRight
} from "lucide-react";

export default function NoticesDetailPage() {
  const { student } = useStudentAuth();
  const [circulars, setCirculars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  useEffect(() => {
    let active = true;
    async function loadNotices() {
      try {
        const res = await fetch(`/api/notices?class=${encodeURIComponent(student?.class || "")}`, { cache: "no-store" });
        const data = await res.json();
        if (active && data.success && Array.isArray(data.notices)) {
          setCirculars(data.notices);
        }
      } catch (e) {
        console.warn("Could not load circulars", e);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadNotices();
    const unsub = onValue(ref(database, "notices"), () => loadNotices(), () => {});
    return () => {
      active = false;
      unsub();
    };
  }, [student?.class]);

  const schoolName = student?.schoolName || "Kamla Devi Shikshan Sansthan";

  const filteredCirculars = circulars.filter((c) => {
    const matchesCat =
      selectedCategory === "all" || c.category.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchesSearch =
      c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.summary && c.summary.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.fullContent && c.fullContent.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const categories = ["all", ...new Set(circulars.map((c) => c.category))];

  return (
    <StudentLayout>
      {/* Page Headline with Theme Accent */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-brand-600 border border-blue-200">
              <Megaphone className="h-4 w-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Campus Communications
            </span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 font-heading">
            Notice Board
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {schoolName}{" "}
            <Link href="/dashboard/notices/recent" className="text-brand-600 font-bold underline">
              View Latest Notice &rarr;
            </Link>
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search notices..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
        </div>
      </div>

      {/* Category Pills */}
      <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? "bg-brand-600 text-white shadow-xs"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            {cat === "all" ? "All Categories" : cat}
          </button>
        ))}
      </div>

      {/* Circulars List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          <RefreshCw className="mx-auto h-6 w-6 animate-spin text-brand-600 mb-2" />
          <p className="font-semibold text-slate-600">Loading notices...</p>
        </div>
      ) : filteredCirculars.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-400">
          <Megaphone className="mx-auto h-8 w-8 text-slate-300 mb-2" />
          <p className="font-semibold text-slate-600">No notices match your search.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCirculars.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-slate-300 transition-all"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 border border-blue-200">
                      {c.category}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">{c.id}</span>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {c.date}
                    </span>
                  </div>

                  <h2 className="text-sm sm:text-base font-bold text-slate-900 font-heading">
                    {c.title}
                  </h2>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                    {c.fullContent || c.summary}
                  </p>

                  <p className="text-[11px] text-slate-400">
                    Issued by: <strong>{c.issuedBy}</strong> • {schoolName}
                  </p>
                </div>

                <div className="sm:self-center shrink-0">
                  <Link
                    href={`/dashboard/notices/${encodeURIComponent(c.id || "recent")}`}
                    className="flex items-center justify-center gap-1 rounded-xl bg-slate-50 hover:bg-brand-50 hover:text-brand-700 border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-all"
                  >
                    <span>Read Full</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </StudentLayout>
  );
}
