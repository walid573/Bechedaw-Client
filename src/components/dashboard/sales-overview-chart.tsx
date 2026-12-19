"use client"

import * as React from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import type { SalesOverviewPoint } from "@/lib/api/seller"

const BRAND_BURGUNDY = "#702D3C"
const BRAND_PEACH = "#E9A18C"

interface SalesOverviewChartProps {
  points: SalesOverviewPoint[]
  currency: "BDT"
}

function formatAxisTick(value: number): string {
  return value === 0 ? "৳0" : `৳${Math.round(value / 1000)}k`
}

function formatFullPrice(value: number, currency: string): string {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace("BDT", "৳")
}

export function SalesOverviewChart({ points, currency }: SalesOverviewChartProps) {
  return (
    <div
      className="h-[260px] w-full min-w-0 sm:h-[300px]"
      role="img"
      aria-label="Bar chart of monthly sales revenue from July to December"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 320, height: 260 }}
      >
        <BarChart
          data={points}
          margin={{ top: 8, right: 4, bottom: 0, left: -8 }}
          barCategoryGap="28%"
        >
          <CartesianGrid
            vertical={false}
            stroke="rgba(112, 45, 60, 0.10)"
            strokeDasharray="4 6"
          />
          <XAxis
            dataKey="month"
            axisLine={false}
            tickLine={false}
            tickMargin={12}
            tick={{ fill: "rgba(41, 35, 38, 0.55)", fontSize: 12 }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={48}
            domain={[0, 40000]}
            ticks={[0, 10000, 20000, 30000, 40000]}
            tickFormatter={(value) => formatAxisTick(Number(value))}
            tick={{ fill: "rgba(41, 35, 38, 0.55)", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ fill: "rgba(112, 45, 60, 0.05)" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid rgba(112, 45, 60, 0.12)",
              backgroundColor: "#FFFFFF",
              boxShadow: "0 16px 32px -16px rgba(41, 35, 38, 0.35)",
              padding: "8px 12px",
            }}
            labelStyle={{
              color: "#292326",
              fontWeight: 600,
              fontSize: 12,
              marginBottom: 2,
            }}
            itemStyle={{ color: BRAND_BURGUNDY, fontSize: 12, fontWeight: 600, padding: 0 }}
            formatter={(value) => [formatFullPrice(Number(value), currency), "Revenue"]}
          />
          <Bar
            dataKey="revenue"
            name="Revenue"
            fill={BRAND_BURGUNDY}
            activeBar={{ fill: BRAND_PEACH }}
            radius={[8, 8, 2, 2]}
            maxBarSize={46}
            // Render bars at full height immediately so the chart never appears
            // empty in background tabs or reduced-motion contexts. Hover feedback
            // still comes from the active bar + tooltip.
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
