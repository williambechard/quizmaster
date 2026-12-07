// Room and game state as sent to clients. Never contains tokens, token hashes, or
// (before the reveal) correct answers.

export type RoomPhase = "lobby" | "started" | "closed";

export interface PlayerView {
  id: string;
  displayName: string;
  teamId: number;
  joinedAt: string;
  connected: boolean;
}

export interface TeamView {
  id: number;
  name: string;
  color: string;
  emblem: string;
  memberCount: number;
}

/** The game settings a room plays with. The host can change them when a game is reset. */
export interface RoomSettings {
  rounds: number;
  timeLimitSeconds: number;
  setId: string;
}

export interface RoomState {
  roomCode: string;
  phase: RoomPhase;
  version: number;
  maxPlayers: number;
  teams: TeamView[];
  players: PlayerView[];
  /** The server always sends this. It is optional so test fixtures can leave it out. */
  settings?: RoomSettings;
}

export type QuestionKind = "true_false" | "multiple_choice" | "numeric";

/** The question as every audience sees it during the question phase. */
export interface RoundView {
  roundNumber: number;
  totalRounds: number;
  kind: QuestionKind;
  text: string;
  options: string[] | null;
  timeLimitSeconds: number;
  /** Server clock timestamps (ms since epoch). Clients use the offset to count down. */
  /** When the question starts typing out (server ms). Answers open once the typing is done. */
  questionShownAtMs: number;
  /** When answers open (server ms). Before this, the question shows with a countdown and no answers. */
  answersOpenAtMs: number;
  deadlineMs: number;
  serverNowMs: number;
  paused: boolean;
}

export interface TeamRoundScore {
  teamId: number;
  name: string;
  color: string;
  emblem: string;
  /** Everything the team earned this round: answerPoints plus bonusPoints. */
  roundPoints: number;
  /** Points from the team's answers this round. */
  answerPoints: number;
  /** Team bonus points this round, such as Fastest Fingers. */
  bonusPoints: number;
  total: number;
}

export interface StandingRow {
  teamId: number;
  name: string;
  color: string;
  emblem: string;
  total: number;
  rank: number;
}

/** Revealed to every audience at the end of a round. */
export interface RevealView {
  roundNumber: number;
  totalRounds: number;
  correctAnswer: string | number;
  answerCounts: Record<string, number>;
  teams: TeamRoundScore[];
  checkpoint: boolean;
  standings: StandingRow[] | null;
}

/** One bonus award. Players filter by teamId; the projector names the team. */
export interface BonusAnnouncement {
  key: string;
  title: string;
  teamId: number;
  teamName: string;
  points: number;
  roundNumber: number;
}

/** Sent privately to each player when a round is revealed. */
export interface PlayerResult {
  roundNumber: number;
  answered: boolean;
  correct: boolean;
  points: number;
  streak: number;
  multiplier: number;
  /** The multiplier before this answer, so the phone can animate the change. */
  previousMultiplier: number;
  playerTotal: number;
}

/** The team a player was given when the host started the game. */
export interface TeamAssignment {
  teamId: number;
  name: string;
  color: string;
  emblem: string;
}

export interface PlayerStanding {
  displayName: string;
  teamId: number;
  total: number;
}

export interface GameEnded {
  roomCode: string;
  standings: StandingRow[];
  /** Every player, highest total first. Ties go to the team with the better final place, then to name. */
  players: PlayerStanding[];
  /** "host_ended" when the host pressed End, "completed" when the last round finished. */
  reason?: "host_ended" | "completed";
}
