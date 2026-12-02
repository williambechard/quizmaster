import { useState } from "react";
import { Route, Routes, useNavigate, useParams } from "react-router";
import { CreateRoomScreen } from "../screens/host/CreateRoomScreen/CreateRoomScreen";
import { LobbyScreen } from "../screens/host/LobbyScreen/LobbyScreen";
import type { CreatedRoom } from "../services/roomApi";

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
    </Routes>
  );
}
