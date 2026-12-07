"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const tooltipStyle = {
  backgroundColor: "var(--br-sidebar)",
  border: "1px solid var(--br-border)",
  borderRadius: "12px",
  color: "var(--br-text)",
  fontSize: "12px",
};

export function StatusDonutChart({
  data,
}: {
  data: { name: string; value: number; color: string }[];
}) {
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="h-44 w-44 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={44}
              outerRadius={68}
              paddingAngle={4}
              stroke="none"
            >
              {data.map((entry, idx) => (
                <Cell key={idx} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex-1 space-y-2 w-full">
        {data.map((item) => (
          <div
            key={item.name}
            className="flex items-center justify-between text-xs"
          >
            <span className="inline-flex items-center gap-2 text-[var(--br-muted)]">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              {item.name}
            </span>
            <span className="font-semibold text-[var(--br-text)]">{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MilestoneBarChart({
  data,
}: {
  data: { name: string; completed: number; pending: number }[];
}) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={4}>
          <CartesianGrid stroke="var(--br-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "var(--br-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "var(--br-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={24}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar
            dataKey="completed"
            name="Completed"
            fill="var(--br-chart-3)"
            radius={[6, 6, 0, 0]}
          />
          <Bar
            dataKey="pending"
            name="Pending"
            fill="var(--br-chart-1)"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProgressTrendLineChart({
  data,
}: {
  data: { week: string; progress: number }[];
}) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="brProgressFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--br-accent)" stopOpacity={0.35} />
              <stop offset="95%" stopColor="var(--br-accent)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--br-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="week"
            tick={{ fill: "var(--br-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "var(--br-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Area
            type="monotone"
            dataKey="progress"
            name="Completion %"
            stroke="var(--br-accent)"
            strokeWidth={2.5}
            fill="url(#brProgressFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProjectProgressBarChart({
  data,
}: {
  data: { name: string; progress: number; hours: number }[];
}) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} barGap={4}>
          <CartesianGrid stroke="var(--br-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: "var(--br-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fill: "var(--br-muted)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={28}
          />
          <Tooltip contentStyle={tooltipStyle} />
          <Bar
            dataKey="progress"
            name="Live Progress %"
            fill="var(--br-chart-3)"
            radius={[6, 6, 0, 0]}
          />
          <Bar
            dataKey="hours"
            name="Hours Logged"
            fill="var(--br-chart-2)"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
