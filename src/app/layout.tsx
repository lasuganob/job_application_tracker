import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { ServiceWorkerRegistration } from "@/components/shared/service-worker-registration";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Application Tracker",
  description: "Manage and track your job applications.",
  applicationName: "Job Application Tracker",
  // Installed on iPhone/iPad: open full screen, with this name under the icon.
  appleWebApp: { capable: true, title: "Job Tracker", statusBarStyle: "default" },
};

// Browser and installed-app toolbar color: the theme's --background, following the OS setting.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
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
      <body>
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
