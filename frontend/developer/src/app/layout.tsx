import type { Metadata } from "next";
import "./globals.css";
import { DeveloperStoreProvider } from "@/hooks/useDeveloperStore";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { MidnightToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "BriefReady · Developer & Specialist Portal",
  description:
    "Creative specialist workspace for reviewing structured briefs, submitting verified proposals, managing gated milestones, and resolving visual annotations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen font-sans antialiased selection:bg-[var(--br-accent)]/30">
        <DeveloperStoreProvider>
          <ThemeProvider>
            <TooltipProvider delayDuration={200}>
              <MidnightToastProvider>{children}</MidnightToastProvider>
            </TooltipProvider>
          </ThemeProvider>
        </DeveloperStoreProvider>
      </body>
    </html>
  );
}
