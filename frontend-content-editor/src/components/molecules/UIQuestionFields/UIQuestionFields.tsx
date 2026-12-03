import { Input, InputNumber, Radio, Select } from "antd";
import type { QuestionDraft } from "@quiz/shared";
import { QUESTION_TYPE_LABELS, newQuestion, type QuestionType } from "../../../lib/questionDraft";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIFormField } from "../UIFormField/UIFormField";
import "./UIQuestionFields.scss";

type MultipleChoiceDraft = Extract<QuestionDraft, { type: "multiple_choice" }>;

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;

const TYPE_OPTIONS = (Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((value) => ({
  value,
  label: QUESTION_TYPE_LABELS[value],
}));

/** Retypes one option. The correct answer is stored as the option's text, so it follows that option. */
function changeOption(question: MultipleChoiceDraft, index: number, value: string): QuestionDraft {
  const previous = question.options[index];
  const options = question.options.map((current, position) =>
    position === index ? value : current,
  );
  const followsCorrect = previous !== "" && previous === question.correctAnswer;
  return {
    ...question,
    options,
    correctAnswer: followsCorrect ? value : question.correctAnswer,
  };
}

/** Removes the last option. If that option was the correct answer, no answer is chosen any more. */
function removeLastOption(question: MultipleChoiceDraft): QuestionDraft {
  const removed = question.options[question.options.length - 1];
  const options = question.options.slice(0, -1);
  const correctAnswer = removed === question.correctAnswer ? "" : question.correctAnswer;
  return { ...question, options, correctAnswer };
}

export interface UIQuestionFieldsProps {
  question: QuestionDraft;
  disabled: boolean;
  onChange: (question: QuestionDraft) => void;
}

/**
 * The form fields for one question. The fields shown depend on the question type. Timing and
 * points come from the game settings, so they are not edited per question (plan 007).
 */
export function UIQuestionFields({ question, disabled, onChange }: UIQuestionFieldsProps) {
  const prefix = `q-${question.id}`;

  function changeType(type: QuestionType) {
    const fresh = newQuestion(type);
    onChange({ ...fresh, id: question.id, text: question.text });
  }

  return (
    <div className="ui-question-fields">
      <UIFormField id={`${prefix}-type`} label="Type">
        {(control) => (
          <Select
            {...control}
            disabled={disabled}
            value={question.type}
            options={TYPE_OPTIONS}
            onChange={(value: QuestionType) => changeType(value)}
          />
        )}
      </UIFormField>

      <UIFormField id={`${prefix}-text`} label="Question text">
        {(control) => (
          <Input
            {...control}
            disabled={disabled}
            value={question.text}
            onChange={(event) => onChange({ ...question, text: event.target.value })}
          />
        )}
      </UIFormField>

      {question.type === "true_false" ? (
        <UIFormField id={`${prefix}-answer`} label="Correct answer">
          {(control) => (
            <Select
              {...control}
              disabled={disabled}
              value={question.correctAnswer}
              options={[
                { value: "True", label: "True" },
                { value: "False", label: "False" },
              ]}
              onChange={(value: "True" | "False") =>
                onChange({ ...question, type: "true_false", correctAnswer: value })
              }
            />
          )}
        </UIFormField>
      ) : null}

      {question.type === "multiple_choice" ? (
        <div className="ui-question-fields__options">
          <span className="ui-question-fields__hint">Tick the correct answer</span>
          <Radio.Group
            className="ui-question-fields__group"
            disabled={disabled}
            value={question.correctAnswer || undefined}
            onChange={(event) => onChange({ ...question, correctAnswer: event.target.value })}
          >
            {question.options.map((option, index) => (
              <div key={index} className="ui-question-fields__option">
                <Radio
                  value={option}
                  disabled={disabled || option.trim() === ""}
                  aria-label={`Option ${index + 1} is the correct answer`}
                />
                <div className="ui-question-fields__option-text">
                  <UIFormField id={`${prefix}-option-${index}`} label={`Option ${index + 1}`}>
                    {(control) => (
                      <Input
                        {...control}
                        disabled={disabled}
                        value={option}
                        onChange={(event) =>
                          onChange(changeOption(question, index, event.target.value))
                        }
                      />
                    )}
                  </UIFormField>
                </div>
              </div>
            ))}
          </Radio.Group>
          <div className="ui-question-fields__buttons">
            <UIButton
              variant="link"
              disabled={disabled || question.options.length >= MAX_OPTIONS}
              onClick={() => onChange({ ...question, options: [...question.options, ""] })}
            >
              Add option
            </UIButton>
            <UIButton
              variant="link"
              disabled={disabled || question.options.length <= MIN_OPTIONS}
              onClick={() => onChange(removeLastOption(question))}
            >
              Remove option
            </UIButton>
          </div>
        </div>
      ) : null}

      {question.type === "numeric" ? (
        <>
          <UIFormField id={`${prefix}-answer`} label="Correct answer">
            {(control) => (
              <InputNumber
                {...control}
                className="ui-question-fields__number"
                disabled={disabled}
                value={question.correctAnswer}
                onChange={(value) => onChange({ ...question, correctAnswer: value ?? 0 })}
              />
            )}
          </UIFormField>
          <UIFormField id={`${prefix}-tolerance`} label="Accepted difference (0 for exact)">
            {(control) => (
              <InputNumber
                {...control}
                className="ui-question-fields__number"
                disabled={disabled}
                min={0}
                value={question.tolerance}
                onChange={(value) => onChange({ ...question, tolerance: value ?? 0 })}
              />
            )}
          </UIFormField>
        </>
      ) : null}
    </div>
  );
}
