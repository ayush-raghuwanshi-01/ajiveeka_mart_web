// src/components/ConversionChart.jsx

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const ConversionChart = ({ data }) => {
  return (
    <>
      {/* Legend */}
      <div className="d-flex gap-4 mb-3">
        <span style={{ color: "#ff8c00", fontWeight: 500 }}>
          ─ Revenue
        </span>
        <span style={{ color: "#ffb347", fontWeight: 500 }}>
          - - Orders
        </span>
      </div>

      <ResponsiveContainer width="100%" height={250}>
        <AreaChart
          data={data}
          margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#f1f5f9"
          />

          <XAxis
            dataKey="name"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 12, fill: "#9ca3af" }}
          />

          <YAxis
            axisLine={false}
            tickLine={false}
            domain={[0, 100]}
            tick={{ fontSize: 12, fill: "#9ca3af" }}
          />

          <Tooltip
            contentStyle={{
              borderRadius: 10,
              border: "none",
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              fontSize: 12,
            }}
            cursor={{ fill: "rgba(255,140,0,0.08)" }}
          />

          {/* Revenue (solid) */}
          <Area
            type="monotone"
            dataKey="value"
            stroke="#ff8c00"
            fill="rgba(255,140,0,0.15)"
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 6 }}
          />

          {/* Orders (dashed – visual only) */}
          <Area
            type="monotone"
            dataKey="value"
            stroke="#ffb347"
            fill="transparent"
            strokeDasharray="6 6"
            strokeWidth={2}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </>
  );
};

export default ConversionChart;
