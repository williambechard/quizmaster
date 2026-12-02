import type { QuestionDraft } from "@quiz/shared";
import { newQuestion, type QuestionType } from "../../../lib/questionDraft";
import "./UIQuestionFields.scss";

export interface UIQuestionFieldsProps {
  number: number;
  question: QuestionDraft;
  disabled: boolean;
  onChange: (question: QuestionDraft) => void;
  onMove: (delta: -1 | 1) => void;
  onRemove: () => void;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  true_false: "True or false",
  multiple_choice: "Multiple choice",
  numeric: "Number",
};

function optionalNumber(value: string): number | undefined {
  return value.trim() === "" ? undefined : Number(value);
}

/** Fields for one question. The fields shown depend on the question type. */
export function UIQuestionFields({
  number,
  question,
  disabled,
  onChange,
  onMove,
  onRemove,
}: UIQuestionFieldsProps) {
  function changeType(type: QuestionType) {
    const fresh = newQuestion(type);
    onChange({ ...fresh, id: question.id, text: question.text });
  }

  return (
    <fieldset className="ui-question-fields" disabled={disabled}>
      <legend>Question {number}</legend>
      <label>
        Type
        <select
          value={question.type}
          onChange={(event) => changeType(event.target.value as QuestionType)}
        >
          {Object.entries(TYPE_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Question text
        <input
          value={question.text}
          onChange={(event) => onChange({ ...question, text: event.target.value })}
        />
      </label>

      {question.type === "true_false" ? (
        <label>
          Correct answer
          <select
            value={question.correctAnswer}
            onChange={(event) =>
              onChange({
                ...question,
                type: "true_false",
                correctAnswer: event.target.value as "True" | "False",
              })
            }
          >
            <option value="True">True</option>
            <option value="False">False</option>
          </select>
        </label>
      ) : null}

      {question.type === "multiple_choice" ? (
        <div className="ui-question-fields__options">
          {question.options.map((option, index) => (
            <label key={index}>
              Option {index + 1}
              <input
                value={option}
                onChange={(event) => {
                  const options = question.options.map((current, position) =>
                    position === index ? event.target.value : current,
                  );
                  onChange({ ...question, options });
                }}
              />
            </label>
          ))}
          <div className="ui-question-fields__buttons">
            <button
              type="button"
              disabled={question.options.length >= 4}
              onClick={() => onChange({ ...question, options: [...question.options, ""] })}
            >
              Add option
            </button>
            <button
              type="button"
              disabled={question.options.length <= 2}
              onClick={() => onChange({ ...question, options: question.options.slice(0, -1) })}
            >
              Remove option
            </button>
          </div>
          <label>
            Correct option
            <select
              value={question.correctAnswer}
              onChange={(event) => onChange({ ...question, correctAnswer: event.target.value })}
            >
              <option value="">Choose</option>
              {question.options
                .filter((option) => option !== "")
                .map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
            </select>
          </label>
        </div>
      ) : null}

      {question.type === "numeric" ? (
        <>
          <label>
            Correct answer
            <input
              type="number"
              value={question.correctAnswer}
              onChange={(event) =>
                onChange({ ...question, correctAnswer: Number(event.target.value) })
              }
            />
          </label>
          <label>
            Accepted difference (0 for exact)
            <input
              type="number"
              min={0}
              value={question.tolerance}
              onChange={(event) => onChange({ ...question, tolerance: Number(event.target.value) })}
            />
          </label>
        </>
      ) : null}

      <label>
        Seconds (optional, 5 to 120)
        <input
          type="number"
          value={question.timeLimitSeconds ?? ""}
          onChange={(event) =>
            onChange({ ...question, timeLimitSeconds: optionalNumber(event.target.value) })
          }
        />
      </label>
      <label>
        Points (optional)
        <input
          type="number"
          value={question.basePoints ?? ""}
          onChange={(event) =>
            onChange({ ...question, basePoints: optionalNumber(event.target.value) })
          }
        />
      </label>

      <div className="ui-question-fields__buttons">
        <button type="button" onClick={() => onMove(-1)}>
          Move up
        </button>
        <button type="button" onClick={() => onMove(1)}>
          Move down
        </button>
        <button type="button" onClick={onRemove}>
          Remove question
        </button>
      </div>
    </fieldset>
  );
}
