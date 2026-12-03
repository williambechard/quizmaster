// Editor session. A signed-in user is an editor only when an active row in `editors` matches
// their verified Google email (design/17_security.md). Anyone else is signed out.
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { claimEditorRole, signOut, type EditorRole } from "../services/editorApi";
import { supabase } from "../services/supabase";

export type EditorSession =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "not-editor" }
  | { status: "ready"; userId: string; email: string; role: EditorRole };

export async function resolveEditorSession(session: Session | null): Promise<EditorSession> {
  if (!session) {
    return { status: "signed-out" };
  }
  const role = await claimEditorRole();
  if (!role) {
    await signOut();
    return { status: "not-editor" };
  }
  return {
    status: "ready",
    userId: session.user.id,
    email: session.user.email ?? "",
    role,
  };
}

export function useEditorSession(): EditorSession {
  const [state, setState] = useState<EditorSession>({ status: "loading" });

  useEffect(() => {
    let active = true;
    const apply = (next: EditorSession) => {
      if (active) {
        setState(next);
      }
    };
    void supabase.auth
      .getSession()
      .then(async ({ data }) => apply(await resolveEditorSession(data.session)));
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      void resolveEditorSession(session).then(apply);
    });
    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  return state;
}
