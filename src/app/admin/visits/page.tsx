"use client";

import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Input,
  Modal,
  Popconfirm,
  Progress,
  Row,
  Space,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from "antd";
import type { TablePaginationConfig } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import {
  BarChartOutlined,
  DeleteOutlined,
  EyeOutlined,
  ReloadOutlined,
  TeamOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { useAdminAuth, useAuthFetch } from "@/lib/admin-auth";

interface VisitStats {
  total_pv: number;
  total_uv: number;
  range_pv: number;
  range_uv: number;
  today_pv: number;
  today_uv: number;
}

interface DailyVisitStat {
  date: string;
  pv: number;
  uv: number;
}

interface VisitItem {
  id: number;
  path: string;
  title: string | null;
  referrer: string | null;
  ip_address: string;
  user_agent: string | null;
  device_type: string;
  browser: string;
  os: string;
  country_name: string | null;
  region_name: string | null;
  city_name: string | null;
  visited_at: string;
}

interface TopPageItem {
  path: string;
  title: string | null;
  pv: number;
  uv: number;
  last_visited_at: string | null;
}

interface VisitPageData {
  stats: VisitStats;
  daily_stats: DailyVisitStat[];
  top_pages: TopPageItem[];
  top_referrers: DistributionItem[];
  device_stats: {
    devices: DistributionItem[];
    browsers: DistributionItem[];
    systems: DistributionItem[];
  };
  location_stats: {
    countries: DistributionItem[];
    regions: DistributionItem[];
    cities: DistributionItem[];
  };
  recent_visits: VisitItem[];
  pagination: {
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
  };
}

interface DistributionItem {
  name: string;
  value: number;
}

type DatePresetKey = "today" | "yesterday" | "7d" | "30d" | "all";

interface VisitFilters {
  startDate?: string;
  endDate?: string;
  q?: string;
  region?: string;
}

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const DEFAULT_DATE_PRESET: DatePresetKey = "7d";
const DATE_PRESET_OPTIONS: Array<{ key: DatePresetKey; label: string }> = [
  { key: "today", label: "今天" },
  { key: "yesterday", label: "昨天" },
  { key: "7d", label: "近7天" },
  { key: "30d", label: "近一个月" },
  { key: "all", label: "全部" },
];
const compactCardStyle: CSSProperties = { borderRadius: 10 };
const compactBodyStyle: CSSProperties = { padding: 16 };
const fullHeightCardStyle: CSSProperties = {
  ...compactCardStyle,
  height: "100%",
  display: "flex",
  flexDirection: "column",
};
const fullHeightBodyStyle: CSSProperties = {
  ...compactBodyStyle,
  flex: 1,
};
const pieColors = ["#111827", "#64748b", "#0f766e", "#b45309", "#7c3aed"];
const otherLocationName = "其他";
const maxLocationLegendItems = 5;

const deviceTypeLabels: Record<string, string> = {
  desktop: "桌面",
  mobile: "手机",
  tablet: "平板",
  unknown: "未知",
};

function formatCompactNumber(value: number) {
  return new Intl.NumberFormat("zh-CN").format(value);
}

function getPresetRange(preset: DatePresetKey): [Dayjs, Dayjs] | null {
  const today = dayjs().startOf("day");

  switch (preset) {
    case "today":
      return [today, today];
    case "yesterday": {
      const yesterday = today.subtract(1, "day");
      return [yesterday, yesterday];
    }
    case "7d":
      return [today.subtract(6, "day"), today];
    case "30d":
      return [today.subtract(29, "day"), today];
    case "all":
      return null;
  }
}

function detectDatePreset(range: [Dayjs, Dayjs] | null): DatePresetKey | null {
  if (!range) return "all";
  const [start, end] = range;
  const startKey = start.format("YYYY-MM-DD");
  const endKey = end.format("YYYY-MM-DD");

  for (const preset of ["today", "yesterday", "7d", "30d"] as const) {
    const presetRange = getPresetRange(preset);
    if (
      presetRange &&
      presetRange[0].format("YYYY-MM-DD") === startKey &&
      presetRange[1].format("YYYY-MM-DD") === endKey
    ) {
      return preset;
    }
  }

  return null;
}

function buildDateFilters(range: [Dayjs, Dayjs] | null): Pick<VisitFilters, "startDate" | "endDate"> {
  if (!range) {
    return { startDate: undefined, endDate: undefined };
  }

  return {
    startDate: range[0].format("YYYY-MM-DD"),
    endDate: range[1].format("YYYY-MM-DD"),
  };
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

function StatTile({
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

function DailyTrendChart({ items }: { items: DailyVisitStat[] }) {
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

function PageRankChart({ items }: { items: TopPageItem[] }) {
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

function DistributionBars({ items }: { items: DistributionItem[] }) {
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

function ReferrerRankChart({ items }: { items: DistributionItem[] }) {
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

function DevicePieChart({ items }: { items: DistributionItem[] }) {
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

function LocationPieChart({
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

export default function AdminVisitsPage() {
  const [data, setData] = useState<VisitPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 20,
    total: 0,
  });
  const [activePreset, setActivePreset] = useState<DatePresetKey | null>(DEFAULT_DATE_PRESET);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(() =>
    getPresetRange(DEFAULT_DATE_PRESET)
  );
  const [searchInput, setSearchInput] = useState("");
  const [cleanupModalOpen, setCleanupModalOpen] = useState(false);
  const [clearBeforeDate, setClearBeforeDate] = useState<Dayjs | null>(null);
  const [clearing, setClearing] = useState(false);
  const [filters, setFilters] = useState<VisitFilters>(() =>
    buildDateFilters(getPresetRange(DEFAULT_DATE_PRESET))
  );
  const { token } = useAdminAuth();
  const authFetch = useAuthFetch();
  const [messageApi, contextHolder] = message.useMessage();

  const fetchVisits = useCallback(async (
    page = 1,
    pageSize = 20,
    nextFilters: VisitFilters = {}
  ) => {
    if (!token) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        page_size: String(pageSize),
      });
      if (nextFilters.startDate) {
        params.set("start_date", nextFilters.startDate);
      }
      if (nextFilters.endDate) {
        params.set("end_date", nextFilters.endDate);
      }
      if (nextFilters.q) {
        params.set("q", nextFilters.q);
      }
      if (nextFilters.region) {
        params.set("region", nextFilters.region);
      }

      const response = await authFetch(`/api/admin/visits?${params.toString()}`);
      if (!response.ok) {
        throw new Error("获取访问统计失败");
      }

      const result: VisitPageData = await response.json();
      setData(result);
      setFilters(nextFilters);
      setPagination({
        current: result.pagination.page,
        pageSize: result.pagination.page_size,
        total: result.pagination.total,
      });
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "获取访问统计失败");
    } finally {
      setLoading(false);
    }
  }, [authFetch, messageApi, token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        void fetchVisits(1, 20, buildDateFilters(getPresetRange(DEFAULT_DATE_PRESET)));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [fetchVisits, token]);

  const handleTableChange = (paginationConfig: TablePaginationConfig) => {
    void fetchVisits(
      paginationConfig.current || 1,
      paginationConfig.pageSize || 20,
      filters
    );
  };

  const handlePresetChange = (preset: DatePresetKey) => {
    const nextRange = getPresetRange(preset);
    setActivePreset(preset);
    setDateRange(nextRange);

    const nextFilters: VisitFilters = {
      ...filters,
      ...buildDateFilters(nextRange),
    };
    void fetchVisits(1, pagination.pageSize, nextFilters);
  };

  const handleRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    const nextRange: [Dayjs, Dayjs] | null =
      dates && dates[0] && dates[1] ? [dates[0], dates[1]] : null;
    setDateRange(nextRange);
    setActivePreset(detectDatePreset(nextRange));

    const nextFilters: VisitFilters = {
      ...filters,
      ...buildDateFilters(nextRange),
    };
    void fetchVisits(1, pagination.pageSize, nextFilters);
  };

  const handleSearchSubmit = (value: string) => {
    const trimmed = value.trim();
    setSearchInput(value);

    const nextFilters: VisitFilters = {
      ...filters,
      q: trimmed || undefined,
    };
    void fetchVisits(1, pagination.pageSize, nextFilters);
  };

  const handleReset = () => {
    const defaultRange = getPresetRange(DEFAULT_DATE_PRESET);
    setActivePreset(DEFAULT_DATE_PRESET);
    setDateRange(defaultRange);
    setSearchInput("");
    void fetchVisits(1, pagination.pageSize, buildDateFilters(defaultRange));
  };

  const handleRegionSelect = (region: string) => {
    const nextRegion = filters.region === region ? undefined : region;
    void fetchVisits(1, pagination.pageSize, {
      ...filters,
      region: nextRegion,
    });
  };

  const clearVisits = async (payload: { mode: "all" } | { mode: "before_date"; before_date: string }) => {
    if (!token) return;

    setClearing(true);
    try {
      const response = await authFetch("/api/admin/visits", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.detail || "清理统计数据失败");
      }

      messageApi.success(result.message || "统计数据已清理");
      setClearBeforeDate(null);
      setCleanupModalOpen(false);
      void fetchVisits(1, pagination.pageSize, filters);
    } catch (error) {
      messageApi.error(error instanceof Error ? error.message : "清理统计数据失败");
    } finally {
      setClearing(false);
    }
  };

  const stats = data?.stats;

  return (
    <>
      {contextHolder}
      <Space orientation="vertical" size={12} style={{ width: "100%" }}>
        <div className="memoir-admin-page-header memoir-visits-header">
          <div className="memoir-visits-header-title">
            <Title level={4} style={{ margin: 0 }}>
              访问统计
            </Title>
            <Text type="secondary" style={{ fontSize: 12 }}>
              仅统计前台页面访问，不包含后台和接口请求
            </Text>
          </div>
          <Space size={8} wrap>
            <div className="memoir-visits-total-pill">
              <Text type="secondary" style={{ fontSize: 12 }}>
                全站累计
              </Text>
              <Text strong style={{ fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
                {formatCompactNumber(stats?.total_pv || 0)} PV
              </Text>
              <span style={{ color: "#d4d4d8" }}>/</span>
              <Text strong style={{ fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
                {formatCompactNumber(stats?.total_uv || 0)} UV
              </Text>
            </div>
            <Button
              icon={<DeleteOutlined />}
              onClick={() => setCleanupModalOpen(true)}
            >
              清理数据
            </Button>
          </Space>
        </div>

        <Card style={compactCardStyle} styles={{ body: { padding: "10px 12px" } }}>
          <div className="memoir-visits-toolbar">
            <div className="memoir-visits-toolbar-left">
              <div
                className="memoir-visits-date-presets"
                role="group"
                aria-label="快捷日期范围"
              >
                {DATE_PRESET_OPTIONS.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className={`memoir-visits-preset-btn${
                      activePreset === option.key ? " is-active" : ""
                    }`}
                    onClick={() => handlePresetChange(option.key)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <RangePicker
                value={dateRange}
                onChange={handleRangeChange}
                placeholder={["开始日期", "结束日期"]}
                disabledDate={(current) => Boolean(current && current > dayjs().endOf("day"))}
                className="memoir-visits-range-picker"
                allowClear
              />
            </div>

            <div className="memoir-visits-toolbar-right">
              {filters.region ? (
                <Tag
                  closable
                  onClose={() => handleRegionSelect(filters.region!)}
                  style={{
                    margin: 0,
                    height: 34,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    borderRadius: 6,
                    flexShrink: 0,
                  }}
                >
                  地区：{filters.region}
                </Tag>
              ) : null}
              <Input.Search
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                onSearch={handleSearchSubmit}
                allowClear
                enterButton
                placeholder="搜索标题、路径、IP、地区或来源"
                className="memoir-visits-search"
              />
              <Tooltip title="重置筛选">
                <Button
                  icon={<ReloadOutlined />}
                  onClick={handleReset}
                  aria-label="重置筛选"
                />
              </Tooltip>
            </div>
          </div>
        </Card>

        <Modal
          title="清理访问统计"
          open={cleanupModalOpen}
          onCancel={() => setCleanupModalOpen(false)}
          footer={null}
          width={460}
        >
          <Space orientation="vertical" size={16} style={{ width: "100%", marginTop: 8 }}>
            <div>
              <Text strong style={{ display: "block", marginBottom: 4 }}>
                按日期清理旧数据
              </Text>
              <Text type="secondary" style={{ display: "block", fontSize: 12, marginBottom: 10 }}>
                删除所选日期 00:00 之前的历史访问统计记录。
              </Text>
              <div style={{ display: "flex", gap: 8 }}>
                <DatePicker
                  placeholder="选择截止日期"
                  value={clearBeforeDate}
                  onChange={setClearBeforeDate}
                  disabledDate={(current) => Boolean(current && current > dayjs().endOf("day"))}
                  style={{ flex: 1 }}
                />
                <Popconfirm
                  title="确认清理旧统计？"
                  description="会删除所选日期 00:00 之前的访问统计数据。"
                  okText="清理"
                  cancelText="取消"
                  disabled={!clearBeforeDate}
                  onConfirm={() => {
                    if (!clearBeforeDate) return;
                    void clearVisits({
                      mode: "before_date",
                      before_date: clearBeforeDate.format("YYYY-MM-DD"),
                    });
                  }}
                >
                  <Button
                    icon={<DeleteOutlined />}
                    loading={clearing}
                    disabled={!clearBeforeDate}
                  >
                    清理旧数据
                  </Button>
                </Popconfirm>
              </div>
            </div>

            <Divider style={{ margin: 0 }} />

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: 12,
                borderRadius: 8,
                background: "#fef2f2",
                border: "1px solid #fecaca",
              }}
            >
              <div>
                <Text strong style={{ display: "block", color: "#991b1b" }}>
                  清空全部统计
                </Text>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  将永久删除所有访问记录，此操作不可撤销。
                </Text>
              </div>
              <Popconfirm
                title="确认清空全部统计？"
                description="这个操作会删除所有访问统计数据，不能撤销。"
                okText="清空"
                cancelText="取消"
                okButtonProps={{ danger: true }}
                onConfirm={() => void clearVisits({ mode: "all" })}
              >
                <Button danger icon={<DeleteOutlined />} loading={clearing}>
                  清空全部
                </Button>
              </Popconfirm>
            </div>
          </Space>
        </Modal>

        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} xl={6}>
            <StatTile
              title="范围 PV"
              value={stats?.range_pv || 0}
              icon={<EyeOutlined />}
              note="筛选条件内访问次数"
            />
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <StatTile
              title="范围 UV"
              value={stats?.range_uv || 0}
              icon={<TeamOutlined />}
              note="按 IP + UA 去重"
            />
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <StatTile
              title="今日 PV"
              value={stats?.today_pv || 0}
              icon={<BarChartOutlined />}
              note="服务端本地日期"
            />
          </Col>
          <Col xs={24} sm={12} xl={6}>
            <StatTile
              title="今日 UV"
              value={stats?.today_uv || 0}
              icon={<UserOutlined />}
              note="今日独立访客"
            />
          </Col>
        </Row>

        <Row gutter={[12, 12]}>
          <Col xs={24} xl={14}>
            <Card
              title="PV / UV 趋势"
              extra={
                <Space size={12}>
                  <Text type="secondary"><span style={{ color: "#111827" }}>■</span> PV</Text>
                  <Text type="secondary"><span style={{ color: "#94a3b8" }}>■</span> UV</Text>
                </Space>
              }
              loading={loading}
              style={compactCardStyle}
              styles={{ body: compactBodyStyle }}
            >
              <DailyTrendChart items={data?.daily_stats || []} />
            </Card>
          </Col>
          <Col xs={24} xl={10}>
            <Card
              title="页面访问排行"
              loading={loading}
              style={compactCardStyle}
              styles={{ body: compactBodyStyle }}
            >
              <PageRankChart items={data?.top_pages || []} />
            </Card>
          </Col>
        </Row>

        <Row gutter={[12, 12]}>
          <Col xs={24} xl={10}>
            <Card
              title="设备类型"
              loading={loading}
              style={fullHeightCardStyle}
              styles={{ body: fullHeightBodyStyle }}
            >
              <DevicePieChart items={data?.device_stats.devices || []} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={7}>
            <Card
              title="浏览器"
              loading={loading}
              style={fullHeightCardStyle}
              styles={{ body: fullHeightBodyStyle }}
            >
              <DistributionBars items={data?.device_stats.browsers || []} />
            </Card>
          </Col>
          <Col xs={24} md={12} xl={7}>
            <Card
              title="系统"
              loading={loading}
              style={fullHeightCardStyle}
              styles={{ body: fullHeightBodyStyle }}
            >
              <DistributionBars items={data?.device_stats.systems || []} />
            </Card>
          </Col>
        </Row>

        <Row gutter={[12, 12]}>
          <Col xs={24} xl={8}>
            <Card
              title="国家占比"
              loading={loading}
              style={fullHeightCardStyle}
              styles={{ body: fullHeightBodyStyle }}
            >
              <LocationPieChart
                items={data?.location_stats.countries || []}
                emptyText="暂无国家数据"
              />
            </Card>
          </Col>
          <Col xs={24} xl={8}>
            <Card
              title="省份占比"
              loading={loading}
              style={fullHeightCardStyle}
              styles={{ body: fullHeightBodyStyle }}
            >
              <LocationPieChart
                items={data?.location_stats.regions || []}
                emptyText="暂无省份数据"
                selectedName={filters.region}
                onSelect={handleRegionSelect}
              />
            </Card>
          </Col>
          <Col xs={24} xl={8}>
            <Card
              title="来源排行"
              loading={loading}
              style={fullHeightCardStyle}
              styles={{ body: fullHeightBodyStyle }}
            >
              <ReferrerRankChart items={data?.top_referrers || []} />
            </Card>
          </Col>
        </Row>

        <Card
          title="访问明细"
          style={compactCardStyle}
          styles={{ body: compactBodyStyle }}
        >
          <Table
            rowKey="id"
            loading={loading}
            dataSource={data?.recent_visits || []}
            scroll={{ x: 1260 }}
            pagination={{
              current: pagination.current,
              pageSize: pagination.pageSize,
              total: pagination.total,
              showSizeChanger: true,
            }}
            onChange={handleTableChange}
            columns={[
              {
                title: "路径",
                dataIndex: "path",
                key: "path",
                ellipsis: true,
                render: (path: string) => (
                  <Tooltip title={path}>
                    <Typography.Link href={path} target="_blank" rel="noreferrer">
                      <Text code>{path}</Text>
                    </Typography.Link>
                  </Tooltip>
                ),
              },
              {
                title: "IP",
                dataIndex: "ip_address",
                key: "ip_address",
                width: 160,
              },
              {
                title: "地区",
                key: "location",
                width: 180,
                render: (_: unknown, record: VisitItem) => {
                  const location = [
                    record.country_name,
                    record.region_name,
                    record.city_name,
                  ].filter(Boolean).join(" / ");

                  return location || "未知";
                },
              },
              {
                title: "设备",
                key: "device",
                width: 170,
                render: (_: unknown, record: VisitItem) => (
                  <Space size={4} orientation="vertical">
                    <Text>{deviceTypeLabels[record.device_type] || record.device_type}</Text>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {record.browser} / {record.os}
                    </Text>
                  </Space>
                ),
              },
              {
                title: "来源",
                dataIndex: "referrer",
                key: "referrer",
                width: 220,
                ellipsis: true,
                render: (referrer: string | null) =>
                  referrer ? (
                    <Tooltip title={referrer}>{referrer}</Tooltip>
                  ) : (
                    "-"
                  ),
              },
              {
                title: "User-Agent",
                dataIndex: "user_agent",
                key: "user_agent",
                width: 260,
                ellipsis: true,
                render: (userAgent: string | null) =>
                  userAgent ? (
                    <Tooltip title={userAgent}>{userAgent}</Tooltip>
                  ) : (
                    "-"
                  ),
              },
              {
                title: "访问时间",
                dataIndex: "visited_at",
                key: "visited_at",
                width: 180,
                render: (date: string) => new Date(date).toLocaleString("zh-CN"),
              },
            ]}
          />
        </Card>
      </Space>
    </>
  );
}
