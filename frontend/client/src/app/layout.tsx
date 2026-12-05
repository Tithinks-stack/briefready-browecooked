import type { Metadata } from "next";
import "./globals.css";
import { ClientStoreProvider } from "@/hooks/useClientStore";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { MidnightToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "BriefReady · Unified Client & Freelancer Platform",
  description:
    "One unified freelance collaboration platform with role-based Client and Freelancer interfaces, shared project milestones, versioned deliverable previews, and visual annotations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans antialiased selection:bg-[var(--br-accent)]/30">
        <ClientStoreProvider>
          <ThemeProvider>
            <TooltipProvider delayDuration={200}>
              <MidnightToastProvider>{children}</MidnightToastProvider>
            </TooltipProvider>
          </ThemeProvider>
        </ClientStoreProvider>
      </body>
    </html>
  );
}
