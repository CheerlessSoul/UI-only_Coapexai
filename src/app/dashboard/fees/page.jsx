"use client";

import React, { useEffect, useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { dbPush, getIstTodayKey, normalizeClassKey, objectToList, SCHOOL_NAME } from "@/lib/erpDb";
import { database } from "@/lib/firebase";
import { onValue, ref } from "firebase/database";
import { CreditCard, Download, CheckCircle2, Clock, AlertCircle } from "lucide-react";

const DEFAULT_STRUCTURE = {
  tuitionFee: 1800,
  admissionFee: 2500,
  transportFee: 900,
  examFee: 500
};

export default function StudentFeesPage() {
  const { student } = useStudentAuth();
  const classKey = normalizeClassKey(student?.class || "Class 5th");
  const [structure, setStructure] = useState(DEFAULT_STRUCTURE);
  const [invoices, setInvoices] = useState([]);
  const [requestedInvIds, setRequestedInvIds] = useState([]);
  const [banner, setBanner] = useState("");

  useEffect(() => {
    const myIds = new Set(
      [student?.studentId, student?.uid, student?.srNumber]
        .filter(Boolean)
        .map((x) => String(x).trim().toLowerCase())
    );
    const unsubStr = onValue(
      ref(database, `fees/structures/${classKey}`),
      (snap) => {
        if (snap.exists()) setStructure(snap.val());
      },
      () => {}
    );
    const unsubInv = onValue(
      ref(database, "fees/invoices"),
      (snap) => {
        const invData = snap.exists() ? snap.val() : null;
        const list = myIds.size > 0
          ? objectToList(invData).filter((inv) => myIds.has(String(inv.studentId || "").trim().toLowerCase()))
          : [];
        setInvoices(list);
      },
      () => {}
    );
    const unsubReq = onValue(
      ref(database, "fees/paymentRequests"),
      (snap) => {
        const reqData = snap.exists() ? snap.val() : null;
        if (!reqData || myIds.size === 0) return;
        const ids = objectToList(reqData)
          .filter((r) => myIds.has(String(r.studentId || "").trim().toLowerCase()))
          .map((r) => r.invoiceId)
          .filter(Boolean);
        setRequestedInvIds(ids);
      },
      () => {}
    );
    return () => {
      unsubStr();
      unsubInv();
      unsubReq();
    };
  }, [classKey, student?.studentId, student?.uid, student?.srNumber]);

  const handleRequestPaymentVerification = async (inv) => {
    if (requestedInvIds.includes(inv.id)) return;
    try {
      await dbPush("fees/paymentRequests", {
        invoiceId: inv.id,
        invoiceTitle: inv.title,
        studentId: student?.studentId || student?.uid || "student",
        studentName: student?.name || "Student",
        class: student?.class || "Class 5th",
        amount: Number(inv.amount || 0) + Number(inv.lateFine || 0),
        date: getIstTodayKey(),
        status: "verification_pending"
      });
      setRequestedInvIds((prev) => [...prev, inv.id]);
      setBanner(`Payment verification submitted for ${inv.title}. Principal office will issue your receipt.`);
    } catch (err) {
      setBanner(`Failed to submit payment request: ${err.message}`);
    }
  };

  const totalPending = invoices
    .filter((i) => i.status !== "paid")
    .reduce((sum, i) => sum + Number(i.amount || 0) + Number(i.lateFine || 0), 0);

  const totalPaid = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + Number(i.amount || 0) + Number(i.lateFine || 0), 0);

  const handlePrintReceipt = () => {
    if (typeof window !== "undefined") window.print();
  };

  return (
    <StudentLayout>
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-brand-600 text-xs font-bold uppercase tracking-wider">
            <CreditCard className="h-4 w-4" />
            Fees & Payments
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900 font-heading">
            Fee Structure, Invoices & Payment Receipts
          </h1>
          <p className="text-xs text-slate-500">{SCHOOL_NAME} • {student?.class || "Class 5th"}</p>
        </div>
        <button
          onClick={handlePrintReceipt}
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Download / Print Statement
        </button>
      </div>

      <div className="mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 font-semibold">Pending Fees</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">Rs. {totalPending}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 font-semibold">Total Paid (Session)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">Rs. {totalPaid}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500 font-semibold">Monthly Tuition</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">Rs. {structure.tuitionFee || 1800}</p>
        </div>
      </div>

      {/* Fee Structure */}
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-3">Class Fee Structure ({student?.class || "Class 5th"})</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
            <p className="text-slate-500">Tuition Fee</p>
            <p className="mt-1 font-bold text-slate-900">Rs. {structure.tuitionFee}/mo</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
            <p className="text-slate-500">Admission Fee</p>
            <p className="mt-1 font-bold text-slate-900">Rs. {structure.admissionFee}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
            <p className="text-slate-500">Transport Fee</p>
            <p className="mt-1 font-bold text-slate-900">Rs. {structure.transportFee}/mo</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
            <p className="text-slate-500">Examination Fee</p>
            <p className="mt-1 font-bold text-slate-900">Rs. {structure.examFee}</p>
          </div>
        </div>
      </div>

      {/* Invoices & Receipts */}
      {banner && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {banner}
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Invoices & Payment History</h2>
        {invoices.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No fee invoices generated for your account yet.</p>
        ) : invoices.map((inv) => (
          <div key={inv.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-500">{inv.id}</span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  inv.status === "paid" ? "bg-emerald-100 text-emerald-700" : inv.status === "overdue" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"
                }`}>
                  {inv.status === "paid" ? <CheckCircle2 className="h-3 w-3" /> : inv.status === "overdue" ? <AlertCircle className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                  {String(inv.status || "pending").toUpperCase()}
                </span>
              </div>
              <p className="font-bold text-slate-900 text-sm">{inv.title}</p>
              <p className="text-slate-500">
                Due: {inv.dueDate} {inv.paidOn ? `• Paid on ${inv.paidOn}` : ""} {inv.lateFine ? `• Late Fine: Rs. ${inv.lateFine}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-base font-bold text-slate-900">Rs. {Number(inv.amount || 0) + Number(inv.lateFine || 0)}</span>
              {inv.status === "paid" ? (
                <button
                  onClick={handlePrintReceipt}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-semibold text-slate-700 hover:bg-brand-50 hover:text-brand-700 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Receipt ({inv.receiptNo || inv.id})
                </button>
              ) : (
                <button
                  type="button"
                  disabled={requestedInvIds.includes(inv.id)}
                  onClick={() => handleRequestPaymentVerification(inv)}
                  className="rounded-xl bg-brand-600 px-3 py-2 font-bold text-white hover:bg-brand-700 disabled:opacity-60 cursor-pointer"
                >
                  {requestedInvIds.includes(inv.id) ? "Verification Sent" : "Confirm / Notify Payment"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </StudentLayout>
  );
}
