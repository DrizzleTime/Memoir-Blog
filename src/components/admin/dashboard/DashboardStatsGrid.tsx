"use client";

import Link from "next/link";
import { Card, Col, Row, Typography } from "antd";
import type { DashboardStatItem } from "@/components/admin/dashboard/types";

const { Text } = Typography;

const statCardBodyStyle = {
  padding: "14px 16px",
};

interface DashboardStatsGridProps {
  items: DashboardStatItem[];
}

export function DashboardStatsGrid({ items }: DashboardStatsGridProps) {
  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 14 }}>
      {items.map((item) => {
        const card = (
          <Card
            hoverable={Boolean(item.href)}
            styles={{ body: statCardBodyStyle }}
            style={{ borderRadius: 10, height: "100%" }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <Text style={{ color: "#71717a", fontSize: 12, fontWeight: 500 }}>
                {item.title}
              </Text>
              <span style={{ color: "#a1a1aa", fontSize: 15, display: "inline-flex" }}>
                {item.icon}
              </span>
            </div>

            <div
              style={{
                fontSize: 26,
                lineHeight: 1.15,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                fontVariantNumeric: "tabular-nums",
                color: item.accent,
                marginTop: 6,
              }}
            >
              {item.value}
            </div>

            <div
              style={{
                marginTop: 8,
                display: "flex",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
                fontSize: 12,
                color: item.metaTagColor === "warning" ? "#d97706" : "#71717a",
              }}
            >
              <span>{item.meta}</span>
              {item.extraMeta ? (
                <span style={{ color: "#d97706", fontWeight: 500 }}>
                  · {item.extraMeta}
                </span>
              ) : null}
            </div>
          </Card>
        );

        return (
          <Col key={item.key} xs={12} sm={12} md={8} xl={4}>
            {item.href ? (
              <Link href={item.href} style={{ display: "block", height: "100%", textDecoration: "none" }}>
                {card}
              </Link>
            ) : (
              card
            )}
          </Col>
        );
      })}
    </Row>
  );
}
