import { Input } from "antd";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIStatusTag } from "../../atoms/UIStatusTag/UIStatusTag";
import { UIFormField } from "../../molecules/UIFormField/UIFormField";
import "./UISetHeader.scss";

export interface UISetHeaderProps {
  title: string;
  slug: string;
  live: boolean;
  editable: boolean;
  onTitleChange: (title: string) => void;
  onSave: () => void;
  onPublish: (publish: boolean) => void;
}

/** The set's name, status, and the save and publish actions. */
export function UISetHeader({
  title,
  slug,
  live,
  editable,
  onTitleChange,
  onSave,
  onPublish,
}: UISetHeaderProps) {
  return (
    <header className="ui-set-header">
      <div className="ui-set-header__status">
        <UIStatusTag live={live} />
        <span className="ui-set-header__slug">
          Short name: <code>{slug}</code>
        </span>
      </div>

      {editable ? null : (
        <p className="ui-set-header__notice">You can view this set but not change it.</p>
      )}

      <UIFormField id="set-title" label="Title">
        {(control) => (
          <Input
            {...control}
            value={title}
            disabled={!editable}
            onChange={(event) => onTitleChange(event.target.value)}
          />
        )}
      </UIFormField>

      {editable ? (
        <div className="ui-set-header__actions">
          <UIButton variant="primary" onClick={onSave}>
            Save
          </UIButton>
          {live ? (
            <UIButton onClick={() => onPublish(false)}>Unpublish</UIButton>
          ) : (
            <UIButton onClick={() => onPublish(true)}>Publish</UIButton>
          )}
        </div>
      ) : null}
    </header>
  );
}
