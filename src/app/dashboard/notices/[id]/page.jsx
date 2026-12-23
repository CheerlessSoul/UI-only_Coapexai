"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import StudentLayout from "@/components/layout/StudentLayout";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { SCHOOL_NAME } from "@/lib/erpDb";
import { ArrowLeft, Calendar, Megaphone, Building2, UserCheck } from "lucide-react";

export default function NoticeDetailByIdPage() {
  const params = useParams();
  const noticeId = decodeURIComponent(String(params?.id || ""));
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!noticeId) {
      setLoading(false);
      return;
    }
    const unsub = onValue(
      ref(database, "notices"),
      (snap) => {
        const data = snap.exists() ? snap.val() : null;
        const raw = data && typeof data === "object" ? data[noticeId] : null;
        if (raw && typeof raw === "object") {
          setNotice({
            id: noticeId,
            title: raw.title || raw.description || "School Notice",
            fullContent: raw.description && raw.title && raw.description !== raw.title ? `${raw.title}\n\n${raw.description}` : raw.title || raw.description,
            category: raw.type || "Notice",
            date: raw.startDate || "Recent",
            issuedBy: raw.teacherName || "Principal Office"
          });
        } else {
          setNotice(null);
        }
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [noticeId]);

  return (
    <StudentLayout>
      <div className="mb-4">
        <Link
          href="/dashboard/notices"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Notice Board
        </Link>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Loading notice...
        </div>
      ) : !notice ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          Notice not found.
        </div>
      ) : (
        <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-50 text-brand-600 border border-brand-200">
                <Megaphone className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 border border-blue-200">
                {notice.category || "Notice"}
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5" />
              {notice.date || "Recent"}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 font-heading">
            {notice.title}
          </h1>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 sm:p-5 text-sm leading-relaxed text-slate-700 whitespace-pre-line">
            {notice.fullContent || notice.content || notice.summary}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              Issued by: <strong className="text-slate-800">{notice.issuedBy || notice.author || "Principal Office"}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-brand-600" />
              {SCHOOL_NAME}
            </span>
          </div>
        </article>
      )}
    </StudentLayout>
  );
}
