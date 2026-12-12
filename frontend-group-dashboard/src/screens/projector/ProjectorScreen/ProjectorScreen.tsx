import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { CSSProperties } from "react";
import type { BonusAnnouncement, RevealView } from "@quiz/shared";
import copy from "@quiz/data/copy.config.json";
import { useHostRoom } from "../../../hooks/useHostRoom";
import { UIBonusBanner } from "../../../components/organisms/UIBonusBanner/UIBonusBanner";
import { UIFinalBoard } from "../../../components/organisms/UIFinalBoard/UIFinalBoard";
import { UIFireworks } from "../../../components/organisms/UIFireworks/UIFireworks";
import { UICelebration, UISoundToggle } from "@quiz/ui";
import { UIProjectorBackground } from "../../../components/organisms/UIProjectorBackground/UIProjectorBackground";
import {
  UIPointsFlight,
  type PointsFlight,
} from "../../../components/organisms/UIPointsFlight/UIPointsFlight";
import { UIQuestionPanel } from "../../../components/organisms/UIQuestionPanel/UIQuestionPanel";
import { UITeamBars } from "../../../components/organisms/UITeamBars/UITeamBars";
import { measureFlights } from "../../../lib/revealFlights";
import { fitProjectorQuestion } from "../../../lib/projectorFit";
import { projectorAudio } from "../../../lib/audio";
import { useRevealSequence } from "../../../lib/revealSequence";
import { onHello, sendReady } from "../../../lib/projectorSignal";
import { joinUrl, playerAppUrl } from "../../../services/roomApi";
import { UIRoomCodeCard } from "../../../components/molecules/UIRoomCodeCard/UIRoomCodeCard";
import "./ProjectorScreen.scss";

/** Matches -tally in ui/src/styles/tokens/_motion.scss. The bonus banner waits for the tally. */
const TALLY_MS = 1000;

/** How long the confetti burst stays on screen. */
const CELEBRATION_MS = 6000;

/** The stage is laid out at this size (the projector's 1080p design) and scaled to fit the window. */
const STAGE_WIDTH = 1920;
const STAGE_HEIGHT = 1080;

/** Scale and offset that centre the stage in the window, keeping its 16:9 proportions. */
function fitStage(): CSSProperties {
  const scale = Math.min(window.innerWidth / STAGE_WIDTH, window.innerHeight / STAGE_HEIGHT);
  return {
    transform: `scale(${scale})`,
    left: (window.innerWidth - STAGE_WIDTH * scale) / 2,
    top: (window.innerHeight - STAGE_HEIGHT * scale) / 2,
  };
}

