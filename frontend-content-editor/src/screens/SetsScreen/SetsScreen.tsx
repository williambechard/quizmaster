import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { createSet, listSets, type EditorRole, type SetSummary } from "../../services/editorApi";
import { UIButton } from "../../components/atoms/UIButton/UIButton";
import { useFeedback } from "../../hooks/useFeedback";
import { UINewSetModal } from "../../components/organisms/UINewSetModal/UINewSetModal";
import { UISetList, type SetListItem } from "../../components/organisms/UISetList/UISetList";
import "./SetsScreen.scss";

export interface SetsScreenProps {
  userId: string;
  role: EditorRole;
}

function ownerLabel(set: SetSummary, userId: string, role: EditorRole): string {
  if (set.createdBy === userId) return "You";
  return role === "admin" ? "Other editor" : "Other";
}

/** Lists the question sets this editor can see, and creates new ones. */
export function SetsScreen({ userId, role }: SetsScreenProps) {
  const navigate = useNavigate();
  const feedback = useFeedback();
  const [sets, setSets] = useState<SetSummary[]>([]);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    void listSets().then(setSets);
  }, []);

  const items: SetListItem[] = sets.map((set) => ({
    id: set.id,
    title: set.title,
    slug: set.slug,
    questionCount: set.questionCount,
    isActive: set.isActive,
    ownerLabel: ownerLabel(set, userId, role),
  }));

  async function handleCreate(slug: string, title: string): Promise<string | null> {
    feedback.notify("info", "Creating set…");
    const result = await createSet(slug, title, userId);
    if ("error" in result) {
      return result.error;
    }
    setCreating(false);
    feedback.notify("success", "Set created. Add questions, then publish it when ready.");
    navigate(`/sets/${result.id}`);
    return null;
  }

  return (
    <main className="sets-screen">
      <header className="sets-screen__header">
        <h1 className="sets-screen__title">Question sets</h1>
        <UIButton variant="primary" onClick={() => setCreating(true)}>
          New set
        </UIButton>
      </header>
      <UISetList sets={items} />
      <UINewSetModal open={creating} onClose={() => setCreating(false)} onCreate={handleCreate} />
    </main>
  );
}
