import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { projectorAudio } from "../../../lib/audio";
import "./UIFireworks.scss";

/** How many fireworks go off in one show. */
const FIREWORK_COUNT = 10;

/** The show lasts this long, in ms. Each firework goes off at a random time within it. */
const SHOW_MS = 8000;

/** How long a burst stays on screen, in ms. Matches the longest spark animation in the stylesheet. */
const BURST_LIFE_MS = 1600;

/** How many sparks make up one burst. */
const SPARK_COUNT = 18;

/** Colour sets for the bursts. Each one is a class in UIFireworks.scss. */
const TONE_COUNT = 6;

/** Keep this many recent bursts in mind, so the next one lands away from them. */
const RECENT_KEPT = 4;

interface Spark {
  dx: number;
  dy: number;
}

interface Burst {
  id: number;
  /** Centre of the burst, as a percentage of the screen width and height. */
  x: number;
  y: number;
  tone: number;
  sparks: Spark[];
}

/** A point on the screen, in percentages. */
interface Point {
  x: number;
  y: number;
}

/**
 * Picks a spot for the next burst. It tries a few random spots in the upper part of the screen and
 * keeps the one farthest from the recent bursts, so they look spread out.
 */
function pickSpot(recent: Point[]): Point {
  let best: Point = { x: 50, y: 25 };
  let bestGap = -1;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = { x: 12 + Math.random() * 76, y: 10 + Math.random() * 45 };
    const gap = recent.reduce(
      (nearest, spot) => Math.min(nearest, Math.hypot(candidate.x - spot.x, candidate.y - spot.y)),
      Number.POSITIVE_INFINITY,
    );
    if (gap > bestGap) {
      best = candidate;
      bestGap = gap;
    }
  }
  return best;
}

/** Sparks spread evenly around the circle, each with a little random variation. */
function makeSparks(): Spark[] {
  return Array.from({ length: SPARK_COUNT }, (_, index) => {
    const angle = (index / SPARK_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const distance = 14 + Math.random() * 8; // in vmin, so the burst scales with the screen
    return { dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance };
  });
}

/**
 * A show of fireworks for the final standings. Bursts go off at random times across the show, at
 * spread-out spots in the upper part of the screen. Each burst plays the firework sound as it goes
 * off. Mounting starts the show and unmounting stops it. With reduced motion on, nothing plays.
 *
 * It is drawn above the projector backdrop and below the stage, so the standings stay on top.
 */
export function UIFireworks() {
  const [bursts, setBursts] = useState<Burst[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const recent: Point[] = [];
    const launchTimes = Array.from({ length: FIREWORK_COUNT }, () => Math.random() * SHOW_MS).sort(
      (a, b) => a - b,
    );

    launchTimes.forEach((at, id) => {
      timers.push(
        setTimeout(() => {
          const spot = pickSpot(recent);
          recent.push(spot);
          if (recent.length > RECENT_KEPT) {
            recent.shift();
          }
          const burst: Burst = {
            id,
            x: spot.x,
            y: spot.y,
            tone: Math.floor(Math.random() * TONE_COUNT),
            sparks: makeSparks(),
          };
          setBursts((current) => [...current, burst]);
          projectorAudio.playSfx("firework");
          timers.push(
            setTimeout(
              () => setBursts((current) => current.filter((item) => item.id !== id)),
              BURST_LIFE_MS,
            ),
          );
        }, at),
      );
    });

    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  return (
    <div className="ui-fireworks" aria-hidden="true">
      {bursts.map((burst) => (
        <div
          key={burst.id}
          className={`ui-fireworks__burst ui-fireworks__burst--tone-${burst.tone}`}
          style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
        >
          <span className="ui-fireworks__flash" />
          {burst.sparks.map((spark, index) => (
            <span
              key={index}
              className="ui-fireworks__spark"
              style={{ "--dx": `${spark.dx}vmin`, "--dy": `${spark.dy}vmin` } as CSSProperties}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
