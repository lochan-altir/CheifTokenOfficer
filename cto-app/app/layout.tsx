import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cheif Token Officer — AI Technical Assessment",
  description: "An AI-powered hiring platform that evaluates how intelligently engineers use AI to build software.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800&family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full" style={{ background: '#F5F4EE', color: '#1A1A1A' }}>
        {children}
      </body>
    </html>
  );
}
