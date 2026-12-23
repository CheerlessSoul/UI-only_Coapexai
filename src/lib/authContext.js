"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

const AuthContext = createContext(null);
const StudentAuthContext = createContext(null);

const DUMMY_PROFILES = {
  master: {
    uid: "ui-master",
    name: "Owner Preview",
    role: "master",
    designation: "Owner",
    department: "CoApexAI HQ",
    email: "owner@example.com",
    employeeId: "OWN-UI",
    city: "HQ",
    schoolId: "DEMO01",
    schoolName: "CoApexAI Demo School",
    permissions: {
      canAddSchool: true,
      canCreatePrincipal: true,
      canManageAccounts: true,
      canManageAdmins: true,
      canViewSchoolData: true,
      canManageHardware: true
    }
  },
  employee: {
    uid: "ui-admin",
    name: "Operations Preview",
    role: "employee",
    designation: "Regional Manager",
    department: "School Onboarding",
    email: "ops@example.com",
    employeeId: "MGR-UI",
    city: "Lucknow",
    schoolId: "DEMO01",
    schoolName: "CoApexAI Demo School"
  },
  principal: {
    uid: "ui-principal",
    name: "Principal Preview",
    role: "principal",
    designation: "Principal",
    department: "Administration",
    email: "principal@example.com",
    teacherId: "PR-UI",
    schoolId: "DEMO01",
    schoolName: "CoApexAI Demo School"
  },
  teacher: {
    uid: "ui-teacher",
    name: "Teacher Preview",
    role: "teacher",
    designation: "Class Teacher",
    department: "Mathematics",
    email: "teacher@example.com",
    teacherId: "TE-UI",
    assignedClass: "Class 5th",
    isClassTeacher: true,
    schoolId: "DEMO01",
    schoolName: "CoApexAI Demo School",
    teachingAssignments: [{ className: "Class 5th", subject: "Mathematics" }]
  }
};

const DUMMY_STUDENT = {
  uid: "ui-student",
  id: "DEMO05001",
  studentId: "DEMO05001",
  name: "Aarav Verma",
  class: "Class 5th",
  section: "A",
  rollNo: "01",
  schoolId: "DEMO01",
  schoolName: "CoApexAI Demo School",
  fatherName: "Rajesh Verma",
  motherName: "Sunita Verma",
  phone: "9000000000",
  email: "student@example.com"
};

function roleFromPath(pathname = "") {
  if (pathname.startsWith("/admin")) return "master";
  if (pathname.startsWith("/manager")) return "employee";
  if (pathname.startsWith("/principal")) return "principal";
  return "teacher";
}

export function AuthProvider({ children }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [overridePatch, setOverridePatch] = useState({});

  const activeRole = roleFromPath(pathname);
  const profile = useMemo(
    () => ({ ...DUMMY_PROFILES[activeRole], ...overridePatch }),
    [activeRole, overridePatch]
  );

  const routeByRole = useCallback(
    (role) => {
      if (role === "master") router.push("/admin/dashboard");
      else if (role === "employee") router.push("/manager/dashboard");
      else if (role === "principal") router.push("/principal/dashboard");
      else router.push("/teacher/dashboard");
    },
    [router]
  );

  const loginMentor = async () => {
    routeByRole("teacher");
    return { success: true, profile };
  };

  const logout = async () => {
    router.push("/");
  };

  const updateProfileLocal = useCallback((patch) => {
    setOverridePatch((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: { uid: profile.uid, email: profile.email },
        profile,
        loading: false,
        loginMentor,
        logout,
        routeByRole,
        updateProfileLocal
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function StudentAuthProvider({ children }) {
  const router = useRouter();
  const [studentPatch, setStudentPatch] = useState({});
  const student = useMemo(() => ({ ...DUMMY_STUDENT, ...studentPatch }), [studentPatch]);

  const loginStudent = async () => {
    router.push("/dashboard");
    return { success: true, student };
  };

  const logout = async () => {
    router.push("/");
  };

  const updateStudentLocal = useCallback((patch) => {
    setStudentPatch((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <StudentAuthContext.Provider
      value={{
        student,
        loading: false,
        coins: 120,
        completedHwIds: [],
        awardCoCoins: async () => ({ success: true, coins: 125 }),
        loginStudent,
        logout,
        updateStudentLocal
      }}
    >
      {children}
    </StudentAuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

export function useStudentAuth() {
  return useContext(StudentAuthContext);
}
