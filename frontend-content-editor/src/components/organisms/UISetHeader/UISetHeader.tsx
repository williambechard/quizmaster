import { Input } from "antd";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIStatusTag } from "../../atoms/UIStatusTag/UIStatusTag";
import "./UISetHeader.scss";

export interface UISetHeaderProps {
  title: string;
  live: boolean;
  editable: boolean;
  onTitleChange: (title: string) => void;
  onSave: () => void;
  onPublish: (publish: boolean) => void;
}

/**
 * One row: the title with a "T" marker, the live status, then Save and Publish or Unpublish.
 * The row wraps on narrow screens.
 */
export function UISetHeader({
  title,
  live,
  editable,
  onTitleChange,
  onSave,
  onPublish,
}: UISetHeaderProps) {
  return (
    <header className="ui-set-header">
      <div className="ui-set-header__row">
        <Input
          className="ui-set-header__title"
          aria-label="Title"
          prefix={<span className="ui-set-header__marker">T</span>}
          value={title}
          disabled={!editable}
          onChange={(event) => onTitleChange(event.target.value)}
        />
        <UIStatusTag live={live} />
        {editable ? (
          <div className="ui-set-header__actions">
            <UIButton variant="primary" density="compact" onClick={onSave}>
              Save
            </UIButton>
            {live ? (
              <UIButton density="compact" onClick={() => onPublish(false)}>
                Unpublish
              </UIButton>
            ) : (
              <UIButton density="compact" onClick={() => onPublish(true)}>
                Publish
              </UIButton>
            )}
          </div>
        ) : null}
      </div>

      {editable ? null : (
        <p className="ui-set-header__notice">You can view this set but not change it.</p>
      )}
    </header>
  );
}
