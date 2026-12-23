import "@/styles/globals.css";
import { AuthProvider, StudentAuthProvider } from "@/lib/authContext";

export const metadata = {
  title: "CoApexAI UI Showcase",
  description: "UI-only preview of CoApexAI School ERP dashboards."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#F6F9FF] text-slate-900">
        <AuthProvider>
          <StudentAuthProvider>{children}</StudentAuthProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
