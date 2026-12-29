"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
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

import type { VisitPageData, VisitItem } from "@/components/admin/visits/types";
import {
  DailyTrendChart,
  DevicePieChart,
  DistributionBars,
  LocationPieChart,
  PageRankChart,
  ReferrerRankChart,
  StatTile,
  compactCardStyle,
  compactBodyStyle,
  fullHeightCardStyle,
  fullHeightBodyStyle,
  deviceTypeLabels,
  formatCompactNumber,
} from "@/components/admin/visits/VisitCharts";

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

export default function AdminVisitsPage() {
  const [data, setData] = useState<VisitPageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [paging, setPaging] = useState(false);
  const fetchId = useRef(0);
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
    nextFilters: VisitFilters = {},
    recordsOnly = false
  ) => {
    if (!token) return;

    const id = ++fetchId.current;
    setLoading(!recordsOnly);
    setPaging(recordsOnly);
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

      const path = recordsOnly ? "/api/admin/visits/records" : "/api/admin/visits";
      const response = await authFetch(`${path}?${params.toString()}`);
      if (!response.ok) {
        throw new Error("获取访问统计失败");
      }

      const result: VisitPageData = await response.json();
      if (fetchId.current !== id) return;
      setData((previous) => recordsOnly && previous ? { ...previous, ...result } : result);
      setFilters(nextFilters);
      setPagination({
        current: result.pagination.page,
        pageSize: result.pagination.page_size,
        total: result.pagination.total,
      });
    } catch (error) {
      if (fetchId.current === id) messageApi.error(error instanceof Error ? error.message : "获取访问统计失败");
    } finally {
      if (fetchId.current === id) {
        setPaging(false);
        setLoading(false);
      }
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
      filters,
      true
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
            loading={loading || paging}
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
