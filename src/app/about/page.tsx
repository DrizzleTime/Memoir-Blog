import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Avatar, Container, SectionTitle } from "@/components/ui";
import { getSiteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "关于时雨",
  description: "时雨的个人介绍。江苏大学计算机技术硕士在读，关注后端开发、AI 基础设施与开源，维护私有云存储项目 Foxel。",
  alternates: {
    canonical: "/about",
  },
};

type InfoItem = {
  label: string;
  value: ReactNode;
};

type TimelineItem = {
  name: string;
  role: string;
  start: string;
  end?: string;
};

const GITHUB_URL = "https://github.com/DrizzleTime";
const TEXT_LINK = "text-[var(--accent)] underline decoration-[var(--border-strong)] underline-offset-4 hover:decoration-current";

const EXPERIENCE: TimelineItem[] = [
  {
    name: "字节跳动",
    role: "Data-AML-Engine · 平台后端研发实习",
    start: "2026-04",
    end: "2026-09",
  },
  {
    name: "面壁智能",
    role: "基础模型中心 · 后端研发实习",
    start: "2025-10",
    end: "2026-04",
  },
];

const EDUCATION: TimelineItem[] = [
  {
    name: "江苏大学",
    role: "计算机技术 · 硕士",
    start: "2024",
  },
  {
    name: "山东科技大学",
    role: "网络工程 · 本科",
    start: "2020",
    end: "2024",
  },
];

const FOXEL_FEATURES = [
  {
    title: "多存储接入",
    description: "用统一的虚拟文件系统接入本地磁盘、对象存储和网盘，并通过 S3 和 WebDAV 协议访问。",
  },
  {
    title: "异步文件任务",
    description: "用异步队列和定时调度处理文件索引、备份和离线下载，并回传任务进度。",
  },
  {
    title: "文件检索与问答",
    description: "索引文本和图片内容，通过 RAG 支持语义检索和跨文件问答。",
  },
  {
    title: "Agent 与 MCP",
    description: "通过 MCP 提供搜索、读取和写入等文件工具，Agent 发起的写操作默认需要确认。",
  },
];

function InfoCard({ title, items }: { title: string; items: InfoItem[] }) {
  return (
    <section className="glass-panel min-w-0 rounded-2xl p-5 sm:p-6">
      <SectionTitle className="mb-4 text-lg">{title}</SectionTitle>
      <dl className="divide-y divide-[var(--border)] text-sm leading-relaxed">
        {items.map(({ label, value }) => (
          <div key={label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="text-[var(--text-secondary)]">{label}</dt>
            <dd className="wrap-anywhere text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Timeline({ title, items }: { title: string; items: TimelineItem[] }) {
  return (
    <section>
      <SectionTitle>{title}</SectionTitle>
      <ol className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {items.map(({ name, role, start, end }) => (
          <li key={name} className="py-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h3 className="text-base font-semibold">{name}</h3>
              <p className="whitespace-nowrap font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                <time dateTime={start}>{start.replace("-", ".")}</time>
                {" – "}
                {end ? <time dateTime={end}>{end.replace("-", ".")}</time> : "至今"}
              </p>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{role}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default async function AboutPage() {
  const { contactEmail } = await getSiteConfig();
  const contacts: InfoItem[] = [
    { label: "邮箱", value: <a href={`mailto:${contactEmail}`} className={TEXT_LINK}>{contactEmail}</a> },
    { label: "微信", value: <span className="font-mono">drizzle2001</span> },
    { label: "QQ", value: <span className="font-mono">396823203</span> },
  ];

  return (
    <Container className="space-y-9 sm:space-y-11">
      <header className="glass-panel flex flex-col items-start gap-5 rounded-2xl p-5 sm:flex-row sm:gap-6 sm:p-7">
        <Avatar email={contactEmail} name="时雨" size={80} />
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-4xl font-semibold tracking-tight">时雨</h1>
          <p className="mt-2 text-sm font-medium text-[var(--text-secondary)]">
            来自山东临沂 · 江苏大学计算机技术硕士在读
          </p>
          <p className="mt-4 max-w-prose text-sm leading-relaxed text-[var(--text-secondary)]">
            这里记录我的技术实践、生活随笔和旅途影像。
          </p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a href={GITHUB_URL} className={TEXT_LINK}>GitHub <span aria-hidden="true">↗</span></a>
            <Link href="/now" className={TEXT_LINK}>最近动态</Link>
            <Link href="/albums" className={TEXT_LINK}>相册</Link>
          </div>
        </div>
      </header>

      <section>
        <SectionTitle>开源项目</SectionTitle>
        <article className="glass-panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h3 className="font-serif text-2xl font-semibold tracking-tight">Foxel 私有云</h3>
            <a href={`${GITHUB_URL}/Foxel`} className={`${TEXT_LINK} text-sm`}>
              查看 Foxel 源码 <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p className="mt-2 font-mono text-xs text-[var(--text-secondary)]">
            Python / FastAPI · <time dateTime="2025-06">2025.06</time> 至今
          </p>
          <p className="mt-4 text-sm leading-relaxed text-[var(--text-secondary)]">
            我独立开发的私有云存储系统，把分散在不同存储服务里的文件放到同一个界面管理，也可以按内容搜索文件、对多份文档提问。
          </p>
          <dl className="mt-5 grid gap-x-6 gap-y-4 border-t border-[var(--border)] pt-5 sm:grid-cols-2">
            {FOXEL_FEATURES.map(({ title, description }) => (
              <div key={title}>
                <dt className="text-sm font-semibold">{title}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">{description}</dd>
              </div>
            ))}
          </dl>
        </article>
      </section>

      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        <Timeline title="实习经历" items={EXPERIENCE} />
        <Timeline title="教育经历" items={EDUCATION} />
      </div>

      <div className="grid items-start gap-5 sm:grid-cols-2">
        <InfoCard title="联系方式" items={contacts} />
        <InfoCard
          title="关于本站"
          items={[
            {
              label: "博客程序",
              value: <a href={`${GITHUB_URL}/Memoir`} className={TEXT_LINK}>Memoir <span aria-hidden="true">↗</span></a>,
            },
            { label: "作者", value: "时雨" },
          ]}
        />
      </div>
    </Container>
  );
}
