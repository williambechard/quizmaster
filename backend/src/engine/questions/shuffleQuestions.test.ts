import { describe, expect, it } from "vitest";
import { shuffleQuestions } from "./shuffleQuestions";

const items = ["a", "b", "c", "d", "e"];

describe("shuffleQuestions", () => {
  it("returns a permutation of the input", () => {
    let seed = 0.37;
    const rng = () => {
      seed = ((seed * 9301 + 49297) % 233280) / 233280;
      return seed;
    };
    const shuffled = shuffleQuestions(items, rng);
    expect([...shuffled].sort()).toEqual([...items].sort());
  });

  it("leaves the input array unchanged", () => {
    const input = [...items];
    shuffleQuestions(input, () => 0.1);
    expect(input).toEqual(items);
  });

  it("keeps the original order when the random source always returns 0.999", () => {
    expect(shuffleQuestions(items, () => 0.999)).toEqual(items);
  });

  it("moves an item when the random source picks another position", () => {
    // Always 0: each step swaps the last unfixed item with the first position.
    const shuffled = shuffleQuestions(items, () => 0);
    expect(shuffled).not.toEqual(items);
    expect([...shuffled].sort()).toEqual([...items].sort());
  });

  it("handles an empty list and a single item", () => {
    expect(shuffleQuestions([], () => 0)).toEqual([]);
    expect(shuffleQuestions(["only"], () => 0)).toEqual(["only"]);
  });
});
