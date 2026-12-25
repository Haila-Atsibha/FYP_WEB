"use client";

import React from "react";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const PALETTE = [
  "#0f2a43",
  "#0d9488",
  "#0284c7",
  "#d97706",
  "#64748b",
  "#059669",
];

const commonOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: "#0f172a",
      titleColor: "#f8fafc",
      bodyColor: "#e2e8f0",
      borderColor: "#334155",
      borderWidth: 1,
      padding: 10,
      cornerRadius: 8,
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: "#64748b", font: { size: 11 } },
      border: { display: false },
    },
    y: {
      grid: { color: "rgba(148, 163, 184, 0.15)" },
      ticks: { color: "#64748b", font: { size: 11 } },
      border: { display: false },
      beginAtZero: true,
    },
  },
};

export function TrendLineChart({ labels = [], values = [], label = "Value", color = "#0d9488" }) {
  if (!labels.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-text-muted">
        No trend data available yet.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <Line
        data={{
          labels,
          datasets: [
            {
              label,
              data: values,
              borderColor: color,
              backgroundColor: "rgba(13, 148, 136, 0.12)",
              borderWidth: 2.5,
              tension: 0.35,
              fill: true,
              pointRadius: 3,
              pointHoverRadius: 5,
              pointBackgroundColor: color,
            },
          ],
        }}
        options={commonOptions}
      />
    </div>
  );
}

export function MetricBarChart({ labels = [], values = [], label = "Amount", color = "#0f2a43" }) {
  if (!labels.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-text-muted">
        No chart data available yet.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <Bar
        data={{
          labels,
          datasets: [
            {
              label,
              data: values,
              backgroundColor: color,
              borderRadius: 6,
              maxBarThickness: 36,
            },
          ],
        }}
        options={commonOptions}
      />
    </div>
  );
}

export function CategoryDoughnutChart({ labels = [], values = [] }) {
  if (!labels.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-text-muted">
        No category data available yet.
      </div>
    );
  }

  return (
    <div className="h-56 w-full">
      <Doughnut
        data={{
          labels,
          datasets: [
            {
              data: values,
              backgroundColor: labels.map((_, idx) => PALETTE[idx % PALETTE.length]),
              borderWidth: 2,
              borderColor: "transparent",
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          cutout: "65%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: "#64748b",
                usePointStyle: true,
                pointStyle: "circle",
                padding: 14,
                font: { size: 11 },
              },
            },
            tooltip: commonOptions.plugins.tooltip,
          },
        }}
      />
    </div>
  );
}
