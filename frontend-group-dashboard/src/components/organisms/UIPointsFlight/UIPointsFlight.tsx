import type { CSSProperties } from "react";
import { useEffect } from "react";
import { projectorAudio } from "../../../lib/audio";
import "./UIPointsFlight.scss";

/** Matches the flight animation (1 s) and the stagger between labels (80 ms, set in the markup). */
const FLIGHT_MS = 1000;
const FLIGHT_STAGGER_MS = 80;

/** A point in the projector's coordinates (pixels from the top-left of the screen). */
export interface FlightPoint {
  x: number;
  y: number;
}

/** One label that travels from the correct answer to a team's bar. */
export interface PointsFlight {
  key: string;
  points: number;
  color: string;
  from: FlightPoint;
  to: FlightPoint;
}

export interface UIPointsFlightProps {
  flights: PointsFlight[];
}

/** The +points labels that pop up at the correct answer and travel to each team's bar. */
export function UIPointsFlight({ flights }: UIPointsFlightProps) {
  // Each label plays the collect sound as it arrives: its stagger delay, plus the 1 s flight.
  useEffect(() => {
    const timers = flights.map((_flight, index) =>
      setTimeout(() => projectorAudio.playSfx("collect"), index * FLIGHT_STAGGER_MS + FLIGHT_MS),
    );
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, [flights]);
  return (
    <>
      {flights.map((flight, index) => (
        <span
          key={flight.key}
          className="ui-points-flight"
          aria-hidden="true"
          style={
            {
              left: flight.from.x,
              top: flight.from.y,
              "--flight-dx": `${flight.to.x - flight.from.x}px`,
              "--flight-dy": `${flight.to.y - flight.from.y}px`,
              "--flight-delay": `${index * 80}ms`,
              "--team-color": `${flight.color}`,
            } as CSSProperties
          }
        >
          +{flight.points}
        </span>
      ))}
    </>
  );
}
