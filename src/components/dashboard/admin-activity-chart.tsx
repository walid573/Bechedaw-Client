"use client"

import * as React from "react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts"

export interface AdminActivityPoint {
  label: string
  newListings: number
  completedOrders: number
  highlight?: boolean
}

export function AdminActivityChart({ points }: { points: AdminActivityPoint[] }) {
  return (
    <div
      className="h-[220px] w-full min-w-0 sm:h-[240px]"
      role="img"
      aria-label="Sample marketplace activity chart showing monthly new listings and completed orders"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          barGap={6}
          barCategoryGap="28%"
          margin={{ top: 10, right: 8, left: 8, bottom: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="rgba(41, 35, 38, 0.06)"
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#8B8585", fontSize: 12 }}
            dy={6}
          />
          <Tooltip
            cursor={{ fill: "rgba(112, 45, 60, 0.04)" }}
            contentStyle={{
              borderRadius: "12px",
              border: "1px solid rgba(41, 35, 38, 0.1)",
              backgroundColor: "#FFFFFF",
              boxShadow: "0 10px 25px -10px rgba(41, 35, 38, 0.15)",
              fontSize: "12px",
            }}
          />
          <Bar
            dataKey="newListings"
            name="New Listings"
            radius={[6, 6, 0, 0]}
            maxBarSize={18}
          >
            {points.map((point) => (
              <Cell
                key={`listings-${point.label}`}
                fill={point.highlight ? "#702D3C" : "#F3DBD5"}
              />
            ))}
          </Bar>
          <Bar
            dataKey="completedOrders"
            name="Completed Orders"
            fill="#E9A18C"
            radius={[6, 6, 0, 0]}
            maxBarSize={18}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
