import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Avatar, Container } from "@/components/ui";
import { getSiteConfig } from "@/lib/site";
import { ensureInstalled } from "@/lib/install-guard";

export async function generateMetadata(): Promise<Metadata> {
  ensureInstalled();
  const siteConfig = await getSiteConfig();

  return {
    title: "About",
    description: `关于 ${siteConfig.name} 的介绍和联系方式。`,
    alternates: {
      canonical: "/about",
    },
  };
}

type InfoItem = {
  label: string;
  value: ReactNode;
};

const WECHAT_ID = "drizzle2001";
const QQ_ID = "396823203";

function buildInfo(): InfoItem[] {
  return [
    { label: "昵称", value: "时雨" },
    { label: "身份", value: "在读研究生 · 江苏" },
    { label: "近况", value: "秋招 · 已结束" },
    { label: "家乡", value: "山东 · 临沂" },
    { label: "技术栈", value: "TypeScript / Python / C#" },
  ];
}

function buildContacts(email: string): InfoItem[] {
  return [
    {
      label: "邮箱",
      value: (
        <a
          href={`mailto:${email}`}
          className="font-mono text-[var(--accent)] underline-offset-4 hover:underline"
        >
          {email}
        </a>
      ),
    },
    { label: "微信", value: <span className="font-mono">{WECHAT_ID}</span> },
    { label: "QQ", value: <span className="font-mono">{QQ_ID}</span> },
  ];
}

const PROGRAM_INFO: InfoItem[] = [
  { label: "博客程序", value: "Memoir" },
  { label: "作者", value: "时雨" },
];

const SOCIALS = [
  {
    name: "GitHub",
    href: "https://github.com/DrizzleTime",
    hint: "@DrizzleTime",
  },
];

function InfoCard({ title, items }: { title: string; items: InfoItem[] }) {
  return (
    <section className="glass-panel rounded-2xl p-6">
      <h2 className="mb-4 font-serif text-lg font-semibold text-[var(--text-primary)]">
        {title}
      </h2>
      <dl className="divide-y divide-[var(--border)]">
        {items.map((item) => (
          <div
            key={item.label}
            className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
          >
            <dt className="shrink-0 text-sm text-[var(--text-muted)]">
              {item.label}
            </dt>
            <dd className="text-sm text-[var(--text-primary)] sm:text-right break-words">
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default async function AboutPage() {
  ensureInstalled();
  const siteConfig = await getSiteConfig();
  const email = siteConfig.contactEmail;
  const info = buildInfo();
  const contacts = buildContacts(email);

  return (
    <Container className="max-w-3xl">
      {/* Profile Banner */}
      <section className="glass-panel mb-8 flex flex-col items-start gap-5 rounded-2xl p-6 sm:flex-row sm:items-center">
        <Avatar email={email} name="时雨" size={72} />
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-2xl font-semibold text-[var(--text-primary)]">
            时雨
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
            来自临沂，目前在江苏读研。在这里记录技术思考、生活随笔与旅途影像。
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {SOCIALS.map((item) => (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--accent)]"
              >
                <span>{item.name}</span>
                <span className="font-mono text-[var(--text-muted)]">{item.hint}</span>
                <span aria-hidden="true">↗</span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <InfoCard title="个人资料" items={info} />
        <div className="space-y-6">
          <InfoCard title="联系方式" items={contacts} />
          <InfoCard title="关于本站" items={PROGRAM_INFO} />
        </div>
      </div>
    </Container>
  );
}
