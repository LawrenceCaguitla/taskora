import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import { NavigationProgress } from "@/components/loading/navigation-progress";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Taskora — Collaborative To-Do",
    template: "%s | Taskora",
  },
  description:
    "Modern collaborative to-do workspace for personal productivity and shared team tasks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <NavigationProgress />
        {children}
      </body>
    </html>
  );
}
