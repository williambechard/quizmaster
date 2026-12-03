import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { createSet, listSets, type EditorRole, type SetSummary } from "../../services/editorApi";
import { UINewSetForm } from "../../components/organisms/UINewSetForm/UINewSetForm";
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
  const [sets, setSets] = useState<SetSummary[]>([]);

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
    const result = await createSet(slug, title, userId);
    if ("error" in result) {
      return result.error;
    }
    navigate(`/sets/${result.id}`);
    return null;
  }

  return (
    <main className="sets-screen">
      <h1 className="sets-screen__title">Question sets</h1>
      <div className="sets-screen__layout">
        <section className="sets-screen__list">
          <UISetList sets={items} />
        </section>
        <aside className="sets-screen__create">
          <UINewSetForm onCreate={handleCreate} />
        </aside>
      </div>
    </main>
  );
}
