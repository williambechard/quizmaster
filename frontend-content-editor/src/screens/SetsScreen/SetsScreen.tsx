import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { createSet, listSets, type EditorRole, type SetSummary } from "../../services/editorApi";
import "./SetsScreen.scss";

export interface SetsScreenProps {
  userId: string;
  role: EditorRole;
}

const SLUG_PATTERN = /^[a-z0-9-]{1,40}$/;

export function SetsScreen({ userId, role }: SetsScreenProps) {
  const navigate = useNavigate();
  const [sets, setSets] = useState<SetSummary[]>([]);
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void listSets().then(setSets);
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!SLUG_PATTERN.test(slug)) {
      setError("The short name may only use lowercase letters, numbers, and hyphens.");
      return;
    }
    const result = await createSet(slug, title.trim() || slug, userId);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    navigate(`/sets/${result.id}`);
  }

  return (
    <main className="sets-screen">
      <h1 className="sets-screen__title">Question sets</h1>
      <table className="sets-screen__table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Short name</th>
            <th>Questions</th>
            <th>Status</th>
            <th>Owner</th>
          </tr>
        </thead>
        <tbody>
          {sets.map((set) => (
            <tr key={set.id}>
              <td>
                <Link to={`/sets/${set.id}`}>{set.title}</Link>
              </td>
              <td>{set.slug}</td>
              <td>{set.questionCount}</td>
              <td>{set.isActive ? "Live" : "Not published"}</td>
              <td>
                {set.createdBy === userId ? "You" : role === "admin" ? "Other editor" : "Other"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="sets-screen__new" onSubmit={handleCreate}>
        <h2>New set</h2>
        <label>
          Short name (lowercase, hyphens)
          <input value={slug} onChange={(event) => setSlug(event.target.value)} />
        </label>
        <label>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <button type="submit">Create set</button>
        {error ? (
          <p role="alert" className="sets-screen__error">
            {error}
          </p>
        ) : null}
      </form>
    </main>
  );
}
