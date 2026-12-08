import { useEffect, useState } from "react";
import { UIAddEditorForm } from "../../components/organisms/UIAddEditorForm/UIAddEditorForm";
import {
  UIEditorsTable,
  type EditorRoleValue,
} from "../../components/organisms/UIEditorsTable/UIEditorsTable";
import { addEditor, listEditors, updateEditor, type EditorRecord } from "../../services/editorApi";
import { useFeedback } from "../../hooks/useFeedback";
import "./EditorsScreen.scss";

/** Admin-only list of who may use the editor app. Access is granted here and nowhere else. */
export function EditorsScreen() {
  const feedback = useFeedback();
  const [editors, setEditors] = useState<EditorRecord[]>([]);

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
    feedback.notify("info", "Updating editor…");
    const error = await updateEditor(id, next);
    if (error) {
      feedback.notify("error", `Not changed: ${error}`);
    } else {
      feedback.notify("success", "Editor updated.");
    }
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
    </main>
  );
}
