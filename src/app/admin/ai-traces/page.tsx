"use client";

import { useEffect, useState } from "react";
import { ReloadOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Flex, Select, Table, Tag } from "antd";
import type { TableColumnsType } from "antd";
import type { AiTrace } from "@/generated/prisma/browser";
import type { AiTraceFeature } from "@/generated/prisma/enums";
import { useAdminAuth, useAuthFetch } from "@/lib/admin-auth";
import { formatDateTimeCN } from "@/lib/date";

type TraceRow = Omit<AiTrace, "createdAt"> & { createdAt: string };
type TracePage = { items: TraceRow[]; total: number };
type TraceStatus = "success" | "failure";

const featureLabels: Record<AiTraceFeature, string> = {
  ARTICLE_SUMMARY: "文章摘要",
  COMMENT_MODERATION: "评论审核",
};

const columns: TableColumnsType<TraceRow> = [
  { title: "调用时间", dataIndex: "createdAt", width: 170, render: formatDateTimeCN },
  {
    title: "功能",
    width: 120,
    render: (_, row) => row.commentId === null
      ? featureLabels[row.feature]
      : `${featureLabels[row.feature]} #${row.commentId}`,
  },
  { title: "模型", dataIndex: "model", width: 180, ellipsis: true },
  {
    title: "状态",
    dataIndex: "succeeded",
    width: 80,
    render: (succeeded: boolean) => succeeded ? <Tag color="success">成功</Tag> : <Tag color="error">失败</Tag>,
  },
  { title: "耗时", dataIndex: "durationMs", width: 100, render: (ms: number) => `${ms.toLocaleString()} ms` },
  { title: "输入 Token", dataIndex: "inputTokens", width: 100, render: renderCount },
  { title: "输出 Token", dataIndex: "outputTokens", width: 100, render: renderCount },
  { title: "HTTP", dataIndex: "httpStatus", width: 70, render: renderCount },
  { title: "失败原因", dataIndex: "error", render: (error: string | null) => error ?? "—" },
];

function renderCount(value: number | null) {
  return value?.toLocaleString() ?? "—";
}

export default function AiTracesPage() {
  const { token } = useAdminAuth();
  const authFetch = useAuthFetch();
  const [feature, setFeature] = useState<AiTraceFeature>();
  const [status, setStatus] = useState<TraceStatus>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [refresh, setRefresh] = useState(0);
  const [data, setData] = useState<TracePage>({ items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();

    async function loadTraces() {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (feature) params.set("feature", feature);
      if (status) params.set("status", status);

      setLoading(true);
      setError(undefined);
      try {
        const response = await authFetch(`/api/admin/ai-traces?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error("获取 AI 调用记录失败，请重试");
        const result: TracePage = await response.json();
        if (!controller.signal.aborted) setData(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : "获取 AI 调用记录失败");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    queueMicrotask(() => {
      if (!controller.signal.aborted) void loadTraces();
    });
    return () => controller.abort();
  }, [authFetch, feature, page, pageSize, refresh, status, token]);

  return (
    <Card title="AI 调用记录">
      <Flex gap={8} wrap="wrap" style={{ marginBottom: 16 }}>
        <Select<AiTraceFeature>
          aria-label="按功能筛选"
          placeholder="全部功能"
          allowClear
          value={feature}
          options={Object.entries(featureLabels).map(([value, label]) => ({ value, label }))}
          onChange={(value) => { setFeature(value); setPage(1); }}
          style={{ width: 140 }}
        />
        <Select<TraceStatus>
          aria-label="按状态筛选"
          placeholder="全部状态"
          allowClear
          value={status}
          options={[{ value: "success", label: "成功" }, { value: "failure", label: "失败" }]}
          onChange={(value) => { setStatus(value); setPage(1); }}
          style={{ width: 120 }}
        />
        <Button icon={<ReloadOutlined />} onClick={() => { setPage(1); setRefresh(refresh + 1); }}>
          刷新
        </Button>
      </Flex>
      {error ? <Alert type="error" showIcon title={error} /> : (
        <Table<TraceRow>
          columns={columns}
          dataSource={data.items}
          rowKey="id"
          loading={loading}
          locale={{ emptyText: "暂无调用记录" }}
          scroll={{ x: 1120 }}
          pagination={{
            current: page,
            pageSize,
            total: data.total,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (nextPage, nextSize) => {
              setPage(nextSize === pageSize ? nextPage : 1);
              setPageSize(nextSize);
            },
          }}
        />
      )}
    </Card>
  );
}
