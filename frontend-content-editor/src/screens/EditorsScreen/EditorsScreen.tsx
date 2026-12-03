import { useEffect, useState } from "react";
import { UIAddEditorForm } from "../../components/organisms/UIAddEditorForm/UIAddEditorForm";
import {
  UIEditorsTable,
  type EditorRoleValue,
} from "../../components/organisms/UIEditorsTable/UIEditorsTable";
import { addEditor, listEditors, updateEditor, type EditorRecord } from "../../services/editorApi";
import "./EditorsScreen.scss";

/** Admin-only list of who may use the editor app. Access is granted here and nowhere else. */
export function EditorsScreen() {
  const [editors, setEditors] = useState<EditorRecord[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  function reload() {
    void listEditors().then(setEditors);
  }

  useEffect(reload, []);

  async function handleAdd(email: string, role: EditorRoleValue): Promise<string | null> {
    const error = await addEditor(email, role);
    reload();
    return error;
  }

  async function change(id: string, next: { role?: EditorRoleValue; isActive?: boolean }) {
    const error = await updateEditor(id, next);
    setMessage(error ? `Not changed: ${error}` : "Saved.");
    reload();
  }

  return (
    <main className="editors-screen">
      <h1 className="editors-screen__title">Editors</h1>
      <UIEditorsTable
        editors={editors}
        onRoleChange={(id, role) => void change(id, { role })}
        onActiveChange={(id, isActive) => void change(id, { isActive })}
      />
      <section className="editors-screen__add">
        <h2 className="editors-screen__subtitle">Add an editor</h2>
        <UIAddEditorForm onAdd={handleAdd} />
      </section>
      {message ? (
        <p className="editors-screen__message" role="status">
          {message}
        </p>
      ) : null}
    </main>
  );
}
