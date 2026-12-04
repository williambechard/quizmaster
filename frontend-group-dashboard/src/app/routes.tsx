import { Suspense, lazy, useState } from "react";
import { Route, Routes, useNavigate, useParams } from "react-router";
import { CreateRoomScreen } from "../screens/host/CreateRoomScreen/CreateRoomScreen";
import { LobbyScreen } from "../screens/host/LobbyScreen/LobbyScreen";
import type { CreatedRoom } from "../services/roomApi";

// The projector is its own chunk. It is warmed from the host lobby, so it opens without a
// download delay (plan 010).
const ProjectorScreen = lazy(() =>
  import("../screens/projector/ProjectorScreen/ProjectorScreen").then((module) => ({
    default: module.ProjectorScreen,
  })),
);

function ProjectorRoute() {
  const { code = "" } = useParams();
  const [hostToken] = useState(takeHostTokenFromFragment);
  return (
    <Suspense fallback={null}>
      <ProjectorScreen roomCode={code.toUpperCase()} hostToken={hostToken} />
    </Suspense>
  );
}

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

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<CreateRoute />} />
      <Route path="/room/:code" element={<LobbyRoute />} />
      <Route path="/room/:code/screen" element={<ProjectorRoute />} />
    </Routes>
  );
}