/** Re-fits the stage whenever the window changes size, so nothing needs to scroll. */
function useStageFit(): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>(fitStage);
  useEffect(() => {
    const onResize = () => setStyle(fitStage());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return style;
}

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
  const [soundOn, setSoundOn] = useState(projectorAudio.isUnlocked());
  const soundMode = useSyncExternalStore(
    (listener) => projectorAudio.subscribe(listener),
    () => projectorAudio.getMode(),
  );
  const [dismissedBonus, setDismissedBonus] = useState<BonusAnnouncement | null>(null);
  // Flight paths, measured once per reveal after it lands. Tied to that reveal, so an old set never
  // shows on the next round.
  const [measured, setMeasured] = useState<{ reveal: RevealView; flights: PointsFlight[] } | null>(
    null,
  );
  const screenRef = useRef<HTMLDivElement>(null);
  // A burst of confetti at the correct answer, set when it lands (null between bursts).
  const [celebration, setCelebration] = useState<{ key: number; x: number; y: number } | null>(
    null,
  );
  const stageFit = useStageFit();
  // Shrink a long question so the team bars stay on screen. Runs after each render, since the
  // question, the reveal, and the final board all change the height of the content.
  useLayoutEffect(() => {
    if (screenRef.current) {
      fitProjectorQuestion(screenRef.current);
    }
  });
  // A new bonus event opens the banner. Only the dismissed event stays closed.
  const takeover = host.bonus && host.bonus !== dismissedBonus ? host.bonus : null;
  const dismissBonus = useCallback(() => setDismissedBonus(host.bonus), [host.bonus]);
  const ready = host.room !== null;
  const reveal = host.reveal;
  const round = host.round;
  // The flash, the landing, and when the team bars start to tally.
  const sequence = useRevealSequence(reveal, round?.options ?? null, round?.deadlineMs ?? 0);

  // Browsers block sound until the page gets a click or key press. The first one anywhere on the
  // projector unlocks sound, so the host does not have to find the sound button.
  useEffect(() => {
    if (projectorAudio.isUnlocked()) {
      return undefined;
    }
    function unlockOnGesture(event: Event) {
      // Buttons handle their own clicks, so their presses are left to them. Otherwise the sound
      // toggle would unlock here and then change its mode in its own click handler.
      if (event.target instanceof Element && event.target.closest("button")) {
        return;
      }
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
      projectorAudio.unlock();
      setSoundOn(true);
    }
    window.addEventListener("pointerdown", unlockOnGesture);
    window.addEventListener("keydown", unlockOnGesture);
    return () => {
      window.removeEventListener("pointerdown", unlockOnGesture);
      window.removeEventListener("keydown", unlockOnGesture);
    };
  }, []);

  // Announce once the room state is loaded, and again whenever the host asks.
  useEffect(() => {
    if (ready) {
      sendReady(roomCode);
      return onHello(roomCode, () => sendReady(roomCode));
    }
    return undefined;
  }, [ready, roomCode]);

  // Measure the flight paths once the correct answer has landed and the bars are in place.
  const landed = sequence.landed;
  useEffect(() => {
    if (!reveal || !landed) {
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      if (screenRef.current) {
        setMeasured({ reveal, flights: measureFlights(screenRef.current, reveal.teams) });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [reveal, landed]);

  const started = host.room?.phase === "started";

  // Music follows the game: pregame while the lobby waits, the game track while it runs, silence
  // once the game is over.
  useEffect(() => {
    if (!started) {
      projectorAudio.playMusic("pregame");
    } else if (host.ended) {
      projectorAudio.stopMusic();
    } else {
      projectorAudio.playMusic("game");
    }
  }, [started, host.ended]);

  useEffect(() => {
    if (landed && reveal) {
      projectorAudio.playSfx("correct");
    }
  }, [landed, reveal]);

  useEffect(() => {
    if (host.bonus) {
      projectorAudio.playSfx("bonus");
    }
  }, [host.bonus]);

  // Confetti bursts from the correct answer once the green lands on it. Skipped with reduced motion.
  useEffect(() => {
    if (!landed || !reveal || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const frame = requestAnimationFrame(() => {
      const target = screenRef.current?.querySelector<HTMLElement>(
        ".ui-answer-option--correct, [data-flight-source]",
      );
      if (!target) {
        return;
      }
      const rect = target.getBoundingClientRect();
      setCelebration({
        key: Date.now(),
        x: ((rect.left + rect.width / 2) / window.innerWidth) * 100,
        y: ((rect.top + rect.height / 2) / window.innerHeight) * 100,
      });
    });
    const clear = setTimeout(() => setCelebration(null), CELEBRATION_MS);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(clear);
    };
  }, [landed, reveal]);

  // Each option lit during the flash makes the tick sound, until the answer lands.
  useEffect(() => {
    if (sequence.flashIndex !== null && !landed) {
      projectorAudio.playSfx("tick");
    }
  }, [sequence.flashIndex, landed]);
  const flights = reveal && landed && measured?.reveal === reveal ? measured.flights : [];

  return (
    <>
      <UIProjectorBackground step={round?.deadlineMs ?? 0} />
      <main className="projector-screen">
        {host.ended ? <UIFireworks /> : null}
        <div className="projector-stage" ref={screenRef} style={stageFit}>
          <div className="projector-content">
            {" "}
            {started ? (
              <>
                {!round && !reveal && !host.ended ? (
                  <p className="projector-screen__waiting">{copy.projector.teamsSet}</p>
                ) : null}
                {round ? (
                  <UIQuestionPanel
                    key={round.deadlineMs}
                    round={round}
                    reveal={reveal}
                    landed={landed}
                    flashIndex={sequence.flashIndex}
                  />
                ) : null}
                {host.ended ? (
                  <UIFinalBoard ended={host.ended} />
                ) : reveal ? (
                  <UITeamBars
                    teams={reveal.teams}
                    seed={round?.deadlineMs ?? 0}
                    tallyDelayMs={sequence.landAtMs}
                    bonusTeamId={takeover && landed ? takeover.teamId : null}
                  />
                ) : null}
                <UIPointsFlight flights={flights} />
              </>
            ) : (
              <>
                <p className="projector-screen__waiting projector-screen__waiting--lobby">
                  {copy.projector.waitingForStart}
                </p>
                <div className="projector-screen__lobby">
                  <UIRoomCodeCard
                    roomCode={roomCode}
                    joinUrl={joinUrl(`/join/${roomCode}`)}
                    variant="projector"
                    playerAppUrl={playerAppUrl()}
                    playerCount={host.room?.players.length ?? 0}
                  />
                </div>
                {soundOn ? null : (
                  <button
                    type="button"
                    className="projector-screen__sound"
                    onClick={() => {
                      projectorAudio.unlock();
                      setSoundOn(true);
                    }}
                  >
                    {copy.projector.enableSound}
                  </button>
                )}
              </>
            )}
          </div>
          {takeover && landed && reveal ? (
            <UIBonusBanner bonus={takeover} delayMs={TALLY_MS} onDone={dismissBonus} />
          ) : null}
          {host.error ? (
            <p className="projector-screen__error" role="alert">
              {host.error}
            </p>
          ) : null}
        </div>
        {celebration ? (
          <UICelebration key={celebration.key} x={celebration.x} y={celebration.y} />
        ) : null}
        <UISoundToggle
          mode={soundMode}
          label={copy.projector.sound[soundMode]}
          onClick={() => {
            // The first click only unlocks sound. Changing the mode waits for the next click, so the
            // first click does not silence the music.
            if (projectorAudio.isUnlocked()) {
              projectorAudio.cycleMode();
            } else {
              projectorAudio.unlock();
            }
            setSoundOn(true);
          }}
        />
      </main>
    </>
  );
}
