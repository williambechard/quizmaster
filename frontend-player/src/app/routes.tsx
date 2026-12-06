import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Route, Routes, useParams } from "react-router";
import type { BonusAnnouncement } from "@quiz/shared";
import { JoinScreen } from "../screens/JoinScreen/JoinScreen";
import { WaitingScreen } from "../screens/WaitingScreen/WaitingScreen";
import { TeamRevealScreen } from "../screens/TeamRevealScreen/TeamRevealScreen";
import gameConfig from "@quiz/data/game.config.json";
import { UIBonusBanner } from "../components/molecules/UIBonusBanner/UIBonusBanner";
import { usePlayerSession } from "../hooks/usePlayerSession";
import { phoneAudio } from "../lib/audio";
import { revealLandingMs } from "@quiz/ui";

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

  // Music: the lobby track while waiting for the host, the game track while a game runs, and
  // silence on the join screen and once the game is over.
  const inGame =
    session.round !== null || session.reveal !== null || session.room?.phase === "started";
  useEffect(() => {
    if (session.view.status !== "waiting" || session.ended) {
      phoneAudio.stopMusic();
    } else if (inGame) {
      phoneAudio.playMusic("game");
    } else {
      phoneAudio.playMusic("lobby");
    }
  }, [session.view.status, session.ended, inGame]);

  // The result shows once the projector's green has landed on the correct answer, not when the
  // reveal arrives, so the phone and the projector reveal together.
  const revealLandMs = session.reveal
    ? revealLandingMs(session.reveal.teams.length, session.revealSeed)
    : 0;
  const [landedReveal, setLandedReveal] = useState<unknown>(null);
  useEffect(() => {
    if (!session.reveal) {
      return undefined;
    }
    const reveal = session.reveal;
    const timer = setTimeout(() => setLandedReveal(reveal), revealLandMs);
    return () => clearTimeout(timer);
  }, [session.reveal, revealLandMs]);
  const revealed = session.reveal !== null && landedReveal === session.reveal;

  // The result is revealed once, when the green lands on the correct answer: confirm if the player
  // got it right, wrong otherwise (including no answer).
  const playedReveal = useRef<unknown>(null);
  useEffect(() => {
    if (!revealed || !session.reveal || playedReveal.current === session.reveal) {
      return;
    }
    playedReveal.current = session.reveal;
    phoneAudio.playSfx(session.result?.correct ? "correct" : "wrong");
  }, [revealed, session.reveal, session.result]);

  // When the host starts the game, the player's team is shown for a few seconds before the countdown.
  const [teamRevealDone, setTeamRevealDone] = useState<unknown>(null);
  useEffect(() => {
    const assignment = session.assignment;
    if (!assignment) {
      return undefined;
    }
    const timer = setTimeout(
      () => setTeamRevealDone(assignment),
      gameConfig.questions.teamRevealSeconds * 1000,
    );
    return () => clearTimeout(timer);
  }, [session.assignment]);
  const showTeamReveal = session.assignment !== null && teamRevealDone !== session.assignment;

  let screen;
  if (session.view.status !== "waiting") {
    screen = <JoinScreen initialCode={code} notice={session.notice} onJoin={session.join} />;
  } else if (session.ended) {
    screen = (
      <EndScreen
        ended={session.ended}
        teamId={teamId ?? 0}
        playerTotal={session.result?.playerTotal ?? 0}
        onLeave={session.leave}
      />
    );
  } else if (showTeamReveal && session.assignment) {
    screen = <TeamRevealScreen assignment={session.assignment} />;
  } else if (session.reveal && revealed) {
    screen = <RevealScreen reveal={session.reveal} result={session.result} teamId={teamId ?? 0} />;
  } else if (session.round) {
    screen = <QuestionScreen round={session.round} onAnswer={session.answer} />;
  } else {
    screen = <WaitingScreen room={session.room} />;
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
