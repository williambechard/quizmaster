import { useEffect, useState } from "react";
import type { QuestionDraft } from "@quiz/shared";
import { UIIssueSummary } from "../../components/molecules/UIIssueSummary/UIIssueSummary";
import { UIQuestionList } from "../../components/organisms/UIQuestionList/UIQuestionList";
import { UISetHeader } from "../../components/organisms/UISetHeader/UISetHeader";
import {
  loadSet,
  saveSet,
  setPublished,
  type EditorRole,
  type SetDetail,
} from "../../services/editorApi";
import { validateDraft, type DraftIssue } from "../../lib/questionDraft";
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
      setMessage("Fix the problems above before saving.");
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
      <UISetHeader
        title={title}
        slug={loaded.slug}
        live={live}
        editable={editable}
        onTitleChange={setTitle}
        onSave={() => void handleSave()}
        onPublish={(publish) => void handlePublish(publish)}
      />

      <UIIssueSummary issues={issues} />

      <UIQuestionList questions={questions} disabled={!editable} onChange={setQuestions} />

      {message ? (
        <p className="set-editor__message" role="status">
          {message}
        </p>
      ) : null}
    </main>
  );
}
