"use client";

import { Card, Table } from "antd";
import type { TableColumnsType } from "antd";
import Link from "next/link";

interface RecentTableCardProps<T extends object> {
  title: string;
  viewAllHref: string;
  dataSource: T[];
  columns: TableColumnsType<T>;
  rowKey: string;
}

export function RecentTableCard<T extends object>({
  title,
  viewAllHref,
  dataSource,
  columns,
  rowKey,
}: RecentTableCardProps<T>) {
  return (
    <Card
      title={title}
      extra={
        <Link
          href={viewAllHref}
          style={{ fontSize: 12, color: "#71717a", fontWeight: 400 }}
        >
          查看全部 →
        </Link>
      }
      styles={{ body: { padding: "0 12px 4px" } }}
      style={{ borderRadius: 10 }}
    >
      <Table
        dataSource={dataSource}
        columns={columns}
        rowKey={rowKey}
        pagination={false}
        size="small"
        scroll={{ x: 500 }}
      />
    </Card>
  );
}
