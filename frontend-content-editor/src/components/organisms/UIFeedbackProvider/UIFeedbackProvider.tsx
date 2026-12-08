import { App } from "antd";
import { useMemo, type ReactNode } from "react";
import { FeedbackContext, type Feedback, type FeedbackKind } from "../../../hooks/useFeedback";
import "./UIFeedbackProvider.scss";

export interface UIFeedbackProviderProps {
  children: ReactNode;
}

/** Gives the app one way to show notices. antd's App supplies the message context. */
export function UIFeedbackProvider({ children }: UIFeedbackProviderProps) {
  return (
    <App>
      <Bridge>{children}</Bridge>
    </App>
  );
}

function Bridge({ children }: { children: ReactNode }) {
  const { message } = App.useApp();
  const value = useMemo<Feedback>(
    () => ({
      notify: (kind: FeedbackKind, text: string) => {
        void message[kind]({ content: text, className: `ui-feedback ui-feedback--${kind}` });
      },
    }),
    [message],
  );
  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
}
