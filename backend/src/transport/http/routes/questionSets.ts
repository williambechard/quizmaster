// GET /question-sets: the sets a host can pick when creating a room. Read-only. Answers are
// never included (design/12_content_pipeline.md).
import { Router } from "express";
import type { QuestionSetSource } from "../../../data/questionSetCache";

export function createQuestionSetsRouter(questionSets: QuestionSetSource): Router {
  const router = Router();

  router.get("/question-sets", (_req, res) => {
    res.set("Cache-Control", "no-store");
    res.json(questionSets.list());
  });

  return router;
}
