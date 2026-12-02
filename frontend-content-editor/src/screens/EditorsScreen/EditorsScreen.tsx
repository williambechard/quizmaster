import { useEffect, useState, type FormEvent } from "react";
import {
  addEditor,
  listEditors,
  updateEditor,
  type EditorRecord,
  type EditorRole,
} from "../../services/editorApi";
import "./EditorsScreen.scss";

/** Admin-only list of who may use the editor app. Access is granted here and nowhere else. */
export function EditorsScreen() {
  const [editors, setEditors] = useState<EditorRecord[]>([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<EditorRole>("editor");
  const [message, setMessage] = useState<string | null>(null);

  function reload() {
    void listEditors().then(setEditors);
  }

  useEffect(reload, []);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = await addEditor(email, role);
    setMessage(error ? `Not added: ${error}` : "Added. They can sign in with that Google account.");
    if (!error) setEmail("");
    reload();
  }

  async function change(editor: EditorRecord, next: { role?: EditorRole; isActive?: boolean }) {
    const error = await updateEditor(editor.id, next);
    setMessage(error ? `Not changed: ${error}` : "Saved.");
    reload();
  }

  return (
    <main className="editors-screen">
      <h1 className="editors-screen__title">Editors</h1>
      <table className="editors-screen__table">
        <thead>
          <tr>
            <th>Email</th>
            <th>Role</th>
            <th>Active</th>
          </tr>
        </thead>
        <tbody>
          {editors.map((editor) => (
            <tr key={editor.id}>
              <td>{editor.email}</td>
              <td>
                <select
                  value={editor.role}
                  onChange={(event) =>
                    void change(editor, { role: event.target.value as EditorRole })
                  }
                >
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
              </td>
              <td>
                <button
                  type="button"
                  onClick={() => void change(editor, { isActive: !editor.isActive })}
                >
                  {editor.isActive ? "Deactivate" : "Activate"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="editors-screen__add" onSubmit={handleAdd}>
        <label>
          Google email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>
        <label>
          Role
          <select value={role} onChange={(event) => setRole(event.target.value as EditorRole)}>
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button type="submit">Add editor</button>
      </form>

      {message ? <p>{message}</p> : null}
    </main>
  );
}
