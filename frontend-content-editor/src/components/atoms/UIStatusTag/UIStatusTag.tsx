import "./UIStatusTag.scss";

export interface UIStatusTagProps {
  live: boolean;
}

/** Shows whether a set is live for games or still a draft. */
export function UIStatusTag({ live }: UIStatusTagProps) {
  return (
    <span className={`ui-status-tag ui-status-tag--${live ? "live" : "draft"}`}>
      {live ? "Live" : "Not published"}
    </span>
  );
}
