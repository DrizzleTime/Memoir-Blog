"use client";

import React, { useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import {
  ConfigProvider,
  Layout,
  Menu,
  Button,
  Dropdown,
  Avatar,
  Drawer,
  Grid,
  Tooltip,
  theme,
} from "antd";
import type { MenuProps, ThemeConfig } from "antd";
import {
  DashboardOutlined,
  FileTextOutlined,
  AppstoreOutlined,
  CommentOutlined,
  UserOutlined,
  SettingOutlined,
  FolderOutlined,
  PictureOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  LinkOutlined,
  MessageOutlined,
  HomeOutlined,
  DatabaseOutlined,
  BarChartOutlined,
  RobotOutlined,
  GithubOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import zhCN from "antd/locale/zh_CN";
import { AdminAuthProvider, useAdminAuth } from "@/lib/admin-auth";

const { Header, Sider, Content } = Layout;
const { useBreakpoint } = Grid;

type AdminRouteItem = {
  key: string;
  icon: React.ReactNode;
  label: string;
  group: string;
};

const routeItems: AdminRouteItem[] = [
  { key: "/admin", icon: <DashboardOutlined />, label: "仪表盘", group: "概览" },
  { key: "/admin/visits", icon: <BarChartOutlined />, label: "访问统计", group: "概览" },
  { key: "/admin/ai-traces", icon: <RobotOutlined />, label: "AI Trace", group: "概览" },
  { key: "/admin/articles", icon: <FileTextOutlined />, label: "文章管理", group: "内容" },
  { key: "/admin/memos", icon: <MessageOutlined />, label: "动态管理", group: "内容" },
  { key: "/admin/categories", icon: <AppstoreOutlined />, label: "分类管理", group: "内容" },
  { key: "/admin/links", icon: <LinkOutlined />, label: "链接管理", group: "内容" },
  { key: "/admin/comments", icon: <CommentOutlined />, label: "评论管理", group: "互动" },
  { key: "/admin/albums", icon: <PictureOutlined />, label: "相册管理", group: "资源" },
  { key: "/admin/files", icon: <FolderOutlined />, label: "文件管理", group: "资源" },
  { key: "/admin/users", icon: <UserOutlined />, label: "用户管理", group: "系统" },
  { key: "/admin/settings", icon: <SettingOutlined />, label: "系统配置", group: "系统" },
  { key: "/admin/backup", icon: <DatabaseOutlined />, label: "备份恢复", group: "系统" },
];

const routeGroups = ["概览", "内容", "互动", "资源", "系统"] as const;

const menuItems: MenuProps["items"] = routeGroups.map((group) => ({
  type: "group" as const,
  key: `group-${group}`,
  label: group,
  children: routeItems
    .filter((item) => item.group === group)
    .map((item) => ({ key: item.key, icon: item.icon, label: item.label })),
}));

const ADMIN_THEME: ThemeConfig = {
  token: {
    colorPrimary: "#18181b",
    colorBgLayout: "#f7f7f8",
    colorBgContainer: "#ffffff",
    colorBorder: "#e4e4e7",
    colorBorderSecondary: "#ebebee",
    colorText: "#18181b",
    colorTextSecondary: "#52525b",
    colorTextTertiary: "#71717a",
    borderRadius: 6,
    borderRadiusLG: 10,
    borderRadiusSM: 4,
    fontSize: 13,
    controlHeight: 34,
    fontFamily:
      "system-ui, -apple-system, \"Segoe UI\", \"Helvetica Neue\", Arial, \"Noto Sans\", \"PingFang SC\", \"Hiragino Sans GB\", \"Microsoft YaHei\", sans-serif",
    boxShadow: "0 1px 2px rgba(0, 0, 0, 0.04)",
    boxShadowSecondary: "0 4px 14px rgba(0, 0, 0, 0.07)",
    boxShadowTertiary: "0 2px 8px rgba(0, 0, 0, 0.05)",
  },
  components: {
    Layout: {
      headerBg: "#ffffff",
      siderBg: "#ffffff",
    },
    Card: {
      headerHeight: 44,
      headerFontSize: 14,
      paddingLG: 16,
    },
    Table: {
      cellPaddingBlock: 9,
      cellPaddingInline: 12,
      cellPaddingBlockSM: 8,
      cellPaddingInlineSM: 10,
      headerBg: "#fafafa",
      headerColor: "#52525b",
      borderColor: "#f0f0f2",
    },
    Menu: {
      itemBorderRadius: 7,
      subMenuItemBorderRadius: 7,
      itemHeight: 36,
      itemMarginBlock: 2,
      itemMarginInline: 8,
      itemHoverBg: "#f4f4f5",
      itemActiveBg: "#e4e4e7",
      itemSelectedBg: "#f0f0f2",
      itemSelectedColor: "#18181b",
      groupTitleColor: "#8a8a93",
      groupTitleFontSize: 11,
    },
    Button: {
      controlHeight: 34,
      borderRadius: 7,
      primaryShadow: "none",
      defaultShadow: "none",
    },
    Tag: {
      borderRadiusSM: 5,
    },
  },
};

function getPageTitle(pathname: string): string {
  if (pathname === "/admin/articles/create") return "新建文章";
  if (/^\/admin\/articles\/\d+$/.test(pathname)) return "编辑文章";
  const exact = routeItems.find((item) => item.key === pathname);
  if (exact) return exact.label;
  const prefix = routeItems
    .filter((item) => item.key !== "/admin")
    .find((item) => pathname.startsWith(item.key));
  return prefix ? prefix.label : "仪表盘";
}

function AdminLayoutContent({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isLoading, token } = useAdminAuth();
  const screens = useBreakpoint();
  const isMobile = Boolean(screens.xs || (screens.sm && !screens.md));
  const {
    token: { colorBgLayout, colorBorderSecondary, colorTextHeading },
  } = theme.useToken();

  const selectedKey = useMemo(() => {
    const exactMatch = routeItems.find((item) => item.key === pathname);
    if (exactMatch) return exactMatch.key;

    const match = routeItems
      .filter((item) => item.key !== "/admin")
      .find((item) => pathname.startsWith(item.key));

    return match ? match.key : "/admin";
  }, [pathname]);

  const currentPageTitle = useMemo(() => getPageTitle(pathname), [pathname]);

  const userMenuItems: MenuProps["items"] = useMemo(
    () => [
      {
        key: "logout",
        icon: <LogoutOutlined />,
        label: "退出登录",
        onClick: logout,
      },
    ],
    [logout]
  );

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  if (isLoading || !token) {
    return null;
  }

  const handleMenuClick: MenuProps["onClick"] = (e) => {
    router.push(e.key);
    setMobileMenuOpen(false);
  };

  return (
    <Layout style={{ minHeight: "100dvh" }}>
      {!isMobile && (
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          theme="light"
          width={204}
          collapsedWidth={64}
          className="memoir-admin-sider"
          style={{
            borderRight: `1px solid ${colorBorderSecondary}`,
            display: "flex",
            flexDirection: "column",
            background: "#ffffff",
          }}
        >
          <div
            className="memoir-admin-logo"
            style={{
              height: 52,
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "flex-start",
              paddingInline: collapsed ? 0 : 18,
              borderBottom: `1px solid ${colorBorderSecondary}`,
            }}
          >
            <h1
              style={{
                margin: 0,
                fontSize: collapsed ? 15 : 16,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: colorTextHeading,
                whiteSpace: "nowrap",
              }}
            >
              {collapsed ? "M" : "Memoir"}
            </h1>
          </div>
          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            items={menuItems}
            onClick={handleMenuClick}
            className="memoir-admin-menu"
            style={{ borderRight: 0, flex: 1, overflowY: "auto", paddingBlock: 6 }}
          />
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              padding: "8px 12px",
              borderTop: `1px solid ${colorBorderSecondary}`,
            }}
          >
            <Tooltip title="GitHub" placement={collapsed ? "right" : "top"}>
              <Button
                type="text"
                icon={<GithubOutlined />}
                href="https://github.com/DrizzleTime/Memoir"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                style={{ width: 34, height: 34 }}
              />
            </Tooltip>
          </div>
        </Sider>
      )}
      <Layout
        style={{ background: colorBgLayout, height: "100dvh", overflow: "hidden" }}
      >
        <Header
          className="memoir-admin-header"
          style={{
            height: 52,
            lineHeight: "52px",
            padding: isMobile ? "0 12px" : "0 20px",
            background: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: `1px solid ${colorBorderSecondary}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Button
              type="text"
              icon={
                isMobile
                  ? <MenuUnfoldOutlined />
                  : collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />
              }
              onClick={() => {
                if (isMobile) {
                  setMobileMenuOpen(true);
                  return;
                }
                setCollapsed(!collapsed);
              }}
              style={{ fontSize: 15, width: 34, height: 34 }}
            />
            <span
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: colorTextHeading,
              }}
            >
              {currentPageTitle}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            {pathname !== "/admin/articles/create" && (
              <Button
                type="primary"
                size="small"
                icon={<PlusOutlined />}
                onClick={() => router.push("/admin/articles/create")}
                style={{ height: 30, paddingInline: isMobile ? 8 : 12, fontSize: 12 }}
              >
                {!isMobile && "写文章"}
              </Button>
            )}
            <Button
              type="text"
              size="small"
              icon={<HomeOutlined />}
              onClick={() => window.open("/", "_blank", "noopener,noreferrer")}
              style={{ height: 30, paddingInline: isMobile ? 6 : 10, fontSize: 13 }}
            >
              {!isMobile && "前台"}
            </Button>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <div
                style={{
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "2px 6px",
                  borderRadius: 6,
                  maxWidth: isMobile ? 36 : 160,
                }}
              >
                <Avatar
                  size={24}
                  icon={<UserOutlined />}
                  src={user?.avatar}
                />
                {!isMobile && (
                  <span style={{ fontSize: 13, color: "#3f3f46" }}>
                    {user?.nickname || user?.username}
                  </span>
                )}
              </div>
            </Dropdown>
          </div>
        </Header>
        <Content
          className="memoir-admin-content"
          style={{
            margin: 0,
            padding: isMobile ? 12 : 20,
            background: "transparent",
            overflow: "auto",
            flex: 1,
            minHeight: 0,
          }}
        >
          <div className="memoir-admin-content-inner" style={{ maxWidth: 1360, margin: "0 auto" }}>
            {children}
          </div>
        </Content>
      </Layout>
      <Drawer
        title="Memoir"
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        size={248}
        className="memoir-admin-mobile-drawer"
        styles={{ body: { padding: "6px 0" } }}
      >
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={handleMenuClick}
          className="memoir-admin-menu"
          style={{ borderRight: 0 }}
        />
      </Drawer>
    </Layout>
  );
}

export default function AdminLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className="memoir-admin"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        background: "#f7f7f8",
      }}
    >
      <AntdRegistry>
        <ConfigProvider locale={zhCN} theme={ADMIN_THEME}>
          <AdminAuthProvider>
            <AdminLayoutContent>{children}</AdminLayoutContent>
          </AdminAuthProvider>
        </ConfigProvider>
      </AntdRegistry>
    </div>
  );
}
