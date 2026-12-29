import type { CSSProperties, ReactNode } from "react";
import { Card, Progress, Space, Tooltip, Typography } from "antd";
import type { DailyVisitStat, DistributionItem, TopPageItem } from "./types";

const { Text } = Typography;
export const compactCardStyle: CSSProperties = { borderRadius: 10 };
export const compactBodyStyle: CSSProperties = { padding: 16 };
export const fullHeightCardStyle: CSSProperties = {
  ...compactCardStyle,
  height: "100%",
  display: "flex",
  flexDirection: "column",
};
export const fullHeightBodyStyle: CSSProperties = {
  ...compactBodyStyle,
  flex: 1,
};
const pieColors = ["#111827", "#64748b", "#0f766e", "#b45309", "#7c3aed"];
const otherLocationName = "其他";
const maxLocationLegendItems = 5;

export const deviceTypeLabels: Record<string, string> = {
  desktop: "桌面",
  mobile: "手机",
  tablet: "平板",
  unknown: "未知",
};

export function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

function getDisplayTitle(title: string | null, path: string) {
  return title?.trim() || path;
}

function getLocationName(name: string) {
  const trimmedName = name?.trim();
  return trimmedName && trimmedName !== "未知" ? trimmedName : otherLocationName;
}

function buildLocationChartItems(items: DistributionItem[]) {
  const counts = new Map<string, number>();

  items.forEach((item) => {
    const name = getLocationName(item.name);
    counts.set(name, (counts.get(name) || 0) + item.value);
  });

  const realItems = Array.from(counts, ([name, value]) => ({ name, value }))
    .filter((item) => item.name !== otherLocationName)
    .sort((a, b) => b.value - a.value);
  const originalOtherValue = counts.get(otherLocationName) || 0;

  if (originalOtherValue === 0 && realItems.length <= maxLocationLegendItems) {
    return realItems;
  }

  const visibleRealItems = realItems.slice(0, maxLocationLegendItems - 1);
  const hiddenRealValue = realItems
    .slice(maxLocationLegendItems - 1)
    .reduce((sum, item) => sum + item.value, 0);
  const chartItems = [
    ...visibleRealItems,
    { name: otherLocationName, value: originalOtherValue + hiddenRealValue },
  ];

  return chartItems.sort((a, b) => b.value - a.value);
}

