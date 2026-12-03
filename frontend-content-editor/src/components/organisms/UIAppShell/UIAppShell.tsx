import { Layout, Tabs } from "antd";
import type { ReactNode } from "react";
import { UIButton } from "../../atoms/UIButton/UIButton";
import "./UIAppShell.scss";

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

/** Brand and account in the top bar, section tabs beneath, and the page below them. */
export function UIAppShell({
  brand,
  email,
  isAdmin,
  activeKey,
  onNavigate,
  onSignOut,
  children,
}: UIAppShellProps) {
  const tabs = [
    { key: "/", label: "Question sets" },
    { key: "/import", label: "CSV import" },
    { key: "/results", label: "Results" },
    ...(isAdmin ? [{ key: "/editors", label: "Editors" }] : []),
  ];

  return (
    <Layout className="ui-app-shell">
      <Layout.Header className="ui-app-shell__top">
        <div className="ui-app-shell__bar">
          <span className="ui-app-shell__brand">{brand}</span>
          <div className="ui-app-shell__account">
            <span className="ui-app-shell__email">{email}</span>
            <UIButton onClick={onSignOut}>Sign out</UIButton>
          </div>
        </div>
      </Layout.Header>
      <div className="ui-app-shell__nav">
        <div className="ui-app-shell__nav-inner">
          <Tabs
            activeKey={activeKey}
            items={tabs}
            onChange={onNavigate}
            className="ui-app-shell__tabs"
          />
        </div>
      </div>
      <Layout.Content className="ui-app-shell__content">{children}</Layout.Content>
    </Layout>
  );
}
