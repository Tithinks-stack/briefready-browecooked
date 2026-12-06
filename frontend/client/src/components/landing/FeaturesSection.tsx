"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  CheckSquare,
  GitBranch,
  ListChecks,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";

const FEATURES = [
  {
    number: "01",
    icon: Sparkles,
    title: "Smart brief clarification",
    description:
      "Transform rough project notes, voice dumps, and scattered docs into structured, unambiguous briefs ready for execution.",
    accent: "from-[#243F9E]/35 to-[#7047C7]/20",
  },
  {
    number: "02",
    icon: ListChecks,
    title: "Confirmed, unclear, and missing requirements",
    description:
      "Automatically classify every requirement into confirmed scope, ambiguous assumptions, and missing prerequisites before work begins.",
    accent: "from-[#7047C7]/30 to-[#243F9E]/20",
  },
  {
    number: "03",
    icon: Users,
    title: "Talent matching",
    description:
      "Match vetted specialists, designers, and engineers to the exact skills, complexity, and milestone cadence your brief demands.",
    accent: "from-[#243F9E]/35 to-indigo-500/20",
  },
  {
    number: "04",
    icon: MessageSquare,
    title: "Collaboration and communication",
    description:
      "Keep clients and specialists synchronized in one unified workspace with contextual threads, clarification prompts, and shared status.",
    accent: "from-violet-600/30 to-[#243F9E]/20",
  },
  {
    number: "05",
    icon: GitBranch,
    title: "Project tracking and milestones",
    description:
      "Break execution into sequential, gated milestones with versioned deliverables, clear deadlines, and real-time visibility.",
    accent: "from-[#243F9E]/35 to-[#7047C7]/20",
  },
  {
    number: "06",
    icon: CheckSquare,
    title: "Feedback and approvals",
    description:
      "Pin visual feedback directly onto deliverable previews, resolve revision items, and record formal phase approvals with confidence.",
    accent: "from-[#7047C7]/35 to-indigo-600/20",
  },
] as const;

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="relative bg-[#080D1B] py-24 sm:py-32 px-6 sm:px-10 border-t border-white/[0.06]"
    >
      <div className="mx-auto max-w-6xl space-y-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl space-y-4"
        >
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-[#8B9CFF]">
            Core Architecture
          </p>
          <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white/95 [text-wrap:balance]">
            Everything required to take an idea all the way home.
          </h2>
          <p className="text-base leading-relaxed text-white/60">
            Designed as an end-to-end operating system for clarity—connecting intake,
            alignment, execution, and sign-off without friction.
          </p>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.number}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.55,
                  delay: (index % 3) * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.025] p-7 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.045]"
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gradient-to-br ${feature.accent} opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100`}
                />

                <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-[#243F9E]/35 to-[#7047C7]/35 text-white/90">
                      <Icon className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <span className="font-mono text-xs text-white/30">
                      {feature.number}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-lg font-semibold tracking-tight text-white/95">
                      {feature.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-white/60">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
