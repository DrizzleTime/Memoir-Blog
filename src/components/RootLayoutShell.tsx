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
  const isInstallPage = pathname === "/install";
  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");

  useEffect(() => {
    if (isAdminPage || isInstallPage) {
      document.documentElement.classList.remove("dark");
    } else {
      applyStoredSiteTheme();
    }
  }, [isAdminPage, isInstallPage]);

  return (
    <>
      <Suspense fallback={null}>
        <TopLoadingBar />
      </Suspense>
      <Suspense fallback={null}>
        <VisitTracker />
      </Suspense>
      {isInstallPage || isAdminPage ? (
        children
      ) : (
        <div className="mx-auto flex min-h-screen max-w-[1220px] flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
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
                  友链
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
