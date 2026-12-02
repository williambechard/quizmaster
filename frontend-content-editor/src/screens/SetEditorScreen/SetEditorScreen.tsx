import { useEffect, useState } from "react";
import type { QuestionDraft } from "@quiz/shared";
import { UIQuestionFields } from "../../components/molecules/UIQuestionFields/UIQuestionFields";
import {
  loadSet,
  saveSet,
  setPublished,
  type EditorRole,
  type SetDetail,
} from "../../services/editorApi";
import { moveQuestion, newQuestion, validateDraft, type DraftIssue } from "../../lib/questionDraft";
import "./SetEditorScreen.scss";

export interface SetEditorScreenProps {
  setId: string;
  userId: string;
  role: EditorRole;
}

/** Editors change only the sets they created. Admins change any set. */
export function canEditSet(
  set: Pick<SetDetail, "createdBy">,
  userId: string,
  role: EditorRole,
): boolean {
  return role === "admin" || set.createdBy === userId;
}

export function SetEditorScreen({ setId, userId, role }: SetEditorScreenProps) {
  const [loaded, setLoaded] = useState<SetDetail | null | "missing">(null);
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([]);
  const [issues, setIssues] = useState<DraftIssue[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    void loadSet(setId).then((set) => {
      if (!set) {
        setLoaded("missing");
        return;
      }
      setLoaded(set);
      setTitle(set.title);
      setQuestions(set.questions);
      setLive(set.isActive);
    });
  }, [setId]);

  if (loaded === null) {
    return <p>Loading…</p>;
  }
  if (loaded === "missing") {
    return <p>This set does not exist, or you cannot see it.</p>;
  }

  const editable = canEditSet(loaded, userId, role);

  async function handleSave() {
    const found = validateDraft(title, questions);
    setIssues(found);
    if (found.length > 0) {
      setMessage("Fix the problems below before saving.");
      return;
    }
    const error = await saveSet(setId, title.trim(), questions);
    setMessage(error ? `Not saved: ${error}` : "Saved.");
  }

  async function handlePublish(publish: boolean) {
    if (publish && questions.length === 0) {
      setMessage("A set needs at least one question before it can be published.");
      return;
    }
    const error = await setPublished(setId, publish);
    if (error) {
      setMessage(`Not changed: ${error}`);
      return;
    }
    setLive(publish);
    setMessage(publish ? "Published. The game picks it up within a minute." : "Unpublished.");
  }

  return (
    <main className="set-editor">
      <h1 className="set-editor__title">{loaded.title}</h1>
      <p className="set-editor__status">
        {live ? "Live" : "Not published"} · short name: {loaded.slug}
      </p>
      {!editable ? (
        <p className="set-editor__notice">You can view this set but not change it.</p>
      ) : null}

      <label className="set-editor__field">
        Title
        <input
          value={title}
          disabled={!editable}
          onChange={(event) => setTitle(event.target.value)}
        />
      </label>

      <ol className="set-editor__questions">
        {questions.map((question, index) => (
          <li key={question.id}>
            <UIQuestionFields
              number={index + 1}
              question={question}
              disabled={!editable}
              onChange={(next) =>
                setQuestions(
                  questions.map((current, position) => (position === index ? next : current)),
                )
              }
              onMove={(delta) => setQuestions(moveQuestion(questions, index, delta))}
              onRemove={() => setQuestions(questions.filter((_, position) => position !== index))}
            />
          </li>
        ))}
      </ol>

      {editable ? (
        <button
          type="button"
          onClick={() => setQuestions([...questions, newQuestion("true_false")])}
        >
          Add question
        </button>
      ) : null}

      {issues.length > 0 ? (
        <ul className="set-editor__issues" role="alert">
          {issues.map((issue, index) => (
            <li key={index}>
              {issue.path}: {issue.message}
            </li>
          ))}
        </ul>
      ) : null}

      {editable ? (
        <div className="set-editor__actions">
          <button type="button" onClick={() => void handleSave()}>
            Save
          </button>
          {live ? (
            <button type="button" onClick={() => void handlePublish(false)}>
              Unpublish
            </button>
          ) : (
            <button type="button" onClick={() => void handlePublish(true)}>
              Publish
            </button>
          )}
        </div>
      ) : null}

      {message ? <p className="set-editor__message">{message}</p> : null}
    </main>
  );
}
