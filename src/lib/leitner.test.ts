import { describe, expect, it } from "vitest";
import { buildSteps, DAY, dueIds, learnedCount, MAX_BOX, record, requeue, type Progress } from "./leitner";

const NOW = 1_000_000_000_000;

describe("record", () => {
  it("moves up on a right answer and back to the start on a miss", () => {
    let p: Progress = record({}, "a", true, NOW);
    expect(p.a).toMatchObject({ box: 1, due: NOW + DAY, right: 1, wrong: 0 });
    p = record(p, "a", true, NOW);
    expect(p.a.box).toBe(2);
    p = record(p, "a", false, NOW);
    expect(p.a).toMatchObject({ box: 0, due: NOW, right: 2, wrong: 1 });
  });

  it("stops at the top box and leaves the old progress untouched", () => {
    let p: Progress = {};
    for (let i = 0; i < 10; i++) p = record(p, "a", true, NOW);
    expect(p.a.box).toBe(MAX_BOX);
    const before = { ...p };
    record(p, "b", true, NOW);
    expect(p).toEqual(before);
  });
});

describe("dueIds", () => {
  it("returns what is due, the weakest first", () => {
    const p: Progress = {
      a: { box: 2, due: NOW - 1, right: 0, wrong: 0 },
      b: { box: 0, due: NOW - 5, right: 0, wrong: 0 },
      c: { box: 1, due: NOW + DAY, right: 0, wrong: 0 },
      d: { box: 0, due: NOW - 9, right: 0, wrong: 0 },
    };
    expect(dueIds(p, NOW, 10)).toEqual(["d", "b", "a"]);
    expect(dueIds(p, NOW, 2)).toEqual(["d", "b"]);
  });

  it("counts learned actors", () => {
    const p = { a: { box: 3, due: 0, right: 0, wrong: 0 }, b: { box: 2, due: 0, right: 0, wrong: 0 } };
    expect(learnedCount(p)).toBe(1);
  });
});

describe("buildSteps", () => {
  it("asks about each new actor after its introduction", () => {
    const steps = buildSteps([false, true, true, false, true]);
    for (const card of [1, 2, 4]) {
      const intro = steps.findIndex((s) => s.kind === "intro" && s.card === card);
      const quiz = steps.findIndex((s) => s.kind === "quiz" && s.card === card);
      expect(intro).toBeGreaterThanOrEqual(0);
      expect(quiz).toBeGreaterThan(intro);
    }
    expect(steps.filter((s) => s.kind === "quiz")).toHaveLength(5);
  });

  it("puts the question a few steps after the introduction", () => {
    const steps = buildSteps([true, true, true, true, true, true]);
    expect(steps.findIndex((s) => s.kind === "quiz" && s.card === 0)).toBeGreaterThanOrEqual(4);
  });
});

describe("requeue", () => {
  it("asks again a few steps later, or at the end of a short list", () => {
    const steps = buildSteps([false, false, false, false, false, false]);
    expect(requeue(steps, 1, 0)[5]).toEqual({ kind: "quiz", card: 0 });
    expect(requeue(buildSteps([false, false]), 1, 0)).toHaveLength(3);
  });
});
