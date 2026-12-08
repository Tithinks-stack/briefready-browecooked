import { AuthSession } from "@/types";

export type DemoAccountKey = "client" | "freelancer";

export interface DemoAccountConfig {
  key: DemoAccountKey;
  roleLabel: string;
  buttonLabel: string;
  title: string;
  description: string;
  email: string;
  password: string;
  defaultRoute: string;
}

export const DEMO_ACCOUNTS: Record<DemoAccountKey, DemoAccountConfig> = {
  client: {
    key: "client",
    roleLabel: "Client",
    buttonLabel: "Demo as Client",
    title: "Client Workspace Demo",
    description:
      "Opens the preloaded Client account and displays existing projects, milestones, specialist proposals, and visual reviews.",
    email: "tithivgangar07@gmail.com",
    password: "tithi@123",
    defaultRoute: "/client/dashboard",
  },
  freelancer: {
    key: "freelancer",
    roleLabel: "Freelancer",
    buttonLabel: "Demo as Freelancer",
    title: "Freelancer Workspace Demo",
    description:
      "Opens the preloaded Freelancer account and displays existing appointments, active builds, progress logs, and client feedback.",
    email: "riksha00000007@gmail.com",
    password: "rikin@123",
    defaultRoute: "/freelancer/dashboard",
  },
};

export function resolveDestinationForSession(session: AuthSession): string {
  if (session.role === "admin") {
    return "/admin/freelancers";
  }
  if (session.role === "freelancer") {
    if (
      session.freelancerStatus === "rejected" ||
      session.freelancerStatus === "suspended"
    ) {
      return "/freelancer/onboarding";
    }
    return "/freelancer/dashboard";
  }
  return "/client/dashboard";
}
