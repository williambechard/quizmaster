import { useEffect, useState } from "react";
import type { QuestionDraft } from "@quiz/shared";
import { UIIssueSummary } from "../../components/molecules/UIIssueSummary/UIIssueSummary";
import { UISearchField } from "../../components/molecules/UISearchField/UISearchField";
import { UIQuestionCarousel } from "../../components/organisms/UIQuestionCarousel/UIQuestionCarousel";
import { UISetHeader } from "../../components/organisms/UISetHeader/UISetHeader";
import {
  loadSet,
  saveSet,
  setPublished,
  type EditorRole,
  type SetDetail,
} from "../../services/editorApi";
import { filterQuestions } from "../../lib/questionSearch";
import { useFeedback } from "../../hooks/useFeedback";
import { newQuestion, validateDraft, type DraftIssue } from "../../lib/questionDraft";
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
  const feedback = useFeedback();
  const [live, setLive] = useState(false);
  const [query, setQuery] = useState("");
  // The ids of the questions the current search shows. Null means no search, so every question
  // shows. The ids are fixed until the search text changes, so an edit that breaks a match does
  // not make its card disappear mid-edit.
  const [scope, setScope] = useState<Set<string> | null>(null);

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
  const visible = scope ? questions.filter((question) => scope.has(question.id)) : questions;

  function handleQueryChange(next: string) {
    setQuery(next);
    setScope(
      next.trim() === "" ? null : new Set(filterQuestions(questions, next).map((q) => q.id)),
    );
  }

  function handleAdd(): string {
    feedback.notify("info", "Question added. Save the set to keep it.");
    const question = newQuestion("true_false");
    setQuestions((current) => [...current, question]);
    setScope((current) => (current ? new Set([...current, question.id]) : current));
    return question.id;
  }

  function handleRemove(id: string) {
    feedback.notify("info", "Question removed. Save the set to keep the change.");
    setQuestions((current) => current.filter((question) => question.id !== id));
    setScope((current) => {
      if (!current) return current;
      const next = new Set(current);
      next.delete(id);
      return next;
    });
  }

  function handleChange(next: QuestionDraft) {
    setQuestions((current) =>
      current.map((question) => (question.id === next.id ? next : question)),
    );
  }

  async function handleSave() {
    const found = validateDraft(title, questions);
    setIssues(found);
    if (found.length > 0) {
      feedback.notify("warning", "Fix the problems above before saving.");
      return;
    }
    feedback.notify("info", "Saving…");
    const error = await saveSet(setId, title.trim(), questions);
    if (error) {
      feedback.notify("error", `Not saved: ${error}`);
    } else {
      feedback.notify("success", "Saved.");
    }
  }

  async function handlePublish(publish: boolean) {
    if (publish && questions.length === 0) {
      feedback.notify("warning", "A set needs at least one question before it can be published.");
      return;
    }
    feedback.notify("info", publish ? "Publishing…" : "Unpublishing…");
    const error = await setPublished(setId, publish);
    if (error) {
      feedback.notify("error", `Not changed: ${error}`);
      return;
    }
    setLive(publish);
    feedback.notify(
      "success",
      publish
        ? "Published. The game picks it up within a minute."
        : "Unpublished. The game no longer uses this set.",
    );
  }

  const emptyMessage =
    query.trim() === ""
      ? "No questions yet. Add the first one to start the set."
      : `No questions match "${query.trim()}". Clear the search to see all questions.`;

  return (
    <main className="set-editor">
      <UISetHeader
        title={title}
        live={live}
        editable={editable}
        onTitleChange={setTitle}
        onSave={() => void handleSave()}
        onPublish={(publish) => void handlePublish(publish)}
      />

      <UIIssueSummary issues={issues} />

      <div className="set-editor__search">
        <UISearchField
          value={query}
          matchCount={scope ? visible.length : null}
          total={questions.length}
          onChange={handleQueryChange}
        />
      </div>

      <UIQuestionCarousel
        questions={visible}
        disabled={!editable}
        emptyMessage={emptyMessage}
        onChange={handleChange}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />
    </main>
  );
}
