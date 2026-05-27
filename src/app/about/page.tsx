import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Container,
  Prompt,
  Cmd,
  Cursor,
  Divider,
  Title,
  ActionLink,
  MutedText,
  StatusLine,
  TreeItem,
  Avatar,
} from "@/components/ui";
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
    { label: "name", value: "时雨" },
    { label: "role", value: "在读研究生·江苏" },
    { label: "status", value: "实习·上海（字节跳动）" },
    { label: "city", value: "来自·临沂" },
    { label: "stack", value: "TS / Python / C#" },
  ];
}

function buildContacts(email: string): InfoItem[] {
  return [
    {
      label: "mail",
      value: (
        <ActionLink href={`mailto:${email}`} variant="primary">
          {email}
        </ActionLink>
      ),
    },
    { label: "wechat", value: WECHAT_ID },
    { label: "qq", value: QQ_ID },
  ];
}

const PROGRAM_INFO: InfoItem[] = [
  { label: "program", value: "Memoir" },
  { label: "author", value: "时雨" },
];

const SOCIALS = [
  {
    name: "github",
    href: "https://github.com/DrizzleTime",
    hint: "@DrizzleTime",
  },
];

function InfoList({ items }: { items: InfoItem[] }) {
  return (
    <div className="space-y-2">
      {items.map((item, index) => (
        <TreeItem key={item.label} isLast={index === items.length - 1}>
          <div className="flex flex-wrap gap-x-2">
            <span className="text-violet-600">{item.label}:</span>
            <span className="text-neutral-700 break-words">{item.value}</span>
          </div>
        </TreeItem>
      ))}
    </div>
  );
}

function SocialList() {
  return (
    <div className="space-y-3">
      {SOCIALS.map((item, index) => (
        <TreeItem key={item.name} isLast={index === SOCIALS.length - 1}>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <ActionLink
              href={item.href}
              variant="primary"
              target="_blank"
              rel="noopener noreferrer"
            >
              {item.name}
            </ActionLink>
            <MutedText as="span" className="text-sm">
              {item.hint}
            </MutedText>
          </div>
        </TreeItem>
      ))}
    </div>
  );
}

const SIGNATURE = [
  "写代码，也写文字。",
  "保持好奇。",
].join("\n");

export default async function AboutPage() {
  ensureInstalled();
  const siteConfig = await getSiteConfig();
  const email = siteConfig.contactEmail;
  const info = buildInfo();
  const contacts = buildContacts(email);

  return (
    <Container>
      <div className="mb-6">
        <ActionLink href="/" variant="subtle">
          <Cmd>cd ..</Cmd>
        </ActionLink>
      </div>

      <header className="mb-6 sm:mb-8">
        <Title className="mb-1">
          <Prompt>About</Prompt>
          <Cursor />
        </Title>
        <MutedText className="pl-4 sm:pl-6 text-base sm:text-lg">自我介绍</MutedText>
      </header>

      <StatusLine className="mb-4 sm:mb-6">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          ABOUT
        </span>
        <span className="hidden sm:inline">|</span>
        <span>来自临沂</span>
        <span className="hidden sm:inline">|</span>
        <span>研究生 · 实习</span>
        <span className="hidden sm:inline">|</span>
        <span>微信 · QQ 可联系</span>
      </StatusLine>

      <div className="mb-3">
        <Cmd>whoami</Cmd>
      </div>

      <div className="flex items-start gap-4">
        <Avatar email={email} name="时雨" size={56} />
        <div className="space-y-2 min-w-0">
          <InfoList items={info} />
        </div>
      </div>

      <Divider />

      <div className="mb-3">
        <Cmd>cat ./contact.txt</Cmd>
      </div>

      <InfoList items={contacts} />

      <Divider />

      <div className="mb-3">
        <Cmd>cat ./program.txt</Cmd>
      </div>

      <InfoList items={PROGRAM_INFO} />

      <Divider />

      <div className="mb-3">
        <Cmd>ls ./social</Cmd>
      </div>

      <SocialList />

      <Divider />

      <div className="mb-3">
        <Cmd>cat ./signature.txt</Cmd>
      </div>
      <MutedText as="div" className="text-base whitespace-pre-wrap">
        {SIGNATURE}
      </MutedText>

      <div className="mt-8">
        <Cursor text="Ready" />
      </div>
    </Container>
  );
}
