import { useEffect, useState } from "react";
import {
  listGames,
  loadGameResults,
  type GamePlayerRow,
  type GameSummary,
  type GameTeamRow,
} from "../../services/editorApi";
import "./ResultsScreen.scss";

/** Read-only view of past games. Only the backend writes results (plan 004, decision 3). */
export function ResultsScreen() {
  const [games, setGames] = useState<GameSummary[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [teams, setTeams] = useState<GameTeamRow[]>([]);
  const [players, setPlayers] = useState<GamePlayerRow[]>([]);

  useEffect(() => {
    void listGames().then(setGames);
  }, []);

  async function open(gameId: string) {
    setSelected(gameId);
    const results = await loadGameResults(gameId);
    setTeams(results.teams);
    setPlayers(results.players);
  }

  return (
    <main className="results-screen">
      <h1 className="results-screen__title">Results</h1>
      <ul className="results-screen__games">
        {games.map((game) => (
          <li key={game.id}>
            <button
              type="button"
              aria-pressed={selected === game.id}
              onClick={() => void open(game.id)}
            >
              {game.roomCode} · {game.questionSetSlug} · {new Date(game.createdAt).toLocaleString()}
              {game.endedAt ? "" : " (not finished)"}
            </button>
          </li>
        ))}
      </ul>

      {selected ? (
        <section className="results-screen__detail">
          <h2>Teams</h2>
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Team</th>
                <th>Points</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((team) => (
                <tr key={team.teamName}>
                  <td>{team.finalRank}</td>
                  <td>{team.teamName}</td>
                  <td>{team.teamPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h2>Players</h2>
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Points</th>
                <th>Correct</th>
                <th>Best streak</th>
              </tr>
            </thead>
            <tbody>
              {players.map((player, index) => (
                <tr key={`${player.displayName}-${index}`}>
                  <td>{player.displayName}</td>
                  <td>{player.points}</td>
                  <td>{player.correctCount}</td>
                  <td>{player.bestStreak}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}
    </main>
  );
}
