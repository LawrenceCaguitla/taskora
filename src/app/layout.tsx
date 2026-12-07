import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import { NavigationProgress } from "@/components/loading/navigation-progress";
import { ThemeProvider } from "@/components/theme/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Taskora — Collaborative To-Do",
    template: "%s | Taskora",
  },
  description:
    "Modern collaborative to-do workspace for personal productivity and shared team tasks.",
};

// Apply saved theme class before first paint to prevent light/dark flicker.
const THEME_INIT_SCRIPT = `
(function() {
  try {
    var t = localStorage.getItem('taskora-theme');
    var dark = t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-background text-foreground">
        <ThemeProvider>
          <NavigationProgress />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
