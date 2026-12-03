import type { ReactNode } from "react";
import { Route, Routes, useLocation, useNavigate, useParams } from "react-router";
import copy from "@quiz/data/copy.config.json";
import { UIAppShell } from "../components/organisms/UIAppShell/UIAppShell";
import { useEditorSession, type EditorSession } from "../hooks/useEditorSession";
import { signOut, type EditorRole } from "../services/editorApi";
import { SignInScreen } from "../screens/SignInScreen/SignInScreen";
import { SetsScreen } from "../screens/SetsScreen/SetsScreen";
import { SetEditorScreen } from "../screens/SetEditorScreen/SetEditorScreen";
import { CsvImportScreen } from "../screens/CsvImportScreen/CsvImportScreen";
import { EditorsScreen } from "../screens/EditorsScreen/EditorsScreen";
import { ResultsScreen } from "../screens/ResultsScreen/ResultsScreen";

interface ReadySession {
  userId: string;
  email: string;
  role: EditorRole;
}

function SetEditorRoute({ userId, role }: ReadySession) {
  const { id = "" } = useParams();
  return <SetEditorScreen setId={id} userId={userId} role={role} />;
}

function Shell({ session, children }: { session: ReadySession; children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The set editor is reached from the sets list, so the list stays highlighted there.
  const activeKey = pathname.startsWith("/sets/") ? "/" : pathname;
  return (
    <UIAppShell
      brand={`${copy.app.title} editor`}
      email={session.email}
      isAdmin={session.role === "admin"}
      activeKey={activeKey}
      onNavigate={(path) => navigate(path)}
      onSignOut={() => {
        void signOut().then(() => navigate("/"));
      }}
    >
      {children}
    </UIAppShell>
  );
}

export function AppRoutes() {
  const session: EditorSession = useEditorSession();

  if (session.status === "loading") {
    return <p>Loading…</p>;
  }
  if (session.status === "signed-out" || session.status === "not-editor") {
    return (
      <Routes>
        <Route
          path="*"
          element={<SignInScreen notAuthorised={session.status === "not-editor"} />}
        />
      </Routes>
    );
  }

  const ready: ReadySession = {
    userId: session.userId,
    email: session.email,
    role: session.role,
  };
  return (
    <Shell session={ready}>
      <Routes>
        <Route path="/" element={<SetsScreen userId={ready.userId} role={ready.role} />} />
        <Route path="/sets/:id" element={<SetEditorRoute {...ready} />} />
        <Route
          path="/import"
          element={<CsvImportScreen userId={ready.userId} role={ready.role} />}
        />
        <Route path="/results" element={<ResultsScreen />} />
        <Route
          path="/editors"
          element={
            ready.role === "admin" ? <EditorsScreen /> : <p>Only admins can manage editors.</p>
          }
        />
      </Routes>
    </Shell>
  );
}
