import { useEffect, useState } from "react";
import type { BonusAnnouncement } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useHostRoom } from "../../../hooks/useHostRoom";
import { UIBonusTakeover } from "../../../components/organisms/UIBonusTakeover/UIBonusTakeover";
import { UIEndPanel } from "../../../components/organisms/UIEndPanel/UIEndPanel";
import { UIQuestionPanel } from "../../../components/organisms/UIQuestionPanel/UIQuestionPanel";
import { UITeamBars } from "../../../components/organisms/UITeamBars/UITeamBars";
import { onHello, sendReady } from "../../../lib/projectorSignal";
import "./ProjectorScreen.scss";

export interface ProjectorScreenProps {
  roomCode: string;
  hostToken: string | null;
}

/**
 * The projector view: questions, reveals, bonuses, and final standings, with no controls. It
 * tells the host window when it is ready, so the host can start with every screen in step.
 */
export function ProjectorScreen({ roomCode, hostToken }: ProjectorScreenProps) {
  const host = useHostRoom(roomCode, hostToken);
  const [dismissedBonus, setDismissedBonus] = useState<BonusAnnouncement | null>(null);
  // A new bonus event opens the takeover. Only the dismissed event stays closed.
  const takeover = host.bonus && host.bonus !== dismissedBonus ? host.bonus : null;
  const ready = host.room !== null;

  // Announce once the room state is loaded, and again whenever the host asks.
  useEffect(() => {
    if (ready) {
      sendReady(roomCode);
      return onHello(roomCode, () => sendReady(roomCode));
    }
    return undefined;
  }, [ready, roomCode]);

  const started = host.room?.phase === "started";

  return (
    <main className="projector-screen">
      {started ? (
        <>
          {host.round ? (
            <UIQuestionPanel key={host.round.deadlineMs} round={host.round} reveal={host.reveal} />
          ) : null}
          {host.reveal ? <UITeamBars teams={host.reveal.teams} /> : null}
          {host.ended ? <UIEndPanel ended={host.ended} /> : null}
        </>
      ) : (
        <p className="projector-screen__waiting">{copy.projector.waitingForStart}</p>
      )}
      {takeover ? (
        <UIBonusTakeover bonus={takeover} onDone={() => setDismissedBonus(host.bonus)} />
      ) : null}
      {host.error ? (
        <p className="projector-screen__error" role="alert">
          {host.error}
        </p>
      ) : null}
    </main>
  );
}
