"use client";

import { Button } from "antd";
import type { DashboardQuickAction } from "@/components/admin/dashboard/types";

interface DashboardQuickActionsCardProps {
  actions: DashboardQuickAction[];
}

export function DashboardQuickActionsCard({ actions }: DashboardQuickActionsCardProps) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        marginBottom: 14,
      }}
    >
      {actions.map((action) => (
        <Button
          key={action.key}
          type={action.primary ? "primary" : "default"}
          icon={action.icon}
          onClick={action.onClick}
          style={{
            height: 34,
            borderRadius: 7,
            paddingInline: 12,
            fontSize: 13,
          }}
        >
          {action.title}
        </Button>
      ))}
    </div>
  );
}
