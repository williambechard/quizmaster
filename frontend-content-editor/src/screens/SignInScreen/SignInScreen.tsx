import { useState } from "react";
import copy from "@quiz/data/copy.config.json";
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
        <p className="sign-in-screen__notice" role="alert">
          This Google account is not authorised to edit content.
        </p>
      ) : null}
      <button
        className="sign-in-screen__button"
        type="button"
        disabled={busy}
        onClick={() => void handleSignIn()}
      >
        Sign in with Google
      </button>
      {error ? (
        <p className="sign-in-screen__error" role="alert">
          {error}
        </p>
      ) : null}
    </main>
  );
}