export function StatTile({
  title,
  value,
  icon,
  note,
}: {
  title: string;
  value: number;
  icon: ReactNode;
  note?: string;
}) {
  return (
    <Card style={compactCardStyle} styles={{ body: compactBodyStyle }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 8,
            display: "grid",
            placeItems: "center",
            background: "#f1f5f9",
            color: "#111827",
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <div style={{ minWidth: 0 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {title}
          </Text>
          <div style={{ fontSize: 26, lineHeight: 1.15, fontWeight: 650 }}>
            {formatCompactNumber(value)}
          </div>
          {note ? (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {note}
            </Text>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

export function DailyTrendChart({ items }: { items: DailyVisitStat[] }) {
  if (items.length === 0) {
    return (
      <div style={{ height: 260, display: "grid", placeItems: "center" }}>
        <Text type="secondary">暂无趋势数据</Text>
      </div>
    );
  }

  const maxValue = Math.max(...items.map((item) => Math.max(item.pv, item.uv)), 1);
  const isDense = items.length > 14;
  const labelStep = items.length > 20 ? 5 : items.length > 12 ? 3 : 1;

  return (
    <div style={{ height: 260, display: "flex", alignItems: "end", gap: isDense ? 4 : 12 }}>
      {items.map((item, index) => {
        const pvHeight = Math.max((item.pv / maxValue) * 190, item.pv > 0 ? 8 : 2);
        const uvHeight = Math.max((item.uv / maxValue) * 190, item.uv > 0 ? 8 : 2);
        const showLabel =
          labelStep === 1 ||
          index === 0 ||
          index === items.length - 1 ||
          (index % labelStep === 0 && items.length - 1 - index >= Math.ceil(labelStep / 2));

        return (
          <Tooltip
            key={item.date}
            title={`${item.date} / PV ${item.pv} / UV ${item.uv}`}
          >
            <div
              className="memoir-visits-trend-col"
              style={{ flex: 1, minWidth: 0, padding: "0 2px" }}
            >
              <div
                style={{
                  height: 200,
                  display: "flex",
                  alignItems: "end",
                  justifyContent: "center",
                  gap: isDense ? 2 : 4,
                  borderBottom: "1px solid #e5e7eb",
                }}
              >
                <div
                  style={{
                    width: "36%",
                    maxWidth: 28,
                    minWidth: 3,
                    height: pvHeight,
                    borderRadius: "4px 4px 0 0",
                    background: "#111827",
                  }}
                />
                <div
                  style={{
                    width: "36%",
                    maxWidth: 28,
                    minWidth: 3,
                    height: uvHeight,
                    borderRadius: "4px 4px 0 0",
                    background: "#94a3b8",
                  }}
                />
              </div>
              <Text
                type="secondary"
                style={{
                  display: "block",
                  marginTop: 8,
                  height: 18,
                  textAlign: "center",
                  fontSize: 12,
                  whiteSpace: "nowrap",
                  overflow: "visible",
                }}
              >
                {showLabel ? item.date.slice(5) : ""}
              </Text>
            </div>
          </Tooltip>
        );
      })}
    </div>
  );
}

export function PageRankChart({ items }: { items: TopPageItem[] }) {
  const maxPv = Math.max(...items.map((item) => item.pv), 1);

  if (items.length === 0) {
    return (
      <div style={{ height: 260 }}>
        <Text type="secondary">暂无页面访问数据</Text>
      </div>
    );
  }

  return (
    <Space orientation="vertical" size={12} style={{ width: "100%", height: 260 }}>
      {items.slice(0, 5).map((item) => (
        <div key={item.path} className="memoir-visit-rank-item">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: 12,
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                minWidth: 0,
                flex: 1,
              }}
            >
              <Tooltip title={getDisplayTitle(item.title, item.path)}>
                <Typography.Link
                  href={item.path}
                  target="_blank"
                  rel="noreferrer"
                  ellipsis
                  style={{ minWidth: 0 }}
                >
                  {getDisplayTitle(item.title, item.path)}
                </Typography.Link>
              </Tooltip>
              {item.title ? (
                <Tooltip title={item.path}>
                  <Text
                    code
                    type="secondary"
                    ellipsis
                    className="memoir-visit-rank-path"
                  >
                    {item.path}
                  </Text>
                </Tooltip>
              ) : null}
            </div>
            <Tooltip title={item.path}>
              <Text strong style={{ flexShrink: 0 }}>
                {item.pv} PV / {item.uv} UV
              </Text>
            </Tooltip>
          </div>
          <Progress
            percent={Math.round((item.pv / maxPv) * 100)}
            showInfo={false}
            strokeColor="#111827"
            railColor="#e5e7eb"
            size="small"
          />
        </div>
      ))}
    </Space>
  );
}

export function DistributionBars({ items }: { items: DistributionItem[] }) {
  const maxValue = Math.max(...items.map((item) => item.value), 1);

  if (items.length === 0) {
    return <Text type="secondary">暂无数据</Text>;
  }

  return (
    <Space orientation="vertical" size={10} style={{ width: "100%" }}>
      {items.slice(0, 5).map((item, index) => (
        <div key={`${item.name}-${index}`}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <Text ellipsis style={{ maxWidth: 180 }}>
              {item.name || "unknown"}
            </Text>
            <Text strong>{item.value}</Text>
          </div>
          <Progress
            percent={Math.round((item.value / maxValue) * 100)}
            showInfo={false}
            strokeColor={pieColors[index % pieColors.length]}
            railColor="#e5e7eb"
            size="small"
          />
        </div>
      ))}
    </Space>
  );
}

export function ReferrerRankChart({ items }: { items: DistributionItem[] }) {
  const maxValue = Math.max(...items.map((item) => item.value), 1);

  if (items.length === 0) {
    return <Text type="secondary">暂无来源数据</Text>;
  }

  return (
    <Space orientation="vertical" size={10} style={{ width: "100%" }}>
      {items.map((item, index) => (
        <div key={`${item.name}-${index}`}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <Tooltip title={item.name}>
              <Text ellipsis style={{ maxWidth: 180 }}>
                {item.name}
              </Text>
            </Tooltip>
            <Text strong>{item.value} PV</Text>
          </div>
          <Progress
            percent={Math.round((item.value / maxValue) * 100)}
            showInfo={false}
            strokeColor={pieColors[index % pieColors.length]}
            railColor="#e5e7eb"
            size="small"
          />
        </div>
      ))}
    </Space>
  );
}

export function DevicePieChart({ items }: { items: DistributionItem[] }) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  let currentPercent = 0;
  const gradient = total
    ? items
        .map((item, index) => {
          const start = currentPercent;
          const end = currentPercent + (item.value / total) * 100;
          currentPercent = end;
          return `${pieColors[index % pieColors.length]} ${start}% ${end}%`;
        })
        .join(", ")
    : "#e5e7eb 0% 100%";

  return (
    <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 18, alignItems: "center" }}>
      <div
        style={{
          width: 154,
          height: 154,
          borderRadius: "50%",
          background: `conic-gradient(${gradient})`,
          display: "grid",
          placeItems: "center",
        }}
      >
        <div
          style={{
            width: 86,
            height: 86,
            borderRadius: "50%",
            background: "#fff",
            display: "grid",
            placeItems: "center",
            textAlign: "center",
          }}
        >
          <div>
            <div style={{ fontSize: 24, lineHeight: 1, fontWeight: 650 }}>{total}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              PV
            </Text>
          </div>
        </div>
      </div>
      <Space orientation="vertical" size={8} style={{ width: "100%" }}>
        {items.length === 0 ? (
          <Text type="secondary">暂无设备数据</Text>
        ) : (
          items.map((item, index) => (
            <div
              key={`${item.name}-${index}`}
              style={{ display: "flex", justifyContent: "space-between", gap: 12 }}
            >
              <Space size={8}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 999,
                    background: pieColors[index % pieColors.length],
                    display: "inline-block",
                  }}
                />
                <Text>{deviceTypeLabels[item.name] || item.name || "未知"}</Text>
              </Space>
              <Text strong>
                {item.value}
                {total ? ` (${Math.round((item.value / total) * 100)}%)` : ""}
              </Text>
            </div>
          ))
        )}
      </Space>
    </div>
  );
}

