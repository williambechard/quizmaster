import { MenuOutlined } from "@ant-design/icons";
import { Button, Layout, Menu } from "antd";
import { useState, type ReactNode } from "react";
import { UIButton } from "../../atoms/UIButton/UIButton";
import "./UIAppShell.scss";

/**
 * Width of the navigation drawer. The value is the same as `$size-nav-width` in ui/. Antd sets the
 * width as an inline style, so the token cannot reach it through a stylesheet.
 */
const NAV_WIDTH = "14rem";

export interface UIAppShellProps {
  brand: string;
  email: string;
  isAdmin: boolean;
  /** The section being shown, as a route path such as "/" or "/import". */
  activeKey: string;
  onNavigate: (path: string) => void;
  onSignOut: () => void;
  children: ReactNode;
}

/**
 * Left navigation drawer, opened and closed from a hamburger at the top left. On narrow screens
 * the drawer starts closed (plan 008).
 */
export function UIAppShell({
  brand,
  email,
  isAdmin,
  activeKey,
  onNavigate,
  onSignOut,
  children,
}: UIAppShellProps) {
  const [collapsed, setCollapsed] = useState(false);

  const items = [
    { key: "/", label: "Question sets" },
    { key: "/import", label: "CSV import" },
    { key: "/results", label: "Results" },
    ...(isAdmin ? [{ key: "/editors", label: "Editors" }] : []),
  ];

  return (
    <Layout className="ui-app-shell">
      <Layout.Sider
        className="ui-app-shell__drawer"
        width={NAV_WIDTH}
        collapsedWidth={0}
        collapsed={collapsed}
        trigger={null}
        breakpoint="md"
        onBreakpoint={(broken) => setCollapsed(broken)}
      >
        <Menu
          mode="inline"
          className="ui-app-shell__menu"
          items={items}
          selectedKeys={[activeKey]}
          onClick={({ key }) => {
            onNavigate(key);
          }}
        />
      </Layout.Sider>

      <Layout className="ui-app-shell__main">
        <Layout.Header className="ui-app-shell__top">
          <div className="ui-app-shell__bar">
            <div className="ui-app-shell__start">
              <Button
                type="text"
                className="ui-app-shell__hamburger"
                aria-label={collapsed ? "Open navigation" : "Close navigation"}
                aria-expanded={!collapsed}
                icon={<MenuOutlined />}
                onClick={() => setCollapsed((open) => !open)}
              />
              <span className="ui-app-shell__brand">{brand}</span>
            </div>
            <div className="ui-app-shell__account">
              <span className="ui-app-shell__email">{email}</span>
              <UIButton onClick={onSignOut}>Sign out</UIButton>
            </div>
          </div>
        </Layout.Header>
        <Layout.Content className="ui-app-shell__content">{children}</Layout.Content>
      </Layout>
    </Layout>
  );
}
