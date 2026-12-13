"use client";

import { Suspense, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PageFooter, PageMain, PageTransition, TopLoadingBar } from "@/components/ui";
import { SiteSidebar } from "@/components/SiteSidebar";
import { CustomScrollArea } from "@/components/CustomScrollArea";
import { applyStoredSiteTheme } from "@/components/ThemeToggle";
import { VisitTracker } from "@/components/VisitTracker";

interface RootLayoutShellProps {
  children: ReactNode;
  siteName: string;
  siteTagline?: string;
}

export function RootLayoutShell({
  children,
  siteName,
  siteTagline,
}: RootLayoutShellProps) {
  const pathname = usePathname();
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    if (isAdminPage) {
      document.documentElement.classList.remove("dark");
    } else {
      applyStoredSiteTheme();
    }
  }, [isAdminPage]);

  return (
    <>
      <Suspense fallback={null}>
        <TopLoadingBar />
      </Suspense>
      <Suspense fallback={null}>
        <VisitTracker />
      </Suspense>
      {isAdminPage ? (
        children
      ) : (
        <div className="flex min-h-screen w-full flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
          <SiteSidebar siteName={siteName} siteTagline={siteTagline} />
          <CustomScrollArea>
            <PageMain>
              <Suspense fallback={children}>
                <PageTransition>{children}</PageTransition>
              </Suspense>
            </PageMain>
            <PageFooter>
              <div className="text-[var(--text-muted)]">
                © {new Date().getFullYear()} {siteName}
              </div>
              <div className="flex items-center gap-5">
                <Link
                  href="/feed"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  RSS
                </Link>
                <Link
                  href="/links"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  友邻
                </Link>
                <Link
                  href="/about"
                  className="transition-colors hover:text-[var(--accent)]"
                >
                  关于
                </Link>
              </div>
            </PageFooter>
          </CustomScrollArea>
        </div>
      )}
    </>
  );
}
