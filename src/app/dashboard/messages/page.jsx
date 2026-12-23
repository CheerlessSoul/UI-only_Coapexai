"use client";

import React, { useEffect, useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { useStudentAuth } from "@/lib/authContext";
import { database } from "@/lib/firebase";
import { ref, onValue } from "firebase/database";
import { dbPush, getIstTodayKey, normalizeClassKey, objectToList } from "@/lib/erpDb";
import { MessageSquare, Send, HelpCircle, Users } from "lucide-react";

export default function StudentMessagesPage() {
  const { student } = useStudentAuth();
  const primaryId = student?.studentId || student?.uid || "general";
  const altUid = student?.uid && student.uid !== primaryId ? student.uid : null;
  const classKey = normalizeClassKey(student?.class || "Class 5th");

  const [personalMsgs, setPersonalMsgs] = useState([]);
  const [altMsgs, setAltMsgs] = useState([]);
  const [generalMsgs, setGeneralMsgs] = useState([]);
  const [recipient, setRecipient] = useState("Class Teacher");
  const [category, setCategory] = useState("Academic Doubt");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const unsubPersonal = onValue(ref(database, `messages/${primaryId}`), (snap) => {
      setPersonalMsgs(objectToList(snap.exists() ? snap.val() : null));
    });
    const unsubAlt = altUid
      ? onValue(ref(database, `messages/${altUid}`), (snap) => {
          setAltMsgs(objectToList(snap.exists() ? snap.val() : null));
        })
      : () => {};
    const unsubGeneral = onValue(ref(database, "messages/general"), (snap) => {
      setGeneralMsgs(objectToList(snap.exists() ? snap.val() : null));
    });
    return () => {
      unsubPersonal();
      unsubAlt();
      unsubGeneral();
    };
  }, [primaryId, altUid]);

  const messagesMap = new Map();
  for (const m of [...personalMsgs, ...altMsgs, ...generalMsgs]) {
    const recipientStr = String(m.recipient || "");
    const stuName = student?.name || "";
    const addressedToMe = Boolean(stuName && recipientStr.includes(stuName));
    if (m.classKey && m.classKey !== classKey && m.senderRole !== "principal" && !addressedToMe) {
      continue;
    }
    messagesMap.set(m.id, m);
  }
  const messages = Array.from(messagesMap.values()).sort(
    (a, b) => (a.timestamp || 0) - (b.timestamp || 0)
  );

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const payload = {
        senderId: student?.studentId || student?.uid || "student",
        studentUid: student?.uid || "",
        studentId: student?.studentId || "",
        senderName: student?.name || "Student",
        senderRole: category === "Parent-Teacher Note" ? "parent" : "student",
        classKey,
        studentClass: student?.class || "Class 5th",
        recipient,
        category,
        text: text.trim(),
        date: getIstTodayKey(),
        timestamp: Date.now()
      };
      await dbPush(`messages/${primaryId}`, payload);
      if (recipient === "Principal Office") {
        await dbPush("messages/principal", { ...payload, replyThreadId: primaryId });
      }
      setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <StudentLayout>
      <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2 text-brand-600 text-xs font-bold uppercase tracking-wider">
          <MessageSquare className="h-4 w-4" />
          Communication & Doubt Desk
        </div>
        <h1 className="mt-1 text-xl font-bold text-slate-900 font-heading">
          Teacher Messaging, Doubts & Parent-Teacher Communication
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={handleSend} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-brand-600" />
            Send Message or Submit Doubt
          </h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
            >
              <option value="Academic Doubt">Academic Doubt</option>
              <option value="Teacher Message">Direct Teacher Message</option>
              <option value="Parent-Teacher Note">Parent-Teacher Communication</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Recipient</label>
            <select
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
            >
              <option value="Class Teacher">Class Teacher ({student?.class || "Class 5th"})</option>
              <option value="Mathematics Teacher">Mathematics Teacher</option>
              <option value="Science Teacher">Science Teacher</option>
              <option value="English Teacher">English Teacher</option>
              <option value="Principal Office">Principal Office</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Message</label>
            <textarea
              rows={4}
              required
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write your doubt or message..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white hover:bg-brand-700 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? "Sending..." : "Send Message"}
          </button>
        </form>

        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-4 w-4 text-brand-600" />
            Conversation History ({messages.length})
          </h2>
          {messages.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No messages yet. Ask a subject doubt or send a parent-teacher note on the left.
            </p>
          ) : (
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    m.senderRole === "teacher" || m.senderRole === "principal"
                      ? "border-brand-200 bg-brand-50/50"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-slate-900">
                      {m.senderName} → {m.recipient}
                    </span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200">
                      {m.category || "Message"} • {m.date}
                    </span>
                  </div>
                  <p className="text-slate-700">{m.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
