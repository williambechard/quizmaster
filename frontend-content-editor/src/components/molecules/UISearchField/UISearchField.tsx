import { Input } from "antd";
import type { KeyboardEvent } from "react";
import { UIFormField } from "../UIFormField/UIFormField";
import "./UISearchField.scss";

export interface UISearchFieldProps {
  value: string;
  /** How many questions match, or null when the search is empty. */
  matchCount: number | null;
  total: number;
  onChange: (value: string) => void;
}

/** Search box for the questions of one set. Escape or the clear control empties it. */
export function UISearchField({ value, matchCount, total, onChange }: UISearchFieldProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape" && value !== "") {
      event.preventDefault();
      onChange("");
    }
  }

  return (
    <div className="ui-search-field">
      <UIFormField id="question-search" label="Search questions">
        {(control) => (
          <Input
            {...control}
            type="search"
            allowClear
            placeholder="Find by question, answer, or type"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
          />
        )}
      </UIFormField>
      <p className="ui-search-field__status" role="status">
        {matchCount === null ? "" : `Showing ${matchCount} of ${total}`}
      </p>
    </div>
  );
}
