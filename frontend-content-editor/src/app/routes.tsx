import type { ReactNode } from "react";
import { Link, Route, Routes, useNavigate, useParams } from "react-router";
import copy from "@quiz/data/copy.config.json";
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
  role: EditorRole;
}

function SetEditorRoute({ userId, role }: ReadySession) {
  const { id = "" } = useParams();
  return <SetEditorScreen setId={id} userId={userId} role={role} />;
}

function Shell({ session, children }: { session: ReadySession; children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="editor-shell">
      <header className="editor-shell__header">
        <span className="editor-shell__brand">{copy.app.title} editor</span>
        <nav className="editor-shell__nav">
          <Link to="/">Question sets</Link>
          <Link to="/import">CSV import</Link>
          <Link to="/results">Results</Link>
          {session.role === "admin" ? <Link to="/editors">Editors</Link> : null}
        </nav>
        <button
          type="button"
          onClick={() => {
            void signOut().then(() => navigate("/"));
          }}
        >
          Sign out
        </button>
      </header>
      <div className="editor-shell__body">{children}</div>
    </div>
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

  const ready: ReadySession = { userId: session.userId, role: session.role };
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
