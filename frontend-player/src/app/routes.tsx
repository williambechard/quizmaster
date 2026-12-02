import { Route, Routes, useParams } from "react-router";
import { JoinScreen } from "../screens/JoinScreen/JoinScreen";
import { WaitingScreen } from "../screens/WaitingScreen/WaitingScreen";
import { usePlayerSession } from "../hooks/usePlayerSession";

function JoinRoute() {
  const { code = "" } = useParams();
  const session = usePlayerSession();
  if (session.view.status === "waiting") {
    return <WaitingScreen room={session.room} teamId={session.view.teamId} />;
  }
  return <JoinScreen initialCode={code} onJoin={session.join} />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<JoinRoute />} />
      <Route path="/join/:code" element={<JoinRoute />} />
    </Routes>
  );
}
