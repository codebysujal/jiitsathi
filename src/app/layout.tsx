import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/AuthContext";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "JIITSathi — Campus Ride Sharing",
  description:
    "Simple cab, auto, and carpool sharing board exclusively for JIIT students.",
};

// Runs before paint so dark mode doesn't flash white on reload
const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('jiitsathi-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen font-sans">
        <AuthProvider>
          <Navbar />
          <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-5xl pb-24 md:pb-12">
            {children}
          </main>
<footer className="border-t border-slate-200/70 pt-5 pb-24 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 md:pb-5">  JIITSathi · Developed by{" "}
  <span className="font-semibold text-slate-700 dark:text-slate-300">
    Sujal Srivastava
  </span>
</footer>
        </AuthProvider>
      </body>
    </html>
  );
}
