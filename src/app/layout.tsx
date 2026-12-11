import type { Metadata, Viewport } from "next";
import "./globals.css";
import { RootLayoutShell } from "@/components/RootLayoutShell";
import { getMetadataBase, getSiteConfig } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [siteConfig, metadataBase] = await Promise.all([
    getSiteConfig(),
    getMetadataBase(),
  ]);

  return {
    metadataBase,
    title: {
      default: siteConfig.title,
      template: `%s | ${siteConfig.name}`,
    },
    description: siteConfig.description,
    keywords: ["博客", "技术", "生活", "云烟成雨"],
    authors: [{ name: siteConfig.name }],
    creator: siteConfig.name,
    openGraph: {
      type: "website",
      locale: "zh_CN",
      siteName: siteConfig.name,
      title: siteConfig.title,
      description: siteConfig.description,
    },
    twitter: {
      card: "summary_large_image",
      title: siteConfig.title,
      description: siteConfig.description,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    alternates: {
      types: {
        "application/atom+xml": "/feed",
      },
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

const THEME_INIT_SCRIPT = `(function(){try{var p=window.location.pathname;if(p==='/admin'||p.indexOf('/admin/')===0){document.documentElement.classList.remove('dark');return;}var t=localStorage.getItem('memoir-theme');var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteConfig = await getSiteConfig();

  return (
    <html lang="zh-CN" className="overflow-x-clip" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)] overflow-x-clip">
        <RootLayoutShell
          siteName={siteConfig.name}
          siteTagline={siteConfig.tagline}
        >
          {children}
        </RootLayoutShell>
      </body>
    </html>
  );
}
