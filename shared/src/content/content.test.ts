import { describe, expect, it } from "vitest";
import { fromQuestionRows, toQuestionRows } from "./questionRows";
import { CSV_HEADERS, neutralizeCell, parseCsv, questionsFromCsv } from "./questionCsv";

const header = CSV_HEADERS.join(",");

/** Builds one CSV row from named values, so each value lands in its column. */
function csvRow(values: Partial<Record<(typeof CSV_HEADERS)[number], string>>): string {
  return CSV_HEADERS.map((name) => {
    const value = values[name] ?? "";
    return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  }).join(",");
}

describe("parseCsv", () => {
  it("handles quoted cells, doubled quotes, and CRLF line endings", () => {
    const rows = parseCsv('a,"b, c","say ""hi"""\r\n1,2,3\r\n');
    expect(rows).toEqual([
      ["a", "b, c", 'say "hi"'],
      ["1", "2", "3"],
    ]);
  });
});

describe("questionsFromCsv", () => {
  it("imports a valid file of all three question types", () => {
    const csv = [
      header,
      csvRow({
        set_title: "Quiz",
        position: "1",
        type: "true_false",
        text: "Water is wet.",
        correct_answer: "True",
      }),
      csvRow({
        set_title: "Quiz",
        position: "2",
        type: "multiple_choice",
        text: "Pick one, please",
        option_1: "A",
        option_2: "B",
        correct_answer: "B",
      }),
      csvRow({
        set_title: "Quiz",
        position: "3",
        type: "numeric",
        text: "How many?",
        correct_answer: "206",
        numeric_tolerance: "0",
      }),
    ].join("\n");
    const result = questionsFromCsv(csv);
    expect(result.issues).toEqual([]);
    expect(result.title).toBe("Quiz");
    expect(result.questions.map((question) => question.type)).toEqual([
      "true_false",
      "multiple_choice",
      "numeric",
    ]);
    expect(result.questions[1]).toMatchObject({ text: "Pick one, please", options: ["A", "B"] });
    expect(result.questions[2]).toMatchObject({
      correctAnswer: 206,
      tolerance: 0,
    });
  });

  it("ignores the retired timing and points columns in older files", () => {
    const csv = [
      "set_title,position,type,text,option_1,option_2,option_3,option_4,correct_answer,numeric_tolerance,time_limit_seconds,base_points",
      "Quiz,1,true_false,Fine,,,,,True,,25,150",
    ].join("\n");
    const result = questionsFromCsv(csv);
    expect(result.issues).toEqual([]);
    expect(result.questions[0]).not.toHaveProperty("timeLimitSeconds");
    expect(result.questions[0]).not.toHaveProperty("basePoints");
  });

  it("reports row errors with line numbers and keeps the valid rows", () => {
    const csv = [
      header,
      csvRow({
        set_title: "Quiz",
        position: "1",
        type: "true_false",
        text: "Fine",
        correct_answer: "True",
      }),
      csvRow({
        set_title: "Quiz",
        position: "2",
        type: "multiple_choice",
        text: "Bad answer",
        option_1: "A",
        option_2: "B",
        correct_answer: "C",
      }),
      csvRow({
        set_title: "Quiz",
        position: "3",
        type: "multiple_choice",
        text: "Too few",
        option_1: "A",
        correct_answer: "A",
      }),
      csvRow({ set_title: "Quiz", position: "4", type: "essay", text: "Unknown type" }),
    ].join("\n");
    const result = questionsFromCsv(csv);
    expect(result.questions).toHaveLength(1);
    expect(result.issues.map((issue) => issue.line)).toEqual([3, 4, 5]);
  });

  it("rejects duplicate positions and mixed set titles", () => {
    const csv = [
      header,
      csvRow({
        set_title: "Quiz",
        position: "1",
        type: "true_false",
        text: "One",
        correct_answer: "True",
      }),
      csvRow({
        set_title: "Other",
        position: "1",
        type: "true_false",
        text: "Two",
        correct_answer: "False",
      }),
    ].join("\n");
    const result = questionsFromCsv(csv);
    expect(result.issues.some((issue) => issue.message.includes("more than once"))).toBe(true);
    expect(result.issues.some((issue) => issue.message.includes("same set_title"))).toBe(true);
  });

  it("refuses a file with missing columns", () => {
    const result = questionsFromCsv("set_title,position\nQuiz,1");
    expect(result.issues[0]?.message).toContain("Missing columns");
  });

  it("keeps formula-looking cells as text", () => {
    expect(neutralizeCell('=HYPERLINK("x")')).toBe('\'=HYPERLINK("x")');
    expect(neutralizeCell("plain")).toBe("plain");
  });
});

describe("question rows", () => {
  it("round-trips questions through database rows", () => {
    const { questions } = questionsFromCsv(
      [
        header,
        csvRow({
          set_title: "Quiz",
          position: "1",
          type: "numeric",
          text: "How many?",
          correct_answer: "206",
          numeric_tolerance: "2",
        }),
        csvRow({
          set_title: "Quiz",
          position: "2",
          type: "multiple_choice",
          text: "Pick",
          option_1: "A",
          option_2: "B",
          correct_answer: "A",
        }),
      ].join("\n"),
    );
    const rows = toQuestionRows(questions);
    expect(rows[0]).toMatchObject({
      position: 1,
      type: "numeric",
      correct_answer: "206",
      numeric_tolerance: 2,
      base_points: null,
    });
    expect(fromQuestionRows(rows)).toEqual(questions);
  });
});