export function LocationPieChart({
  items,
  emptyText,
  selectedName,
  onSelect,
}: {
  items: DistributionItem[];
  emptyText: string;
  selectedName?: string | null;
  onSelect?: (name: string) => void;
}) {
  const total = items.reduce((sum, item) => sum + item.value, 0);
  let currentPercent = 0;
  const chartItems = buildLocationChartItems(items);
  const gradient = total
    ? chartItems
        .map((item, index) => {
          const start = currentPercent;
          const end = currentPercent + (item.value / total) * 100;
          currentPercent = end;
          return `${pieColors[index % pieColors.length]} ${start}% ${end}%`;
        })
        .join(", ")
    : "#e5e7eb 0% 100%";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "150px 1fr",
        gap: 18,
        alignItems: "center",
        height: "100%",
        minHeight: 188,
      }}
    >
      <div
        style={{
          width: 144,
          height: 144,
          borderRadius: "50%",
          background: `conic-gradient(${gradient})`,
          display: "grid",
          placeItems: "center",
        }}
      >
        <div
          style={{
            width: 78,
            height: 78,
            borderRadius: "50%",
            background: "#fff",
            display: "grid",
            placeItems: "center",
            textAlign: "center",
          }}
        >
          <div>
            <div style={{ fontSize: 22, lineHeight: 1, fontWeight: 650 }}>{total}</div>
            <Text type="secondary" style={{ fontSize: 12 }}>
              PV
            </Text>
          </div>
        </div>
      </div>
      <Space orientation="vertical" size={8} style={{ width: "100%" }}>
        {chartItems.length === 0 ? (
          <Text type="secondary">{emptyText}</Text>
        ) : (
          chartItems.map((item, index) => {
            const isSelected = selectedName === item.name;
            const canSelect = Boolean(onSelect) && item.name !== otherLocationName;

            return (
              <button
                key={`${item.name}-${index}`}
                type="button"
                onClick={() => {
                  if (canSelect) {
                    onSelect?.(item.name);
                  }
                }}
                disabled={!canSelect}
                style={{
                  width: "100%",
                  border: 0,
                  padding: "4px 6px",
                  borderRadius: 6,
                  background: isSelected ? "#f1f5f9" : "transparent",
                  cursor: canSelect ? "pointer" : "default",
                  textAlign: "left",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    alignItems: "center",
                  }}
                >
                  <Space size={8} style={{ minWidth: 0 }}>
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 999,
                        background: pieColors[index % pieColors.length],
                        display: "inline-block",
                        flexShrink: 0,
                      }}
                    />
                    <Text ellipsis style={{ maxWidth: 130 }}>
                      {item.name}
                    </Text>
                  </Space>
                  <Text strong style={{ flexShrink: 0 }}>
                    {item.value}
                    {total ? ` (${Math.round((item.value / total) * 100)}%)` : ""}
                  </Text>
                </div>
              </button>
            );
          })
        )}
      </Space>
    </div>
  );
}
