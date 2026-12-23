"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { fetchSchoolConfig, normalizeClassKey } from "@/lib/erpDb";
import {
  Megaphone,
  Calendar,
  Building2,
  FileText,
  History,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ChevronLeft,
  Phone,
  RefreshCw
} from "lucide-react";

export default function RecentNoticeDetailPage() {
  const { student } = useStudentAuth();
  const [notice, setNotice] = useState(null);
  const [schoolCfg, setSchoolCfg] = useState({ name: "Kamla Devi Shikshan Sansthan", helpline: "+91 97847 88021" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSchoolConfig().then(setSchoolCfg).catch(() => {});
    const classParam = encodeURIComponent(student?.class || "");
    async function loadNotice() {
      try {
        const res = await fetch(`/api/notices?class=${classParam}`, { cache: "no-store" });
        const data = await res.json();
        if (data.success && Array.isArray(data.notices) && data.notices.length > 0) {
          setNotice(data.notices[0]);
        } else {
          setNotice(null);
        }
      } catch (err) {
        console.warn("Failed to load notice", err);
      } finally {
        setLoading(false);
      }
    }
    loadNotice();
    const unsub = onValue(ref(database, "notices"), () => loadNotice(), () => {});
    return () => unsub();
  }, [student?.class]);

  const schoolName = student?.schoolName || schoolCfg.name || "Kamla Devi Shikshan Sansthan";

  return (
    <StudentLayout>
      {/* Top Breadcrumb & Header */}
      <div className="mb-4 sm:mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-600 transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Link>
          <span className="text-slate-300">/</span>
          <span className="text-xs font-semibold text-brand-600">Latest Notice</span>
        </div>

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
            <RefreshCw className="h-4 w-4 animate-spin text-brand-600" />
            <span>Loading official notification...</span>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg bg-blue-50 text-brand-600 border border-blue-200">
                  <Megaphone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-brand-600">
                  Official Campus Notification
                </span>
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 border border-red-200">
                  {notice?.urgency || "High Priority"}
                </span>
              </div>

              <h1 className="mt-1.5 text-lg sm:text-2xl font-bold tracking-tight text-slate-900 font-heading">
                {notice?.title || "No notices published yet"}
              </h1>

              <p className="mt-1 text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                <span>Notice Ref: <strong className="font-mono text-slate-700">{notice?.id || "--"}</strong></span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {notice?.date || "--"}
                </span>
                <span>•</span>
                <span>Target: <strong>{notice?.targetAudience || "All Classes"}</strong></span>
              </p>
            </div>

            <span className="self-start sm:self-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
              {notice?.category || "General"}
            </span>
          </div>
        )}
      </div>

      {/* Main Notice Content Document */}
      {!loading && notice && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-xs mb-6">
          {/* Document Subheader */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-brand-600" />
              <span>Issuing Authority: <strong className="text-slate-800">{notice.issuedBy}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Institution: <strong className="text-slate-800">{schoolName}</strong></span>
            </div>
          </div>

          {/* Hindi / English Notice Body */}
          <div className="mt-6 space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed font-normal">
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 sm:p-5 text-slate-800 whitespace-pre-line leading-relaxed font-sans">
              {notice.fullContent || notice.title}
            </div>
          </div>

          {/* School Helpline from Config */}
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-900 flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-brand-600" />
              School Helpline ({schoolName})
            </span>
            <span className="font-mono font-bold text-brand-600">{schoolCfg.helpline || "+91 97847 88021"}</span>
          </div>

          {/* Institutional Stamp & Authorization */}
          <div className="mt-8 pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-[10px] text-slate-400 font-medium">Digital Verification</p>
              <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Digitally Dispatched via CoApexAI Portal Engine</span>
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs font-bold text-slate-900">{notice.issuedBy}</p>
              <p className="text-[11px] text-slate-400">{schoolName}</p>
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <Link
          href="/dashboard"
          className="text-xs font-semibold text-slate-600 hover:text-brand-600 flex items-center gap-1"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>Back to Dashboard</span>
        </Link>

        <Link
          href="/dashboard/notices"
          className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1"
        >
          <span>View All Notices Archive</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </StudentLayout>
  );
}
