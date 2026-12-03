import { Alert } from "antd";
import "./UIIssueSummary.scss";

export interface UIIssueSummaryItem {
  path: string;
  message: string;
}

export interface UIIssueSummaryProps {
  issues: UIIssueSummaryItem[];
  title?: string;
}

/** Lists problems above a form. Renders nothing when there are none. */
export function UIIssueSummary({
  issues,
  title = "Fix these problems before saving",
}: UIIssueSummaryProps) {
  if (issues.length === 0) {
    return null;
  }
  return (
    <div className="ui-issue-summary">
      <Alert
        type="error"
        showIcon
        title={title}
        description={
          <ul className="ui-issue-summary__list">
            {issues.map((issue, index) => (
              <li key={index}>
                <strong>{issue.path}:</strong> {issue.message}
              </li>
            ))}
          </ul>
        }
      />
    </div>
  );
}
