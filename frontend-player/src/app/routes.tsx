import { lazy, Suspense, useEffect, useState } from "react";
import { Route, Routes, useParams } from "react-router";
import type { BonusAnnouncement } from "@quiz/shared";
import { JoinScreen } from "../screens/JoinScreen/JoinScreen";
import { WaitingScreen } from "../screens/WaitingScreen/WaitingScreen";
import { UIBonusBanner } from "../components/molecules/UIBonusBanner/UIBonusBanner";
import { usePlayerSession } from "../hooks/usePlayerSession";

// Game screens load on demand. JoinRoute preloads them while players wait, so the first
// question appears without a download delay (fairness, plan 010).
const QuestionScreen = lazy(() =>
  import("../screens/QuestionScreen/QuestionScreen").then((m) => ({ default: m.QuestionScreen })),
);
const RevealScreen = lazy(() =>
  import("../screens/RevealScreen/RevealScreen").then((m) => ({ default: m.RevealScreen })),
);
const EndScreen = lazy(() =>
  import("../screens/EndScreen/EndScreen").then((m) => ({ default: m.EndScreen })),
);

function preloadGameScreens(): void {
  void import("../screens/QuestionScreen/QuestionScreen");
  void import("../screens/RevealScreen/RevealScreen");
  void import("../screens/EndScreen/EndScreen");
}

function JoinRoute() {
  const { code = "" } = useParams();
  const session = usePlayerSession();
  const [dismissed, setDismissed] = useState<BonusAnnouncement | null>(null);
  const teamId = session.view.status === "waiting" ? session.view.teamId : null;

  useEffect(() => {
    preloadGameScreens();
  }, []);

  let screen;
  if (session.view.status !== "waiting") {
    screen = <JoinScreen initialCode={code} onJoin={session.join} />;
  } else if (session.ended) {
    screen = (
      <EndScreen
        ended={session.ended}
        teamId={teamId ?? 0}
        playerTotal={session.result?.playerTotal ?? 0}
      />
    );
  } else if (session.reveal) {
    screen = <RevealScreen reveal={session.reveal} result={session.result} teamId={teamId ?? 0} />;
  } else if (session.round) {
    screen = <QuestionScreen round={session.round} onAnswer={session.answer} />;
  } else {
    screen = <WaitingScreen room={session.room} teamId={teamId ?? 0} />;
  }

  return (
    <>
      <Suspense fallback={null}>{screen}</Suspense>
      {session.bonus && teamId !== null && session.bonus !== dismissed ? (
        <UIBonusBanner
          bonus={session.bonus}
          teamId={teamId}
          onDismiss={() => setDismissed(session.bonus)}
        />
      ) : null}
    </>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<JoinRoute />} />
      <Route path="/join/:code" element={<JoinRoute />} />
    </Routes>
  );
}
