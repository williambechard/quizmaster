// Shows short notices after actions, such as "Saved." or "Not saved: <reason>" (plan 009).
// The provider lives in components/organisms/UIFeedbackProvider. Without a provider, notify does
// nothing, so screens and tests run without one.
import { createContext, useContext } from "react";

export type FeedbackKind = "success" | "error" | "warning" | "info";

export interface Feedback {
  notify: (kind: FeedbackKind, text: string) => void;
}

export const FeedbackContext = createContext<Feedback>({ notify: () => undefined });

export function useFeedback(): Feedback {
  return useContext(FeedbackContext);
}
