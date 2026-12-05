import Link from "next/link";
import { ArrowLeft, FolderKanban } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#080D1A] midnight-ambient px-4 text-center text-[#F4F6FC]">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8B9CFF]/30 bg-[#8B9CFF]/15 text-[#8B9CFF]">
        <FolderKanban className="h-6 w-6" />
      </div>
      <h1 className="text-2xl font-bold">Page Not Found</h1>
      <p className="mt-2 max-w-md text-sm text-[#929DB3]">
        This route does not exist inside the BriefReady Developer Interface.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Overview</span>
        </Link>
      </Button>
    </div>
  );
}
