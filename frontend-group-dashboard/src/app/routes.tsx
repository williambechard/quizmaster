import { Suspense, lazy, useCallback, useState } from "react";
import { Outlet, Route, Routes, useNavigate, useParams } from "react-router";
import { UIFeedbackProvider } from "../components/organisms/UIFeedbackProvider/UIFeedbackProvider";
import { UIThemeProvider } from "../components/organisms/UIThemeProvider/UIThemeProvider";
import type { CreatedRoom } from "../services/roomApi";

// Each screen is its own chunk. The host screens use antd and load only on host routes. The
// projector loads without antd. It is warmed from the host lobby, so it opens without a download
// delay (plan 010).
const CreateRoomScreen = lazy(() =>
  import("../screens/host/CreateRoomScreen/CreateRoomScreen").then((module) => ({
    default: module.CreateRoomScreen,
  })),
);
const LobbyScreen = lazy(() =>
  import("../screens/host/LobbyScreen/LobbyScreen").then((module) => ({
    default: module.LobbyScreen,
  })),
);
const ProjectorScreen = lazy(() =>
  import("../screens/projector/ProjectorScreen/ProjectorScreen").then((module) => ({
    default: module.ProjectorScreen,
  })),
);

/**
 * Reads the host token for a room. The first visit carries it in the URL fragment; this removes
 * the fragment from the address bar so it does not stay in history or on a shared screen
 * (design/17_security.md). The token is kept in sessionStorage for this tab, so a refresh or a
 * second read in the same render still finds it.
 */
function readHostToken(roomCode: string): string | null {
  const storageKey = `quiz-host-token:${roomCode}`;
  const match = /(?:^#|&)token=([^&]+)/.exec(window.location.hash);
  if (match?.[1]) {
    const token = decodeURIComponent(match[1]);
    window.sessionStorage.setItem(storageKey, token);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    return token;
  }
  return window.sessionStorage.getItem(storageKey);
}

function LobbyRoute() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const roomCode = code.toUpperCase();
  const [hostToken] = useState(() => readHostToken(roomCode));
  const goToCreate = useCallback(() => navigate("/"), [navigate]);
  return <LobbyScreen roomCode={roomCode} hostToken={hostToken} onGameEnded={goToCreate} />;
}

function CreateRoute() {
  const navigate = useNavigate();
  return (
    <CreateRoomScreen
      onCreated={(room: CreatedRoom) => {
        navigate(`/room/${room.roomCode}#token=${encodeURIComponent(room.hostToken)}`);
      }}
    />
  );
}

function ProjectorRoute() {
  const { code = "" } = useParams();
  const roomCode = code.toUpperCase();
  const [hostToken] = useState(() => readHostToken(roomCode));
  return <ProjectorScreen roomCode={roomCode} hostToken={hostToken} />;
}

/** The host pages share the antd theme and the notice provider. The projector does not. */
function HostLayout() {
  return (
    <UIThemeProvider>
      <UIFeedbackProvider>
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </UIFeedbackProvider>
    </UIThemeProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<HostLayout />}>
        <Route path="/" element={<CreateRoute />} />
        <Route path="/room/:code" element={<LobbyRoute />} />
      </Route>
      <Route
        path="/room/:code/screen"
        element={
          <Suspense fallback={null}>
            <ProjectorRoute />
          </Suspense>
        }
      />
    </Routes>
  );
}
