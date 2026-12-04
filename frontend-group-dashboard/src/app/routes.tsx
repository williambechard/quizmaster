import { Suspense, lazy, useState } from "react";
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
 * Reads the host token from the URL fragment, then removes the fragment from the address bar
 * so it does not stay in history or on a shared screen (design/17_security.md).
 */
function takeHostTokenFromFragment(): string | null {
  const match = /(?:^#|&)token=([^&]+)/.exec(window.location.hash);
  if (!match?.[1]) {
    return null;
  }
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return decodeURIComponent(match[1]);
}

function LobbyRoute() {
  const { code = "" } = useParams();
  const [hostToken] = useState(takeHostTokenFromFragment);
  return <LobbyScreen roomCode={code.toUpperCase()} hostToken={hostToken} />;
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
  const [hostToken] = useState(takeHostTokenFromFragment);
  return <ProjectorScreen roomCode={code.toUpperCase()} hostToken={hostToken} />;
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
