import { Button, ConfigProvider } from "antd";
import { antdTheme } from "@quiz/ui";

export interface UIAddQuestionButtonProps {
  onClick: () => void;
}

/**
 * The green "+ Add question" button. Green is the bridge's success colour, passed to antd as the
 * primary colour for this button only, so the theme's brand colour is unchanged elsewhere.
 */
export function UIAddQuestionButton({ onClick }: UIAddQuestionButtonProps) {
  return (
    <ConfigProvider theme={{ token: { colorPrimary: String(antdTheme.token.colorSuccess) } }}>
      <Button type="primary" onClick={onClick}>
        + Add question
      </Button>
    </ConfigProvider>
  );
}
