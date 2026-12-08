import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Application Tracker",
  description: "Manage and track your job applications.",
};

const themeInitialization = `(() => {
  try {
    const saved = localStorage.getItem('jat-theme');
    const theme = saved === 'light' || saved === 'dark' ? saved : 'system';
    document.documentElement.dataset.theme = theme;
  } catch {
    document.documentElement.dataset.theme = 'system';
  }
})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="system" suppressHydrationWarning>
      <head>
        <Script id="theme-initialization" strategy="beforeInteractive">
          {themeInitialization}
        </Script>
      </head>
      <body>{children}</body>
    </html>
  );
}
