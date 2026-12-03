import { Button } from "antd";
import { Link } from "react-router";
import { UIEmptyState } from "../../molecules/UIEmptyState/UIEmptyState";
import { UISetCard } from "../../molecules/UISetCard/UISetCard";
import "./UISetList.scss";

export interface SetListItem {
  id: string;
  title: string;
  slug: string;
  questionCount: number;
  isActive: boolean;
  ownerLabel: string;
}

export interface UISetListProps {
  sets: SetListItem[];
}

/** Question sets as cards in a responsive grid, each linking to its editor. */
export function UISetList({ sets }: UISetListProps) {
  if (sets.length === 0) {
    return <UIEmptyState message="No question sets yet. Create one to get started." />;
  }
  return (
    <ul className="ui-set-list">
      {sets.map((set) => (
        <li key={set.id} className="ui-set-list__item">
          <UISetCard
            title={set.title}
            slug={set.slug}
            live={set.isActive}
            questionCount={set.questionCount}
            ownerLabel={set.ownerLabel}
            actions={
              <Button type="primary">
                <Link to={`/sets/${set.id}`}>Open</Link>
              </Button>
            }
          />
        </li>
      ))}
    </ul>
  );
}
