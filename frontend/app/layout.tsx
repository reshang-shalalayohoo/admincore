import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import Script from "next/script";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AdminCore — Administrative Management Information System",
    template: "%s | AdminCore",
  },
  description:
    "AdminCore is a production-ready Administrative Management Information System designed for Administrator Officers. Manage employees, attendance, payroll, leave, documents, and more.",
  keywords: [
    "administrative management",
    "AMIS",
    "employee management",
    "attendance tracking",
    "payroll system",
    "leave management",
    "document management",
  ],
  authors: [{ name: "AdminCore Team" }],
  creator: "AdminCore",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://admincore.app",
    title: "AdminCore — Administrative Management Information System",
    description:
      "Production-ready AMIS for Administrator Officers. Streamline operations, manage employees, track attendance, and process payroll.",
    siteName: "AdminCore",
  },
  robots: { index: true, follow: true },
};

// Inline script to prevent FOUC (flash of unstyled content) for theme
const themeScript = `
  (function() {
    try {
      var t = localStorage.getItem('admincore_theme');
      if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      }
    } catch(e) {}
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} scroll-smooth`} suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <meta name="theme-color" content="#1E40AF" />
        <Script id="theme-loader" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={`${inter.className} antialiased min-h-screen bg-[var(--background)] text-[var(--foreground)]`}>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
