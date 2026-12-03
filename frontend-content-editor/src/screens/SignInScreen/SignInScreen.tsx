import { useState } from "react";
import copy from "@quiz/data/copy.config.json";
import { UIButton } from "../../components/atoms/UIButton/UIButton";
import { UIIssueSummary } from "../../components/molecules/UIIssueSummary/UIIssueSummary";
import { signInWithGoogle } from "../../services/editorApi";
import "./SignInScreen.scss";

export interface SignInScreenProps {
  notAuthorised: boolean;
}

export function SignInScreen({ notAuthorised }: SignInScreenProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSignIn() {
    setBusy(true);
    setError(await signInWithGoogle());
    setBusy(false);
  }

  return (
    <main className="sign-in-screen">
      <h1 className="sign-in-screen__title">{copy.editor.signInTitle}</h1>
      {notAuthorised ? (
        <UIIssueSummary
          title="Access denied"
          issues={[
            {
              path: "Account",
              message: "This Google account is not authorised to edit content.",
            },
          ]}
        />
      ) : null}
      <UIButton variant="primary" disabled={busy} onClick={() => void handleSignIn()}>
        Sign in with Google
      </UIButton>
      {error ? (
        <UIIssueSummary title="Sign-in failed" issues={[{ path: "Google", message: error }]} />
      ) : null}
    </main>
  );
}
