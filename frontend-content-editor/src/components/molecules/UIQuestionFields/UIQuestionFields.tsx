import { Input, InputNumber, Select } from "antd";
import type { QuestionDraft } from "@quiz/shared";
import { QUESTION_TYPE_LABELS, newQuestion, type QuestionType } from "../../../lib/questionDraft";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIFormField } from "../UIFormField/UIFormField";
import "./UIQuestionFields.scss";

const MIN_OPTIONS = 2;
const MAX_OPTIONS = 4;

const TYPE_OPTIONS = (Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((value) => ({
  value,
  label: QUESTION_TYPE_LABELS[value],
}));

export interface UIQuestionFieldsProps {
  question: QuestionDraft;
  disabled: boolean;
  onChange: (question: QuestionDraft) => void;
}

/** The form fields for one question. The fields shown depend on the question type. */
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
          {question.options.map((option, index) => (
            <UIFormField key={index} id={`${prefix}-option-${index}`} label={`Option ${index + 1}`}>
              {(control) => (
                <Input
                  {...control}
                  disabled={disabled}
                  value={option}
                  onChange={(event) => {
                    const options = question.options.map((current, position) =>
                      position === index ? event.target.value : current,
                    );
                    onChange({ ...question, options });
                  }}
                />
              )}
            </UIFormField>
          ))}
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
              onClick={() => onChange({ ...question, options: question.options.slice(0, -1) })}
            >
              Remove option
            </UIButton>
          </div>
          <UIFormField id={`${prefix}-correct`} label="Correct option">
            {(control) => (
              <Select
                {...control}
                disabled={disabled}
                value={question.correctAnswer || undefined}
                placeholder="Choose"
                options={question.options
                  .filter((option) => option !== "")
                  .map((option) => ({ value: option, label: option }))}
                onChange={(value: string) => onChange({ ...question, correctAnswer: value })}
              />
            )}
          </UIFormField>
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

      <UIFormField id={`${prefix}-seconds`} label="Seconds (optional, 5 to 120)">
        {(control) => (
          <InputNumber
            {...control}
            className="ui-question-fields__number"
            disabled={disabled}
            value={question.timeLimitSeconds ?? null}
            onChange={(value) => onChange({ ...question, timeLimitSeconds: value ?? undefined })}
          />
        )}
      </UIFormField>

      <UIFormField id={`${prefix}-points`} label="Points (optional)">
        {(control) => (
          <InputNumber
            {...control}
            className="ui-question-fields__number"
            disabled={disabled}
            value={question.basePoints ?? null}
            onChange={(value) => onChange({ ...question, basePoints: value ?? undefined })}
          />
        )}
      </UIFormField>
    </div>
  );
}
