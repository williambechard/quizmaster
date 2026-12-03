import { Layout, Menu } from "antd";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { UIButton } from "../../atoms/UIButton/UIButton";
import "./UIAppShell.scss";

export interface UIAppShellProps {
  brand: string;
  email: string;
  isAdmin: boolean;
  /** The menu key of the section being shown, for example "/" or "/import". */
  activeKey: string;
  onSignOut: () => void;
  children: ReactNode;
}

/** Top header with section links, the signed-in email, and sign-out. */
export function UIAppShell({
  brand,
  email,
  isAdmin,
  activeKey,
  onSignOut,
  children,
}: UIAppShellProps) {
  const items = [
    { key: "/", label: <Link to="/">Question sets</Link> },
    { key: "/import", label: <Link to="/import">CSV import</Link> },
    { key: "/results", label: <Link to="/results">Results</Link> },
    ...(isAdmin ? [{ key: "/editors", label: <Link to="/editors">Editors</Link> }] : []),
  ];

  return (
    <Layout className="ui-app-shell">
      <Layout.Header className="ui-app-shell__header">
        <span className="ui-app-shell__brand">{brand}</span>
        <Menu
          mode="horizontal"
          className="ui-app-shell__menu"
          items={items}
          selectedKeys={[activeKey]}
          disabledOverflow
        />
        <div className="ui-app-shell__account">
          <span className="ui-app-shell__email">{email}</span>
          <UIButton onClick={onSignOut}>Sign out</UIButton>
        </div>
      </Layout.Header>
      <Layout.Content className="ui-app-shell__content">{children}</Layout.Content>
    </Layout>
  );
}
