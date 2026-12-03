import { useEffect, useState } from "react";
import { UIGameResults } from "../../components/organisms/UIGameResults/UIGameResults";
import { UIGamesTable, type GameRow } from "../../components/organisms/UIGamesTable/UIGamesTable";
import {
  listGames,
  loadGameResults,
  type GamePlayerRow,
  type GameSummary,
  type GameTeamRow,
} from "../../services/editorApi";
import "./ResultsScreen.scss";

interface LoadedResults {
  teams: GameTeamRow[];
  players: GamePlayerRow[];
}

/** Read-only view of past games. Only the backend writes results (plan 004, decision 3). */
export function ResultsScreen() {
  const [games, setGames] = useState<GameSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [results, setResults] = useState<LoadedResults | null>(null);

  useEffect(() => {
    void listGames().then(setGames);
  }, []);

  async function open(gameId: string) {
    setSelected(gameId);
    setResults(await loadGameResults(gameId));
  }

  const rows: GameRow[] = games.map((game) => ({
    id: game.id,
    roomCode: game.roomCode,
    questionSetSlug: game.questionSetSlug,
    createdAt: game.createdAt,
    finished: game.endedAt !== null,
  }));

  return (
    <main className="results-screen">
      <h1 className="results-screen__title">Results</h1>
      <UIGamesTable games={rows} selectedId={selected} onSelect={(id) => void open(id)} />
      {results ? (
        <section className="results-screen__detail">
          <UIGameResults teams={results.teams} players={results.players} />
        </section>
      ) : null}
    </main>
  );
}
